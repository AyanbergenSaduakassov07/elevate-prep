/** Gives a registered account a staff role: `pnpm make:admin <email> [admin|content_admin|student]`. */
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { createDatabaseConnection } from "./client.ts";
import { setUserRole } from "./repositories/admin-people.ts";

try {
  loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch (error) {
  if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
}

const [email, role = "admin"] = process.argv.slice(2);
if (!email || (role !== "admin" && role !== "content_admin" && role !== "student")) {
  console.error("Usage: make:admin <email> [admin|content_admin|student]");
  process.exit(1);
}
const connection = createDatabaseConnection();
try {
  if (!await setUserRole(connection.db, email, role)) {
    console.error("No account has that email. Register it first.");
    process.exitCode = 1;
  } else {
    console.info(`Role set to ${role}.`);
  }
} finally {
  await connection.close();
}
