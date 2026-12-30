import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { CsvError, csvQuestions } from "./csv.ts";
import { type ContentResult, parseContent } from "./validate.ts";

/**
 * Reads and validates a mock JSON file. With `csvPath`, the questions come from the spreadsheet
 * instead (the JSON supplies the mock and passages). Images are relative to the JSON file's folder.
 */
export function loadContent(jsonPath: string, csvPath?: string): ContentResult {
  const fail = (message: string, row?: number): ContentResult => ({
    ok: false,
    errors: [{ path: "", message, ...(row !== undefined && { row }) }],
  });
  let input: unknown;
  let csv: ReturnType<typeof csvQuestions> | undefined;
  try {
    input = JSON.parse(readFileSync(jsonPath, "utf8").replace(/^\uFEFF/, ""));
    if (csvPath !== undefined) csv = csvQuestions(readFileSync(csvPath, "utf8"));
  } catch (error) {
    if (error instanceof CsvError) return fail(error.message, error.row);
    if (error instanceof SyntaxError) return fail(`${jsonPath} is not valid JSON: ${error.message}`);
    if (error instanceof Error && "code" in error) return fail(`cannot read file: ${error.message}`);
    throw error;
  }
  if (!csv) return parseContent(input, dirname(jsonPath));

  if (typeof input !== "object" || input === null || (input as { questions?: unknown[] }).questions?.length) {
    return fail('with a spreadsheet, the JSON file must have "questions": []');
  }
  const result = parseContent({ ...input, questions: csv.map((entry) => entry.question) }, dirname(jsonPath));
  if (result.ok) return result;
  return {
    ok: false,
    errors: result.errors.map((error) => {
      const row = csv[Number(/^questions\[(\d+)\]/.exec(error.path)?.[1])]?.row;
      return row === undefined ? error : { ...error, row };
    }),
  };
}
