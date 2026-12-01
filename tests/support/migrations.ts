import fs from "node:fs";
import path from "node:path";

const MIGRATIONS_DIR = path.join(process.cwd(), "netlify/database/migrations");

/**
 * Applies every migration in order, from the baseline up, as
 * `npm run db:reset` does, running each statement with `run`.
 */
export async function applyMigrations(
  run: (statement: string) => Promise<unknown>,
): Promise<void> {
  const migrations = fs.readdirSync(MIGRATIONS_DIR).sort();
  for (const migration of migrations) {
    const sql = fs.readFileSync(
      path.join(MIGRATIONS_DIR, migration, "migration.sql"),
      "utf8",
    );
    for (const statement of sql.split("--> statement-breakpoint")) {
      if (statement.trim()) await run(statement);
    }
  }
}
