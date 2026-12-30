const OPTION_LETTERS = ["A", "B", "C", "D", "E"];
const REQUIRED = ["id", "section", "number", "kind", "stem", "answer"];
const COLUMNS = [
  ...REQUIRED,
  "topic",
  "passage_id",
  "image_file",
  "image_alt",
  "explanation",
  ...OPTION_LETTERS.map((l) => `option_${l.toLowerCase()}`).flatMap((c) => [c, `${c}_image`, `${c}_image_alt`]),
];

export class CsvError extends Error {
  readonly row: number;
  constructor(row: number, message: string) {
    super(message);
    this.row = row;
  }
}

/** RFC 4180 records. Excel uses ";" in locales with a decimal comma, so the header decides. */
function records(text: string): string[][] {
  const delimiter = /^[^\n]*;/.test(text) ? ";" : ",";
  const cell = new RegExp(`("(?:[^"]|"")*"|[^"${delimiter}\\r\\n]*)(${delimiter}|\\r?\\n|$)`, "y");
  const rows: string[][] = [[]];
  while (cell.lastIndex < text.length) {
    const match = cell.exec(text);
    if (!match) throw new CsvError(rows.length, 'broken quote: wrap the cell in "..." and double any quote inside it');
    const [, raw = "", end] = match;
    rows.at(-1)!.push(raw.startsWith('"') ? raw.slice(1, -1).replaceAll('""', '"') : raw);
    if (end?.endsWith("\n")) rows.push([]);
  }
  return rows;
}

/** Turns a question spreadsheet into unvalidated questions, each with its spreadsheet row. */
export function csvQuestions(text: string): { row: number; question: Record<string, unknown> }[] {
  if (text.includes("\uFFFD")) throw new CsvError(1, 'the file is not UTF-8: save it as "CSV UTF-8"');
  const [header = [], ...rows] = records(text.replace(/^\uFEFF/, ""));
  const columns = header.map((name) => name.trim().toLowerCase());
  const unknown = columns.filter((name) => name && !COLUMNS.includes(name));
  if (unknown.length) throw new CsvError(1, `unknown column(s): ${unknown.join(", ")}`);
  const repeated = columns.filter((name, i) => name && columns.indexOf(name) !== i);
  if (repeated.length) throw new CsvError(1, `duplicate column(s): ${repeated.join(", ")}`);
  const missing = REQUIRED.filter((name) => !columns.includes(name));
  if (missing.length) throw new CsvError(1, `missing column(s): ${missing.join(", ")}`);

  return rows.flatMap((cells, i) => {
    const row = i + 2;
    if (cells.every((value) => !value.trim())) return [];
    if (cells.some((value, c) => value.trim() && !columns[c])) throw new CsvError(row, "a cell has text but no column heading");
    const values = new Map(columns.map((name, c) => [name, cells[c] ?? ""]));
    return [{ row, question: toQuestion((name) => values.get(name)?.trim() ?? "") }];
  });
}

function toQuestion(get: (column: string) => string): Record<string, unknown> {
  const image = (fileColumn: string, altColumn: string) => {
    const [file, alt] = [get(fileColumn), get(altColumn)];
    return file || alt ? { image: { file, alt } } : {};
  };
  const options = OPTION_LETTERS.flatMap((id) => {
    const column = `option_${id.toLowerCase()}`;
    const value = { id, text: get(column), ...image(`${column}_image`, `${column}_image_alt`) };
    return value.text || "image" in value ? [value] : [];
  });
  const number = get("number");
  return {
    id: get("id"),
    section: get("section").toUpperCase(),
    // anything but digits stays a string so validation reports it
    number: /^\d+$/.test(number) ? Number(number) : number,
    kind: get("kind").toUpperCase(),
    ...(get("topic") && { topic: get("topic") }),
    ...(get("passage_id") && { passageId: get("passage_id") }),
    stem: get("stem"),
    ...image("image_file", "image_alt"),
    options,
    answer: get("answer").toUpperCase() || null,
    ...(get("explanation") && { explanation: get("explanation") }),
  };
}
