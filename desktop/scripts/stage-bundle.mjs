import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.resolve(__dirname, '../..');
const SERVER_DIR = path.join(ROOT, 'server');
const WEB_DIR = path.join(ROOT, 'web');
const STAGE_ROOT = path.resolve(__dirname, '../build-resources');
const STAGE_SERVER = path.join(STAGE_ROOT, 'server');
const STAGE_WEB = path.join(STAGE_ROOT, 'web-dist');

function runNpm(cwd, args) {
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  console.log(`\n[stage] Running "${npmCmd} ${args.join(' ')}" in ${cwd}`);
  execFileSync(npmCmd, args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
}

function copyFilteredDir(srcDir, destDir, shouldExclude) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (shouldExclude && shouldExclude(srcPath, entry)) continue;
    if (entry.isDirectory()) {
      copyFilteredDir(srcPath, destPath, shouldExclude);
    } else if (entry.isSymbolicLink()) {
      const real = fs.realpathSync(srcPath);
      const stat = fs.statSync(real);
      if (stat.isDirectory()) {
        copyFilteredDir(real, destPath, shouldExclude);
      } else {
        fs.copyFileSync(real, destPath);
      }
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function findPackageJsonUpward(pkgName, startDir) {
  const segments = pkgName.split('/');
  let current = path.resolve(startDir);
  while (true) {
    const candidate = path.join(current, 'node_modules', ...segments, 'package.json');
    if (fs.existsSync(candidate)) {
      return candidate;
    }
    const parent = path.dirname(current);
    if (parent === current || !current.startsWith(ROOT)) {
      break;
    }
    current = parent;
  }
  return null;
}

function collectRuntimePackages(serverPkgJson) {
  const rootNm = path.join(SERVER_DIR, 'node_modules');
  const queue = Object.keys(serverPkgJson.dependencies || {}).map((name) => ({
    name,
    fromDir: SERVER_DIR,
    optional: false,
  }));

  const visitedDirs = new Set();
  const resolvedList = [];

  while (queue.length > 0) {
    const { name, fromDir, optional } = queue.shift();
    const pkgJsonPath = findPackageJsonUpward(name, fromDir) || findPackageJsonUpward(name, SERVER_DIR);
    if (!pkgJsonPath) {
      if (optional) continue;
      throw new Error(`Missing required server runtime dependency "${name}" (searched from ${fromDir})`);
    }

    const realPkgJson = fs.realpathSync(pkgJsonPath);
    const pkgDir = path.dirname(realPkgJson);
    if (visitedDirs.has(pkgDir)) continue;
    visitedDirs.add(pkgDir);

    // Map package location relative to server/node_modules; if outside, hoist directly into server/node_modules
    let relFromNm = path.relative(rootNm, pkgDir);
    if (relFromNm.startsWith('..') || path.isAbsolute(relFromNm)) {
      relFromNm = path.join(...name.split('/'));
    }

    resolvedList.push({ pkgDir, relDest: relFromNm });

    const manifest = JSON.parse(fs.readFileSync(realPkgJson, 'utf8'));
    for (const subName of Object.keys(manifest.dependencies || {})) {
      queue.push({ name: subName, fromDir: pkgDir, optional: false });
    }
    for (const subName of Object.keys(manifest.optionalDependencies || {})) {
      queue.push({ name: subName, fromDir: pkgDir, optional: true });
    }
  }

  return resolvedList;
}

console.log('=== Staging Clean RentHub Desktop Runtime Bundle ===');

// 1. Clean stale dist outputs before rebuilding so zero legacy files remain
fs.rmSync(STAGE_ROOT, { recursive: true, force: true });
fs.rmSync(path.join(SERVER_DIR, 'dist'), { recursive: true, force: true });

// 2. Build server (TypeScript -> JS) and web (Vite SPA -> web/dist)
runNpm(SERVER_DIR, ['run', 'build']);
runNpm(WEB_DIR, ['run', 'build']);

// 3. Stage clean web/dist (explicitly excluding any accidental .env artifacts)
copyFilteredDir(path.join(WEB_DIR, 'dist'), STAGE_WEB, (p, entry) => {
  return entry.name.startsWith('.env');
});

// 4. Stage compiled server/dist/server and server/dist/shared (strictly excluding tests)
fs.mkdirSync(path.join(STAGE_SERVER, 'dist'), { recursive: true });
copyFilteredDir(
  path.join(SERVER_DIR, 'dist', 'server'),
  path.join(STAGE_SERVER, 'dist', 'server'),
  (p, entry) => {
    const rel = path.relative(path.join(SERVER_DIR, 'dist', 'server'), p).replace(/\\/g, '/');
    return (
      rel === 'tests' ||
      rel.startsWith('tests/') ||
      entry.name.endsWith('.map') ||
      entry.name.endsWith('.d.ts') ||
      entry.name.startsWith('.env')
    );
  }
);
copyFilteredDir(
  path.join(SERVER_DIR, 'dist', 'shared'),
  path.join(STAGE_SERVER, 'dist', 'shared'),
  (_p, entry) => entry.name.endsWith('.map') || entry.name.endsWith('.d.ts')
);

// 5. Write runtime-only package.json (zero devDependencies like vitest or pglite)
const serverPkg = JSON.parse(fs.readFileSync(path.join(SERVER_DIR, 'package.json'), 'utf8'));
const runtimePkg = {
  name: '@renthub/server-runtime',
  version: serverPkg.version,
  private: true,
  type: 'module',
  dependencies: serverPkg.dependencies || {},
};
fs.writeFileSync(path.join(STAGE_SERVER, 'package.json'), JSON.stringify(runtimePkg, null, 2));

// 6. Copy resolved runtime-only dependencies cleanly
const packagesToCopy = collectRuntimePackages(serverPkg);
const destNm = path.join(STAGE_SERVER, 'node_modules');
for (const { pkgDir, relDest } of packagesToCopy) {
  const targetDir = path.join(destNm, relDest);
  copyFilteredDir(pkgDir, targetDir, (p, entry) => {
    if (entry.name === 'node_modules') return true; // Nested deps are resolved & copied explicitly
    return entry.name.startsWith('.env');
  });
}

// 7. Audit bundle security: assert zero .env or test artifacts leaked
function auditDir(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) auditDir(full);
    else if (entry.name.startsWith('.env')) {
      throw new Error(`Security audit failed: forbidden env file staged at ${full}`);
    }
  }
}
auditDir(STAGE_ROOT);

console.log(`\n[stage] Staged ${packagesToCopy.length} production npm packages cleanly.`);
console.log(`[stage] Server runtime ready: ${STAGE_SERVER}`);
console.log(`[stage] Web SPA bundle ready: ${STAGE_WEB}`);
