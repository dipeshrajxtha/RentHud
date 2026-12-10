const { app, BrowserWindow, Menu, ipcMain, shell, dialog } = require('electron');
const { spawn } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');

app.setName('RentHub');
if (process.env.RENTHUB_USER_DATA_DIR) {
  app.setPath('userData', path.resolve(process.env.RENTHUB_USER_DATA_DIR));
}
if (process.platform === 'win32') {
  app.setAppUserModelId('np.edu.pcps.renthub.desktop');
}

// Single-instance guard so opening a second copy focuses the running window
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
  process.exit(0);
}

const isPackaged = app.isPackaged;
const ROOT_REPO_DIR = path.resolve(__dirname, '../..');
const SERVER_DIR = isPackaged
  ? path.join(process.resourcesPath, 'server')
  : path.join(ROOT_REPO_DIR, 'desktop', 'build-resources', 'server');
const WEB_DIST_DIR = isPackaged
  ? path.join(process.resourcesPath, 'web-dist')
  : path.join(ROOT_REPO_DIR, 'desktop', 'build-resources', 'web-dist');
const ICON_PATH = path.join(__dirname, '..', 'assets', isPackaged ? 'icon.ico' : 'icon.png');
const SETUP_HTML_PATH = path.join(__dirname, 'setup.html');
const PRELOAD_PATH = path.join(__dirname, 'preload.cjs');
const SERVER_RUNNER_PATH = path.join(__dirname, 'server-runner.mjs');
const DB_TOOLS_PATH = path.join(__dirname, 'db-tools.mjs');

let mainWindow = null;
let serverProcess = null;
let activePort = null;
let isQuitting = false;
let lastDbCheck = null;
let initialSetupReason = '';
let initialStatusType = 'warn';

function getPaths() {
  const userDataDir = app.getPath('userData');
  const uploadsDir = path.join(userDataDir, 'uploads');
  const logsDir = path.join(userDataDir, 'logs');
  const envFilePath = path.join(userDataDir, 'renthub.env');
  return { userDataDir, uploadsDir, logsDir, envFilePath };
}

function ensureAppDirectories() {
  const { userDataDir, uploadsDir, logsDir } = getPaths();
  fs.mkdirSync(userDataDir, { recursive: true });
  fs.mkdirSync(uploadsDir, { recursive: true });
  fs.mkdirSync(logsDir, { recursive: true });
}

