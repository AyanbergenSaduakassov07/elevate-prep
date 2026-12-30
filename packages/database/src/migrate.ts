import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import type { Database } from "./client.ts";

/** Applies the committed migrations (used by the app's tests; production uses `db:migrate`). */
export const migrateDatabase = (db: Database) =>
  migrate(db, { migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)) });
