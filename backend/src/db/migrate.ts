import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dbPool } from "./pool.js";
import { logger } from "../shared/logger.js";

const migrationsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../migrations");

export async function runMigrations() {
  await dbPool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      file_name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  const appliedRows = await dbPool.query<{ file_name: string }>("SELECT file_name FROM schema_migrations");
  const appliedFiles = new Set(appliedRows.rows.map((row) => row.file_name));

  const migrationFiles = (await fs.readdir(migrationsDir)).filter((file) => file.endsWith(".sql")).sort();

  for (const fileName of migrationFiles) {
    if (appliedFiles.has(fileName)) continue;

    const sql = await fs.readFile(path.join(migrationsDir, fileName), "utf8");
    const client = await dbPool.connect();
    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (file_name) VALUES ($1)", [fileName]);
      await client.query("COMMIT");
      logger.info({ migration: fileName }, "Applied migration");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runMigrations()
    .then(() => dbPool.end())
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
