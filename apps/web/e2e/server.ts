/** Serves the built app against a fresh database holding only the fictional test fixtures. */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseContent } from "@elevate/content";
import { importMock, seedProducts } from "@elevate/database";
import { seedPractice } from "../../../packages/database/test/seed-fixtures.ts";
import { createTestDatabase, fixtureMock } from "../test/support.ts";

const database = await createTestDatabase();
const parsed = parseContent(fixtureMock(), fileURLToPath(new URL(".", import.meta.url)));
if (!parsed.ok) throw new Error("The fixture mock is invalid");
await importMock(database.db, parsed.content, { isFree: true });
const paid = fixtureMock();
Object.assign(paid.mock, { id: "paid-mock", title: "Paid mock" });
const paidParsed = parseContent(paid, fileURLToPath(new URL(".", import.meta.url)));
if (!paidParsed.ok) throw new Error("The paid fixture mock is invalid");
await importMock(database.db, paidParsed.content, { isFree: false });
await seedProducts(database.db);
await seedPractice(database.db);
process.env.DATABASE_URL = database.url;
// The specs move deadlines in this throwaway database instead of waiting an hour.
writeFileSync(process.env.E2E_DATABASE_FILE!, database.url, { mode: 0o600 });

// The same server `pnpm start` runs.
const { server } = await import("../scripts/start.ts");

const stop = async () => {
  await server.close(true);
  await database.drop();
  process.exit(0);
};
// The server's own signal handler would exit the process before the clean-up above could finish.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.removeAllListeners(signal);
  process.once(signal, () => void stop());
}