function appendLog(line) {
  try {
    const { logsDir } = getPaths();
    const logFile = path.join(logsDir, 'renthub-desktop.log');
    fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${line}\n`, 'utf8');
  } catch {}
}

function parseEnvFile(filePath) {
  const result = {};
  if (!fs.existsSync(filePath)) return result;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

function serializeEnvFile(values) {
  const lines = [
    '# RentHub Desktop Local Environment Configuration',
    '# Stored securely on your user profile — never bundled inside RentHub-Setup.exe',
    '',
  ];
  for (const [k, v] of Object.entries(values)) {
    if (v === undefined || v === null || v === '') continue;
    const safe = String(v).replace(/\r?\n/g, '');
    lines.push(`${k}=${safe}`);
  }
  return lines.join('\n') + '\n';
}

function ensureJwtSecretsInEnv() {
  const { envFilePath } = getPaths();
  const current = parseEnvFile(envFilePath);
  let dirty = false;

  if (!current.JWT_SECRET || current.JWT_SECRET.length < 16) {
    current.JWT_SECRET = crypto.randomBytes(32).toString('hex');
    dirty = true;
  }
  if (!current.JWT_REFRESH_SECRET || current.JWT_REFRESH_SECRET.length < 16) {
    current.JWT_REFRESH_SECRET = crypto.randomBytes(32).toString('hex');
    dirty = true;
  }
  if (!current.DB_HOST && !current.DATABASE_URL) {
    // Provide non-secret PostgreSQL host defaults so first-run setup UI is clean
    current.DB_HOST = 'localhost';
    current.DB_PORT = '5432';
    current.DB_NAME = 'renthub_dev';
    current.DB_USER = 'postgres';
    current.DB_SSL = 'false';
    dirty = true;
  }

  if (dirty) {
    fs.writeFileSync(envFilePath, serializeEnvFile(current), 'utf8');
  }
  return current;
}

function buildEnvFromDraft(draft = {}) {
  const { envFilePath } = getPaths();
  const existing = ensureJwtSecretsInEnv();
  const merged = { ...existing };

  if (draft.mode === 'url' && draft.databaseUrl) {
    merged.DATABASE_URL = draft.databaseUrl;
    delete merged.DB_HOST;
    delete merged.DB_PORT;
    delete merged.DB_NAME;
    delete merged.DB_USER;
    delete merged.DB_PASSWORD;
  } else {
    delete merged.DATABASE_URL;
    merged.DB_HOST = draft.dbHost || 'localhost';
    merged.DB_PORT = String(draft.dbPort || '5432');
    merged.DB_NAME = draft.dbName || 'renthub_dev';
    merged.DB_USER = draft.dbUser || 'postgres';
    if (draft.dbPassword !== undefined && draft.dbPassword !== '') {
      merged.DB_PASSWORD = draft.dbPassword;
    } else if (draft.dbPassword === '') {
      delete merged.DB_PASSWORD;
    }
    merged.DB_SSL = draft.dbSsl ? 'true' : 'false';
  }

  if (draft.geminiApiKey !== undefined) {
    if (draft.geminiApiKey) merged.GEMINI_API_KEY = draft.geminiApiKey;
    else delete merged.GEMINI_API_KEY;
  }
  if (draft.googleClientId !== undefined) {
    if (draft.googleClientId) merged.GOOGLE_CLIENT_ID = draft.googleClientId;
    else delete merged.GOOGLE_CLIENT_ID;
  }

  return merged;
}

function writeSavedEnv(draft) {
  const { envFilePath } = getPaths();
  const merged = buildEnvFromDraft(draft);
  fs.writeFileSync(envFilePath, serializeEnvFile(merged), 'utf8');
  return merged;
}

function runDbTool(action, overrideEnv = null) {
  return new Promise((resolve) => {
    const { envFilePath } = getPaths();
    const envVars = overrideEnv ?? parseEnvFile(envFilePath);

    const child = spawn(process.execPath, [DB_TOOLS_PATH, action], {
      cwd: SERVER_DIR,
      env: {
        ...process.env,
        ...envVars,
        ELECTRON_RUN_AS_NODE: '1',
        RENTHUB_SERVER_DIR: SERVER_DIR,
        RENTHUB_ENV_FILE: overrideEnv ? '' : envFilePath,
      },
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('close', () => {
      const lines = stdout
        .trim()
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const lastLine = lines[lines.length - 1];
      if (lastLine) {
        try {
          resolve(JSON.parse(lastLine));
          return;
        } catch {}
      }
      resolve({
        ok: false,
        connected: false,
        error: stderr.trim() || stdout.trim() || 'Database inspection failed',
      });
    });

    child.on('error', (err) => {
      resolve({ ok: false, connected: false, error: err.message });
    });
  });
}

function isPortAvailable(port) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', () => resolve(false));
    srv.listen(port, '127.0.0.1', () => {
      srv.close(() => resolve(true));
    });
  });
}

async function allocateLoopbackPort() {
  if (await isPortAvailable(5000)) return 5000;
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 5000;
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

function stopBackend() {
  return new Promise((resolve) => {
    if (!serverProcess) {
      resolve();
      return;
    }
    const proc = serverProcess;
    serverProcess = null;
    activePort = null;

    const timer = setTimeout(() => {
      try {
        proc.kill('SIGKILL');
      } catch {}
      resolve();
    }, 3000);

    proc.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });

    try {
      if (proc.connected) {
        proc.send('shutdown');
      } else {
        proc.kill('SIGTERM');
      }
    } catch {
      try {
        proc.kill('SIGTERM');
      } catch {
        clearTimeout(timer);
        resolve();
      }
    }
  });
}

function startBackendServer() {
  return new Promise(async (resolve, reject) => {
    await stopBackend();

    const { uploadsDir, envFilePath } = getPaths();
    const savedEnv = ensureJwtSecretsInEnv();
    const port = await allocateLoopbackPort();

    const child = spawn(process.execPath, [SERVER_RUNNER_PATH], {
      cwd: SERVER_DIR,
      env: {
        ...process.env,
        ...savedEnv,
        ELECTRON_RUN_AS_NODE: '1',
        RENTHUB_SERVER_DIR: SERVER_DIR,
        RENTHUB_WEB_DIST_DIR: WEB_DIST_DIR,
        RENTHUB_UPLOAD_DIR: uploadsDir,
        RENTHUB_ENV_FILE: envFilePath,
        RENTHUB_PORT: String(port),
      },
      stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
      windowsHide: true,
    });

    serverProcess = child;
    activePort = port;
    appendLog(`Starting backend runner on http://127.0.0.1:${port}`);

    let settled = false;
    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error('Timed out waiting for RentHub backend process to start.'));
      }
    }, 15000);

    child.stdout.on('data', (data) => {
      const text = data.toString();
      for (const line of text.split(/\r?\n/)) {
        if (!line.trim()) continue;
        appendLog(`[api] ${line}`);
        if (line.startsWith('__RENTHUB_READY__:') && !settled) {
          settled = true;
          clearTimeout(timeout);
          resolve({ port });
        }
      }
    });

    child.stderr.on('data', (data) => {
      appendLog(`[api:err] ${data.toString().trim()}`);
    });

    child.on('exit', (code) => {
      appendLog(`[api] Exited with code ${code}`);
      if (!settled) {
        settled = true;
        clearTimeout(timeout);
        reject(new Error(`RentHub backend exited unexpectedly (code ${code}).`));
      }
      serverProcess = null;
      if (!isQuitting && mainWindow && !mainWindow.isDestroyed()) {
        // Surface setup/diagnostics screen rather than leaving a dead white page
        initialSetupReason = `Local RentHub API stopped unexpectedly (code ${code}). Check PostgreSQL connectivity below.`;
        initialStatusType = 'err';
        mainWindow.loadFile(SETUP_HTML_PATH);
      }
    });
  });
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 680,
    title: 'RentHub — Digital Tenancy Management Platform',
    backgroundColor: '#F8FAFC',
    icon: ICON_PATH,
    show: false,
    webPreferences: {
      preload: PRELOAD_PATH,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    const appOrigin = activePort ? `http://127.0.0.1:${activePort}` : null;
    if (
      (appOrigin && url.startsWith(appOrigin)) ||
      url.startsWith('https://accounts.google.com')
    ) {
      return { action: 'allow' };
    }
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('mailto:')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  buildAppMenu();
  return mainWindow;
}

