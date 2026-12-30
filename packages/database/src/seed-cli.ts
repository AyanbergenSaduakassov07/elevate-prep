import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { createDatabaseConnection } from "./client.ts";
import { seedDemoExam, seedPractice, seedProducts } from "./seed.ts";

try {
  loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch (error) {
  if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
}

const connection = createDatabaseConnection();
try {
  const versionId = await seedDemoExam(connection.db);
  await seedPractice(connection.db);
  await seedProducts(connection.db);
  process.stdout.write(`Fictional practice exam version: ${versionId}; practice questions and the mock product are in place\n`);
} finally {
  await connection.close();
}
