import { resolve } from "node:path";
import { loadContent } from "./load.ts";
import { formatError } from "./validate.ts";

// pnpm runs scripts from the package folder; paths are meant relative to where the user typed them
const base = process.env.INIT_CWD ?? process.cwd();
const [json, csv, ...extra] = process.argv.slice(2).filter((arg) => arg !== "--").map((arg) => resolve(base, arg));

if (!json || extra.length) {
  process.stderr.write("Usage: check <mock.json> [questions.csv]\n");
  process.exitCode = 2;
} else {
  const result = loadContent(json, csv);
  if (result.ok) {
    const { mock, passages, questions } = result.content;
    process.stdout.write(`OK: ${mock.id} v${mock.version} (${mock.status}), ${questions.length} questions, ${passages.length} passages\n`);
  } else {
    process.stderr.write(`${result.errors.map(formatError).join("\n")}\n${result.errors.length} problem(s) found.\n`);
    process.exitCode = 1;
  }
}
