/** Loads an elevate-content/1 mock into the database: `pnpm import:mock <path to mock.json> --free|--paid` (the path may come from MOCK_PATH). */
import { resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { formatError, loadContent } from "@elevate/content";
import { createDatabaseConnection, importMock } from "@elevate/database";

try {
  loadEnvFile(fileURLToPath(new URL("../../../.env", import.meta.url)));
} catch (error) {
  if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
}

const args = process.argv.slice(2);
const flags = args.filter((a) => a === "--free" || a === "--paid");
if (flags.length !== 1) throw new Error("Say whether the mock is --free or --paid");
const isFree = flags[0] === "--free";
const given = args.find((a) => !a.startsWith("--")) ?? process.env.MOCK_PATH;
if (!given) throw new Error("Give the path to a mock JSON file as an argument or in MOCK_PATH");
const result = loadContent(resolve(process.env.INIT_CWD ?? process.cwd(), given));
if (!result.ok) {
  for (const error of result.errors) console.error(formatError(error));
  process.exit(1);
}
if (result.content.mock.status !== "published") throw new Error("Only a mock with status \"published\" can be imported");

const connection = createDatabaseConnection();
try {
  const { created } = await importMock(connection.db, result.content, { isFree });
  // Counts only: question text must not end up in logs.
  console.info(`${created ? "Imported" : "Already present"}: ${result.content.mock.id} v${result.content.mock.version}, ${result.content.questions.length} questions, ${isFree ? "free" : "paid"}`);
} finally {
  await connection.close();
}
