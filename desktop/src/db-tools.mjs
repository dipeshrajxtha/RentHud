import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const action = process.argv[2] || 'status';
const serverRoot = process.env.RENTHUB_SERVER_DIR || path.resolve(process.cwd());
const envFile = process.env.RENTHUB_ENV_FILE;

const require = createRequire(path.join(serverRoot, 'package.json'));
const dotenv = require('dotenv');

if (envFile && fs.existsSync(envFile)) {
  dotenv.config({ path: envFile, override: false });
}

// Keep env validation satisfied when inspecting standalone DB health before server launch
process.env.JWT_SECRET = process.env.JWT_SECRET || 'temporary_db_check_secret_32_characters';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'temporary_db_check_refresh_secret_32';

const dbModuleUrl = pathToFileURL(path.join(serverRoot, 'dist/server/config/database.js')).href;
const migratorModuleUrl = pathToFileURL(path.join(serverRoot, 'dist/server/db/migrator.js')).href;

const { sql } = require('kysely');
const { db, closeDatabase, pingDatabase } = await import(dbModuleUrl);
const { migrateToLatest, getMigrationStatus } = await import(migratorModuleUrl);

async function main() {
  try {
    if (action === 'status' || action === 'test') {
      const ping = await pingDatabase(db);
      if (!ping.connected) {
        console.log(JSON.stringify({ ok: false, connected: false, error: ping.error || 'Connection failed' }));
        return;
      }

      let usersTableExists = false;
      try {
        const reg = await sql`SELECT to_regclass('public.users') AS tbl`.execute(db);
        usersTableExists = Boolean(reg.rows?.[0]?.tbl);
      } catch {
        usersTableExists = false;
      }

      let migrations = [];
      let pendingCount = 0;
      try {
        const list = await getMigrationStatus(db);
        migrations = list.map((m) => ({ name: m.name, executedAt: m.executedAt ? m.executedAt.toISOString() : null }));
        pendingCount = migrations.filter((m) => !m.executedAt).length;
      } catch (migErr) {
        migrations = [];
        pendingCount = 9;
      }

      console.log(
        JSON.stringify({
          ok: true,
          connected: true,
          postgresVersion: ping.postgresVersion ?? null,
          postgisVersion: ping.postgisVersion ?? null,
          schemaReady: usersTableExists,
          pendingMigrations: pendingCount,
          migrations,
        })
      );
      return;
    }

    if (action === 'migrate') {
      const { error, results } = await migrateToLatest(db);
      if (error) {
        console.log(
          JSON.stringify({
            ok: false,
            error: error instanceof Error ? error.message : String(error),
            results: results ?? [],
          })
        );
        return;
      }
      const ping = await pingDatabase(db);
      console.log(
        JSON.stringify({
          ok: true,
          postgisVersion: ping.postgisVersion ?? null,
          results: (results ?? []).map((r) => ({ name: r.migrationName, status: r.status })),
        })
      );
      return;
    }

    console.log(JSON.stringify({ ok: false, error: `Unknown action: ${action}` }));
  } catch (err) {
    console.log(
      JSON.stringify({
        ok: false,
        connected: false,
        error: err instanceof Error ? err.message : String(err),
      })
    );
  } finally {
    try {
      await closeDatabase();
    } catch {}
  }
}

await main();
