import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { createDatabaseConnection } from "./client.ts";
import { retireDemoContent, seedProducts } from "./seed.ts";

try {
  loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch (error) {
  if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
}

const connection = createDatabaseConnection();
try {
  await retireDemoContent(connection.db);
  await seedProducts(connection.db);
  process.stdout.write("The mock-checkout product is in place and earlier demo content is archived\n");
} finally {
  await connection.close();
}
