import { realpathSync, statSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { latexErrors } from "./latex.ts";
import { type Content, contentSchema, type ImageRef, type Question } from "./schema.ts";

export interface ContentError {
  /** e.g. "questions[3].stem"; empty for whole-file problems */
  path: string;
  message: string;
  questionId?: string;
  /** spreadsheet row, for CSV input */
  row?: number;
}

export type ContentResult = { ok: true; content: Content } | { ok: false; errors: ContentError[] };

type Report = (path: (string | number)[], message: string) => void;

// same limits as question_assets in docs/architecture/DATABASE.md
const IMAGE_TYPES = /\.(png|jpe?g|webp)$/i;
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
// everything but LF and CRLF: a tab or form feed is usually "\times" or "\frac" with a single backslash
const CONTROL = /[\x00-\x09\x0B\x0C\x0E-\x1F\x7F-\x9F]|\r(?!\n)/;

export function formatError({ path, message, questionId, row }: ContentError): string {
  const where = [row && `row ${row}`, questionId, path].filter(Boolean).join(" ");
  return where ? `${where}: ${message}` : message;
}

function toError(input: unknown, path: PropertyKey[], message: string): ContentError {
  const joined = path.map((key) => (typeof key === "number" ? `[${key}]` : `.${String(key)}`)).join("").replace(/^\./, "");
  const [root, index] = path;
  const id = root === "questions" && typeof index === "number" ? (input as any)?.questions?.[index]?.id : undefined;
  return { path: joined, message, ...(typeof id === "string" && { questionId: id }) };
}

/** Validates a decoded mock. Image files are looked up under `baseDir`. */
export function parseContent(input: unknown, baseDir: string): ContentResult {
  const errors: ContentError[] = [];
  const report: Report = (path, message) => errors.push(toError(input, path, message));
  const parsed = contentSchema.safeParse(input);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) errors.push(toError(input, issue.path, issue.message));
    return { ok: false, errors };
  }
  const content = parsed.data;
  checkControlCharacters(content, [], report);
  checkReferences(content, report);
  checkNumbering(content, report);
  content.passages.forEach((passage, i) => {
    checkText(passage.title, ["passages", i, "title"], report);
    checkText(passage.body, ["passages", i, "body"], report);
  });
  content.questions.forEach((question, i) => checkQuestion(question, ["questions", i], baseDir, report));
  return errors.length ? { ok: false, errors } : { ok: true, content };
}

function checkControlCharacters(value: unknown, path: (string | number)[], report: Report): void {
  if (typeof value === "string") {
    if (CONTROL.test(value)) report(path, "contains a tab or control character (in JSON, write LaTeX backslashes twice)");
  } else if (typeof value === "object" && value !== null) {
    for (const [key, child] of Object.entries(value)) {
      checkControlCharacters(child, [...path, Array.isArray(value) ? Number(key) : key], report);
    }
  }
}

function checkReferences({ mock, passages, questions }: Content, report: Report): void {
  const unique = (ids: string[], path: (index: number) => (string | number)[], what: string) => {
    ids.forEach((id, i) => {
      if (ids.indexOf(id) !== i) report(path(i), `duplicate ${what} "${id}"`);
    });
  };
  const sections = mock.sections.map((s) => s.id);
  const passageIds = passages.map((p) => p.id);
  unique(sections, (i) => ["mock", "sections", i, "id"], "section");
  unique(passageIds, (i) => ["passages", i, "id"], "passage id");
  unique(questions.map((q) => q.id), (i) => ["questions", i, "id"], "question id");
  questions.forEach((q, i) => {
    if (!sections.includes(q.section)) report(["questions", i, "section"], `section ${q.section} is not listed in mock.sections`);
    if (q.passageId !== undefined && !passageIds.includes(q.passageId)) {
      report(["questions", i, "passageId"], `passage "${q.passageId}" does not exist`);
    }
  });
}

function checkNumbering({ mock, questions }: Content, report: Report): void {
  for (const { id } of mock.sections) {
    const numbers = questions.filter((q) => q.section === id).map((q) => q.number).sort((a, b) => a - b);
    if (!numbers.length) report(["mock", "sections"], `section ${id} has no questions`);
    numbers.slice(1).forEach((number, i) => {
      const previous = numbers[i]!;
      if (number === previous) report(["questions"], `${id}: number ${number} is used twice`);
      else if (number > previous + 1) report(["questions"], `${id}: number ${previous + 1} is missing`);
    });
  }
}

function checkText(value: string | undefined, path: (string | number)[], report: Report): void {
  for (const message of latexErrors(value ?? "")) report(path, message);
}

function checkQuestion(q: Question, path: (string | number)[], baseDir: string, report: Report): void {
  checkText(q.stem, [...path, "stem"], report);
  checkText(q.explanation, [...path, "explanation"], report);
  if (q.image) checkImage(q.image, [...path, "image"], baseDir, report);
  q.options.forEach((option, i) => {
    const at = [...path, "options", i];
    if (!option.text.trim() && !option.image) report(at, "option needs text or an image");
    checkText(option.text, [...at, "text"], report);
    if (option.image) checkImage(option.image, [...at, "image"], baseDir, report);
  });

  if (q.kind === "OPEN") {
    if (q.options.length || q.answer !== null) report(path, "an OPEN question has no options and answer null");
    return;
  }
  const ids = q.options.map((o) => o.id);
  if (ids.length < 4 || ids.length > 5) report([...path, "options"], `MCQ needs 4 or 5 options, found ${ids.length}`);
  else if (!"ABCDE".startsWith(ids.join(""))) report([...path, "options"], "option letters must be A, B, C, D (then E) in order");
  if (q.answer === null || !ids.includes(q.answer)) report([...path, "answer"], "MCQ answer must be one of its option letters");
}

function checkImage({ file, alt }: ImageRef, path: (string | number)[], baseDir: string, report: Report): void {
  checkText(alt, [...path, "alt"], report);
  const fail = (message: string) => report([...path, "file"], `${message}: ${file}`);
  const escapes = (from: string, to: string) => {
    const rel = relative(from, to);
    return rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel);
  };
  if (isAbsolute(file) || /[\\:]/.test(file) || file.split("/").includes("..")) return fail("image path must stay inside the content folder");
  if (!IMAGE_TYPES.test(file)) return fail("image must be PNG, JPEG or WebP");
  let real: string;
  try {
    real = realpathSync(resolve(baseDir, file));
  } catch {
    return fail("image file not found");
  }
  // a symlink can still point outside
  if (escapes(realpathSync(baseDir), real)) return fail("image path must stay inside the content folder");
  if (!IMAGE_TYPES.test(real)) return fail("image must be PNG, JPEG or WebP");
  const stats = statSync(real);
  if (!stats.isFile()) return fail("image is not a file");
  if (stats.size > IMAGE_MAX_BYTES) fail("image is larger than 5 MB");
}
