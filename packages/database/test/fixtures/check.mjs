#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const load = (name) => JSON.parse(readFileSync(join(here, name), "utf8"));

const MATH_COUNT = 30;
const CT_COUNT = 33;
const OPEN_COUNT = 1;
const DIFFICULTIES = new Set(["easy", "medium", "hard"]);
const errors = [];
const seenIds = new Set();

function checkCommon(item, where) {
  for (const field of ["id", "subject", "topic", "difficulty"]) {
    if (typeof item[field] !== "string" || item[field].trim() === "") {
      errors.push(`${where}: missing or empty "${field}"`);
    }
  }
  if (typeof item.id === "string" && item.id !== "") {
    if (seenIds.has(item.id)) errors.push(`${where}: duplicate id "${item.id}"`);
    seenIds.add(item.id);
  }
  if (typeof item.difficulty === "string" && !DIFFICULTIES.has(item.difficulty)) {
    errors.push(`${where}: invalid difficulty "${item.difficulty}"`);
  }
}

function checkMcq(item, where, expectedSubject) {
  checkCommon(item, where);
  if (item.subject !== expectedSubject) {
    errors.push(`${where}: subject "${item.subject}" expected "${expectedSubject}"`);
  }
  if (typeof item.stem !== "string" || item.stem.trim() === "") {
    errors.push(`${where}: missing or empty "stem"`);
  }
  if (!Array.isArray(item.options)) {
    errors.push(`${where}: "options" must be an array`);
    return;
  }
  if (item.options.length < 4 || item.options.length > 5) {
    errors.push(`${where}: ${item.options.length} options, need 4 or 5`);
  }
  item.options.forEach((opt, i) => {
    if (typeof opt !== "string" || opt.trim() === "") {
      errors.push(`${where}: option ${i} is missing or empty`);
    }
  });
  if (!Number.isInteger(item.correct) || item.correct < 0 || item.correct >= item.options.length) {
    errors.push(
      `${where}: correct index ${JSON.stringify(item.correct)} outside 0..${item.options.length - 1}`
    );
  }
  if (typeof item.explanation !== "string" || item.explanation.trim() === "") {
    errors.push(`${where}: missing or empty "explanation"`);
  }
}

let math;
let ct;
try {
  math = load("mathematics.json");
  ct = load("critical-thinking.json");
} catch (err) {
  console.error(`FAIL: could not load JSON: ${err.message}`);
  process.exit(1);
}

if (!Array.isArray(math?.questions)) {
  errors.push("mathematics.json: missing questions array");
}
if (!Array.isArray(ct?.questions)) {
  errors.push("critical-thinking.json: missing questions array");
}

const mathQs = Array.isArray(math?.questions) ? math.questions : [];
const ctQs = Array.isArray(ct?.questions) ? ct.questions : [];

if (mathQs.length !== MATH_COUNT) {
  errors.push(`mathematics: expected ${MATH_COUNT} MCQs, found ${mathQs.length}`);
}
if (ctQs.length !== CT_COUNT) {
  errors.push(`critical thinking: expected ${CT_COUNT} MCQs, found ${ctQs.length}`);
}

const open = ct?.openQuestion;
if (OPEN_COUNT !== 1) errors.push("internal: open count constant wrong");
if (!open || typeof open !== "object") {
  errors.push("critical thinking: missing openQuestion");
} else {
  checkCommon(open, "openQuestion");
  if (open.subject !== "Critical Thinking") {
    errors.push(`openQuestion: subject "${open.subject}" expected "Critical Thinking"`);
  }
  if (typeof open.prompt !== "string" || open.prompt.trim() === "") {
    errors.push("openQuestion: missing or empty \"prompt\"");
  }
  if (typeof open.explanation !== "string" || open.explanation.trim() === "") {
    errors.push("openQuestion: missing or empty \"explanation\"");
  }
  if ("options" in open || "correct" in open) {
    errors.push("openQuestion: must not have options or a correct index");
  }
}

mathQs.forEach((q, i) => checkMcq(q, `mathematics[${i}]${q?.id ? ` (${q.id})` : ""}`, "Mathematics"));
ctQs.forEach((q, i) => checkMcq(q, `critical[${i}]${q?.id ? ` (${q.id})` : ""}`, "Critical Thinking"));

if (errors.length > 0) {
  console.error("check.mjs: FAILED");
  for (const e of errors) console.error(`  - ${e}`);
  console.error(`${errors.length} problem(s) found.`);
  process.exit(1);
}

console.log("check.mjs: PASSED");
console.log(`  mathematics MCQs: ${mathQs.length}/${MATH_COUNT}`);
console.log(`  critical-thinking MCQs: ${ctQs.length}/${CT_COUNT}`);
console.log(`  open questions: ${OPEN_COUNT}/${OPEN_COUNT}`);
console.log(`  unique ids: ${seenIds.size}/${seenIds.size}`);
console.log("  every MCQ has 4-5 options with an in-range correct index");
console.log("  required fields (id, subject, topic, difficulty, explanation) present");
