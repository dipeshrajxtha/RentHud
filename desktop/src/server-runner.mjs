import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const serverRoot = process.env.RENTHUB_SERVER_DIR || path.resolve(process.cwd());
const envFile = process.env.RENTHUB_ENV_FILE;
const webDistDir = process.env.RENTHUB_WEB_DIST_DIR;
const uploadDir = process.env.RENTHUB_UPLOAD_DIR;
const assignedPort = Number(process.env.RENTHUB_PORT || '5000');

const require = createRequire(path.join(serverRoot, 'package.json'));
const dotenv = require('dotenv');

// Load external user config strictly from writable %APPDATA%\RentHub\renthub.env (never bundled in EXE)
if (envFile && fs.existsSync(envFile)) {
  dotenv.config({ path: envFile, override: false });
}

// Enforce safe local loopback runtime overrides for desktop hosting
process.env.NODE_ENV = process.env.NODE_ENV || 'production';
process.env.PORT = String(assignedPort);
process.env.CORS_ORIGIN = `http://127.0.0.1:${assignedPort}`;
process.env.CLIENT_URL = `http://127.0.0.1:${assignedPort}`;
if (uploadDir) process.env.UPLOAD_DIR = uploadDir;
if (webDistDir) process.env.SERVE_WEB_DIST = webDistDir;
process.env.COOKIE_SECURE = 'false';
if (process.env.ALLOW_LOCAL_DEV_LOGIN === undefined) {
  process.env.ALLOW_LOCAL_DEV_LOGIN = 'true';
}

const appModuleUrl = pathToFileURL(path.join(serverRoot, 'dist/server/src/app.js')).href;
const dbModuleUrl = pathToFileURL(path.join(serverRoot, 'dist/server/config/database.js')).href;

const { createApp } = await import(appModuleUrl);
const { closeDatabase } = await import(dbModuleUrl);

const app = createApp(undefined, { webDistDir });

const httpServer = app.listen(assignedPort, '127.0.0.1', () => {
  console.log(`__RENTHUB_READY__:${JSON.stringify({ port: assignedPort, host: '127.0.0.1' })}`);
});

httpServer.on('error', (err) => {
  console.error('[RentHub Desktop Backend Error]', err);
  process.exit(1);
});

let shuttingDown = false;
async function gracefulShutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[RentHub Desktop Backend] Shutting down (${signal})...`);

  const forceTimer = setTimeout(() => {
    process.exit(0);
  }, 4000);
  forceTimer.unref?.();

  httpServer.close(async () => {
    try {
      await closeDatabase();
    } catch (err) {
      console.error('[RentHub Desktop Backend] Error closing DB:', err);
    }
    process.exit(0);
  });
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('message', (msg) => {
  if (msg === 'shutdown') gracefulShutdown('IPC');
});
