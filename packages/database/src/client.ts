import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { parseDatabaseEnv } from "./env.ts";
import { schema, type DatabaseSchema } from "./schema/index.ts";

export type Database = NodePgDatabase<DatabaseSchema>;

export interface DatabaseConnection {
  readonly db: Database;
  readonly pool: Pool;
  readonly close: () => Promise<void>;
  readonly ping: () => Promise<boolean>;
}

export function createDatabaseConnection(
  env: Readonly<Record<string, string | undefined>> = process.env,
): DatabaseConnection {
  const config = parseDatabaseEnv(env);

  const pool = new Pool({
    connectionString: config.DATABASE_URL,
    max: config.DATABASE_POOL_MAX,
    ssl: config.DATABASE_SSL ? { rejectUnauthorized: true } : false,
  });

  // Without a listener, an idle connection dropped by the server takes the whole process down.
  pool.on("error", (error) => console.error("database connection lost", error.message));

  const db = drizzle({ client: pool, schema });

  return {
    db,
    pool,
    close: async (): Promise<void> => {
      await pool.end();
    },
    ping: async (): Promise<boolean> => {
      await db.execute(sql`select 1`);
      return true;
    },
  };
}

let defaultConnection: DatabaseConnection | null = null;

export function getDatabaseConnection(): DatabaseConnection {
  if (defaultConnection === null) {
    defaultConnection = createDatabaseConnection(process.env);
  }
  return defaultConnection;
}

export function getDb(): Database {
  return getDatabaseConnection().db;
}