function buildAppMenu() {
  const { userDataDir, uploadsDir } = getPaths();
  const template = [
    {
      label: 'RentHub',
      submenu: [
        {
          label: 'Home Workspace',
          enabled: Boolean(activePort),
          click: () => {
            if (mainWindow && activePort) {
              mainWindow.loadURL(`http://127.0.0.1:${activePort}/`);
            }
          },
        },
        {
          label: 'Database & Configuration...',
          click: async () => {
            lastDbCheck = await runDbTool('status');
            initialSetupReason = 'Update PostgreSQL connection settings or apply pending schema migrations.';
            initialStatusType = lastDbCheck.connected ? 'ok' : 'warn';
            if (mainWindow) mainWindow.loadFile(SETUP_HTML_PATH);
          },
        },
        {
          label: 'Run Schema Migrations (00001–00009)',
          click: async () => {
            const res = await runDbTool('migrate');
            dialog.showMessageBox(mainWindow, {
              type: res.ok ? 'info' : 'error',
              title: 'RentHub Database Migrations',
              message: res.ok
                ? 'Migrations completed successfully.'
                : `Migration error: ${res.error || 'Unknown error'}`,
            });
          },
        },
        { type: 'separator' },
        {
          label: 'Open Uploads Folder',
          click: () => shell.openPath(uploadsDir),
        },
        {
          label: 'Open App Data & Logs Folder',
          click: () => shell.openPath(userDataDir),
        },
        { type: 'separator' },
        { role: 'quit', label: 'Exit RentHub' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

async function launchApplicationFlow() {
  ensureAppDirectories();
  ensureJwtSecretsInEnv();
  const win = createMainWindow();

  const dbCheck = await runDbTool('status');
  lastDbCheck = dbCheck;

  if (dbCheck.connected && dbCheck.schemaReady) {
    try {
      const { port } = await startBackendServer();
      buildAppMenu();
      await win.loadURL(`http://127.0.0.1:${port}/`);
      return;
    } catch (err) {
      initialSetupReason = err instanceof Error ? err.message : 'Failed to start backend server.';
      initialStatusType = 'err';
      await win.loadFile(SETUP_HTML_PATH);
      return;
    }
  }

  if (dbCheck.connected && !dbCheck.schemaReady) {
    initialSetupReason = 'Connected to PostgreSQL, but RentHub tables are missing. Click "Apply Migrations (00001–00009)" to initialize the schema.';
    initialStatusType = 'warn';
  } else {
    initialSetupReason = 'Configure a PostgreSQL 16 + PostGIS 3.4 database below to start RentHub Desktop.';
    initialStatusType = 'warn';
  }

  await win.loadFile(SETUP_HTML_PATH);
}

// IPC handlers strictly for Setup & Diagnostics screen
ipcMain.handle('desktop:get-state', () => {
  const { envFilePath } = getPaths();
  const cfg = ensureJwtSecretsInEnv();
  return {
    version: app.getVersion(),
    envFilePath,
    initialReason: initialSetupReason,
    initialStatusType,
    lastDbCheck,
    config: {
      databaseUrl: cfg.DATABASE_URL || '',
      dbHost: cfg.DB_HOST || 'localhost',
      dbPort: cfg.DB_PORT || '5432',
      dbName: cfg.DB_NAME || 'renthub_dev',
      dbUser: cfg.DB_USER || 'postgres',
      dbPassword: cfg.DB_PASSWORD || '',
      dbSsl: cfg.DB_SSL === 'true',
      geminiApiKey: cfg.GEMINI_API_KEY || '',
      googleClientId: cfg.GOOGLE_CLIENT_ID || '',
    },
  };
});

ipcMain.handle('desktop:test-db', async (_event, draft) => {
  const testEnv = buildEnvFromDraft(draft);
  const res = await runDbTool('status', testEnv);
  lastDbCheck = res;
  return res;
});

ipcMain.handle('desktop:run-migrations', async (_event, draft) => {
  const saved = writeSavedEnv(draft);
  return await runDbTool('migrate', saved);
});

ipcMain.handle('desktop:save-and-launch', async (_event, draft) => {
  const saved = writeSavedEnv(draft);
  const check = await runDbTool('status', saved);
  lastDbCheck = check;

  if (!check.connected) {
    return {
      ok: false,
      error: `PostgreSQL connection failed: ${check.error || 'Check database host, port, and password.'}`,
    };
  }
  if (!check.schemaReady) {
    return {
      ok: false,
      error: 'PostgreSQL connected, but RentHub tables are missing. Click "Apply Migrations (00001–00009)" first.',
    };
  }

  const { port } = await startBackendServer();
  buildAppMenu();
  await mainWindow.loadURL(`http://127.0.0.1:${port}/`);
  return { ok: true, port };
});

ipcMain.handle('desktop:open-data-dir', () => shell.openPath(getPaths().userDataDir));
ipcMain.handle('desktop:open-uploads-dir', () => shell.openPath(getPaths().uploadsDir));

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  launchApplicationFlow().catch((err) => {
    appendLog(`Fatal startup error: ${err?.stack || err}`);
    dialog.showErrorBox('RentHub Desktop Startup Error', String(err));
    app.quit();
  });
});

app.on('before-quit', async (event) => {
  if (serverProcess && !isQuitting) {
    event.preventDefault();
    isQuitting = true;
    await stopBackend();
    app.quit();
  } else {
    isQuitting = true;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
