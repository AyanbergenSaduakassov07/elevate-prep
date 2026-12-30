import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { type Content, formatError, loadContent, parseContent, splitContent, versionErrors } from "./index.ts";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const dir = mkdtempSync(join(tmpdir(), "content-"));
mkdirSync(join(dir, "images"));
writeFileSync(join(dir, "images", "a.png"), "x");
writeFileSync(join(dir, "images", "a.svg"), "x");
writeFileSync(join(dir, "images", "big.png"), Buffer.alloc(5 * 1024 * 1024 + 1));
symlinkSync(here("../package.json"), join(dir, "images", "out.png"));

symlinkSync(join(dir, "images", "a.svg"), join(dir, "images", "disguised.png"));

const options = () => ["A", "B", "C", "D"].map((id) => ({ id, text: `$${id}$` }));

function fixture(): any {
  return {
    format: "elevate-content/1",
    mock: { id: "m", title: "Mock", version: 1, status: "draft", sections: [{ id: "MATH", minutes: 45 }, { id: "CT", minutes: 40 }] },
    passages: [{ id: "p1", body: "Text" }],
    questions: [
      { id: "q1", section: "MATH", number: 1, kind: "MCQ", stem: "$x^2$ costs \\$5 and `$`", image: { file: "images/a.png", alt: "graph" }, options: options(), answer: "B", explanation: "SECRET-WHY" },
      { id: "q2", section: "CT", number: 1, kind: "OPEN", passageId: "p1", stem: "Discuss $$\n\\frac{1}{2}\n$$", options: [], answer: null, explanation: "SECRET-MARKING" },
    ],
  };
}

function errorsFor(change: (f: any) => void): string {
  const data = fixture();
  change(data);
  const result = parseContent(data, dir);
  return result.ok ? "" : result.errors.map(formatError).join("\n");
}

function valid(change: (f: any) => void = () => {}): Content {
  const data = fixture();
  change(data);
  const result = parseContent(data, dir);
  if (!result.ok) throw new Error(result.errors.map(formatError).join("\n"));
  return result.content;
}

describe("parseContent", () => {
  it("accepts a valid mock, and OPEN without an options key", () => {
    expect(valid().questions).toHaveLength(2);
    expect(valid((f) => delete f.questions[1].options).questions[1]?.options).toEqual([]);
  });

  const bad: [string, (f: any) => void, RegExp][] = [
    ["unknown key", (f) => (f.questions[0].correct = 1), /q1.*correct/],
    ["wrong format", (f) => (f.format = "x"), /format/],
    ["version 0", (f) => (f.mock.version = 0), /version/],
    ["missing answer key", (f) => delete f.questions[1].answer, /answer/],
    ["3 options", (f) => f.questions[0].options.pop(), /4 or 5/],
    ["duplicate option", (f) => (f.questions[0].options[1].id = "A"), /option letters/],
    ["answer not an option", (f) => (f.questions[0].answer = "E"), /answer/],
    ["MCQ without answer", (f) => (f.questions[0].answer = null), /answer/],
    ["OPEN with answer", (f) => (f.questions[1].answer = "A"), /OPEN/],
    ["OPEN with options", (f) => (f.questions[1].options = options()), /OPEN/],
    ["empty option", (f) => (f.questions[0].options[0].text = " "), /text or an image/],
    ["duplicate question id", (f) => (f.questions[1].id = "q1"), /duplicate question id/],
    ["duplicate passage id", (f) => f.passages.push({ id: "p1", body: "b" }), /duplicate passage id/],
    ["duplicate section", (f) => f.mock.sections.push({ id: "CT", minutes: 1 }), /duplicate section/],
    ["undeclared section", (f) => f.mock.sections.pop(), /not listed/],
    ["empty section", (f) => f.questions.pop(), /no questions/],
    ["duplicate number", (f) => f.questions.push({ ...f.questions[0], id: "q3" }), /number 1 is used twice/],
    ["gap in numbers", (f) => f.questions.push({ ...f.questions[0], id: "q3", number: 3 }), /number 2 is missing/],
    ["unknown passage", (f) => (f.questions[1].passageId = "nope"), /passage "nope"/],
    ["bad LaTeX", (f) => (f.questions[0].stem = "$\\frac{1$"), /q1.*stem.*LaTeX/],
    ["unclosed $", (f) => (f.questions[0].explanation = "costs $5"), /unmatched \$/],
    ["money read as maths", (f) => (f.questions[0].stem = "from $5 to $10"), /\\\$/],
    ["bad LaTeX in passage", (f) => (f.passages[0].body = "$$\\nope$$"), /passages.*LaTeX/],
    ["bad LaTeX in alt-free option", (f) => (f.questions[0].options[2].text = "$\\bad$"), /options.*LaTeX/],
    ["missing image", (f) => (f.questions[0].image.file = "images/none.png"), /not found/],
    ["traversal", (f) => (f.questions[0].image.file = "../a.png"), /inside the content folder/],
    ["hidden traversal", (f) => (f.questions[0].image.file = "images/../../a.png"), /inside the content folder/],
    ["absolute path", (f) => (f.questions[0].image.file = "/etc/a.png"), /inside the content folder/],
    ["symlink escape", (f) => (f.questions[0].image.file = "images/out.png"), /inside the content folder/],
    ["svg", (f) => (f.questions[0].image.file = "images/a.svg"), /PNG, JPEG or WebP/],
    ["huge image", (f) => (f.questions[0].image.file = "images/big.png"), /5 MB/],
    ["missing alt", (f) => (f.questions[0].image.alt = ""), /alt/],
    ["tab from \\times", (f) => (f.questions[0].stem = "$2 \times 3$"), /q1.*stem.*control character/],
    ["form feed from \\frac", (f) => (f.questions[0].options[0].text = "$\frac{1}{2}$"), /options.*control character/],
    ["lone CR from \\rho", (f) => (f.passages[0].body = "$$\rho$$"), /control character/],
    ["tab outside maths", (f) => (f.mock.title = "a\tb"), /mock\.title.*control character/],
    ["newline in inline maths", (f) => (f.questions[0].stem = "$a \neq b$"), /newline inside \$/],
    ["\\neq lost in display maths", (f) => (f.questions[0].stem = "$$a \neq b$$"), /\\neq/],
    ["\\nu lost in display maths", (f) => (f.questions[0].stem = "$$\nu$$"), /\\nu/],
    ["\\nabla lost in a block", (f) => (f.questions[0].stem = "$$\n\nabla f\n$$"), /\\nabla/],
    ["options out of order", (f) => f.questions[0].options.reverse(), /A, B, C, D/],
    ["options skipping a letter", (f) => (f.questions[0].options[3].id = "E"), /A, B, C, D/],
    ["symlink to a disallowed type", (f) => (f.questions[0].image.file = "images/disguised.png"), /PNG, JPEG or WebP/],
    ["digit after closing $", (f) => (f.questions[0].stem = "costs $5,$6"), /followed by a digit/],
  ];
  it.each(bad)("rejects %s", (_name, change, expected) => {
    expect(errorsFor(change)).toMatch(expected);
  });
});

describe("text that must stay valid", () => {
  it.each([
    ["a table", "| x | y |\n|---|---|\n| $1$ | $2$ |"],
    ["CRLF", "one\r\ntwo $$\r\nx\r\n$$"],
    ["a display block starting with u", "$$\nu = x^2\n$$"],
    ["multi-line display maths", "$$\n\\begin{aligned}\na &= 1 \\\\\nb &= 2\n\\end{aligned}\n$$"],
  ])("accepts %s", (_name, stem) => {
    expect(errorsFor((f) => (f.questions[0].stem = stem))).toBe("");
  });
});

describe("splitContent", () => {
  it("leaks no answer or explanation to the student payload", () => {
    const { student, answerKey } = splitContent(valid());
    const json = JSON.stringify(student);
    expect(json).not.toMatch(/SECRET|"answer"|"explanation"/);
    expect(student.questions.map((q) => q.id)).toEqual(["q1", "q2"]);
    expect(student.questions[0]?.image?.file).toBe("images/a.png");
    expect(answerKey).toEqual({
      mockId: "m",
      version: 1,
      answers: { q1: { answer: "B", explanation: "SECRET-WHY" }, q2: { answer: null, explanation: "SECRET-MARKING" } },
    });
  });
});

describe("versionErrors", () => {
  const published = valid((f) => (f.mock.status = "published"));
  it("freezes a published version", () => {
    expect(versionErrors(published, published)).toEqual([]);
    expect(versionErrors(published, valid((f) => (f.mock.title = "New")))).not.toEqual([]);
    expect(versionErrors(published, valid((f) => (f.mock.version = 2)))).toEqual([]);
  });
  it("lets a draft change but not go backwards or swap mocks", () => {
    expect(versionErrors(valid(), published)).toEqual([]);
    expect(versionErrors(valid((f) => (f.mock.version = 2)), valid())).not.toEqual([]);
    expect(versionErrors(valid(), valid((f) => (f.mock.id = "other")))).not.toEqual([]);
  });
});

describe("loadContent", () => {
  const envelope = () => ({ ...fixture(), passages: [{ id: "p1", body: "b" }], questions: [] });
  const header = "id,section,number,kind,passage_id,stem,option_a,option_b,option_c,option_d,answer";
  const load = (csv: string) => {
    writeFileSync(join(dir, "e.json"), JSON.stringify(envelope()));
    writeFileSync(join(dir, "q.csv"), csv);
    return loadContent(join(dir, "e.json"), join(dir, "q.csv"));
  };

  it("reads Excel CSV: BOM, semicolons, quotes, line breaks, blank rows", () => {
    const csv = `\uFEFF${header.replaceAll(",", ";")}\r\nq1;MATH;1;MCQ;;"Say ""hi"";\nthen";1,5;2;3;4;A\r\n;;;;;;;;;;\r\nq2;CT;1;OPEN;p1;Why?;;;;;\r\n`;
    const result = load(csv);
    expect(result.ok && result.content.questions.map((q) => [q.stem, q.options.length])).toEqual([['Say "hi";\nthen', 4], ["Why?", 0]]);
  });

  it("reports the spreadsheet row", () => {
    const result = load(`${header}\nq1,MATH,1,MCQ,,Ok?,1,2,3,4,A\nq2,CT,one,MCQ,,Ok?,1,2,3,4,A\n`);
    expect(!result.ok && result.errors.map(formatError).join()).toMatch(/row 3.*q2.*number/);
  });

  it("reports a duplicate id at the repeated row", () => {
    const result = load(`${header}\nq1,MATH,1,MCQ,,Ok?,1,2,3,4,A\nq1,CT,1,MCQ,,Ok?,1,2,3,4,A\n`);
    expect(!result.ok && result.errors.map(formatError)).toEqual(['row 3 q1 questions[1].id: duplicate question id "q1"']);
  });

  it("ignores empty cells under blank headings", () => {
    expect(load(`${header},,\nq1,MATH,1,MCQ,,Ok?,1,2,3,4,A,,\nq2,CT,1,OPEN,,Why?,,,,,,,\n`).ok).toBe(true);
  });

  it.each([
    ["duplicate column", `${header},Stem\n`, /duplicate column.*stem/],
    ["cell under a blank heading", `${header},\nq1,MATH,1,MCQ,,Ok?,1,2,3,4,A,lost\n`, /row 2.*no column heading/],
    ["unknown column", `${header},colour\n`, /colour/],
    ["missing column", "id,section\n", /missing column/],
    ["extra cell", `${header}\nq1,MATH,1,MCQ,,Ok?,1,2,3,4,A,oops\n`, /row 2.*no column heading/],
    ["open quote", `${header}\n"q1\n`, /quote/],
    ["wrong encoding", `${header}\n\uFFFD\n`, /UTF-8/],
  ])("rejects %s", (_name, csv, expected) => {
    const result = load(csv);
    expect(!result.ok && result.errors.map(formatError).join()).toMatch(expected);
  });

  it("reports unreadable and malformed files instead of throwing", () => {
    writeFileSync(join(dir, "broken.json"), "{");
    expect(loadContent(join(dir, "broken.json")).ok).toBe(false);
    expect(loadContent(join(dir, "absent.json")).ok).toBe(false);
  });

  it("accepts the shipped templates", () => {
    const result = loadContent(here("../templates/mock.json"), here("../templates/questions.csv"));
    expect(result.ok ? [] : result.errors).toEqual([]);
  });

  it("accepts the whole seed set once converted", () => {
    const seed = (name: string) => JSON.parse(readFileSync(here(`../../database/test/fixtures/${name}.json`), "utf8"));
    const math = seed("mathematics");
    const ct = seed("critical-thinking");
    const passages: { id: string; body: string }[] = [];
    const convert = (section: string) => (q: any, i: number) => {
      if (q.passage) passages.push({ id: `p-${q.id}`, body: q.passage });
      const opts: string[] = q.options ?? [];
      return {
        id: q.id, section, number: i + 1, kind: q.options ? "MCQ" : "OPEN", topic: q.topic,
        ...(q.passage && { passageId: `p-${q.id}` }),
        stem: q.stem ?? q.prompt,
        options: opts.map((text, n) => ({ id: "ABCDE"[n], text })),
        answer: q.options ? "ABCDE"[q.correct] : null,
        explanation: q.explanation,
      };
    };
    const questions = [...math.questions.map(convert("MATH")), ...[...ct.questions, ct.openQuestion].map(convert("CT"))];
    expect(errorsFor((f) => Object.assign(f, { passages, questions }))).toBe("");
    expect(questions).toHaveLength(64);
  });

  it("runs as a CLI under plain Node", () => {
    const run = (...args: string[]) => execFileSync(process.execPath, [here("cli.ts"), ...args], { encoding: "utf8", stdio: "pipe" });
    expect(run(here("../templates/mock.json"), here("../templates/questions.csv"))).toMatch(/OK.*3 questions/s);
    expect(() => run(here("../templates/mock.json"))).toThrow(/no questions/);
    expect(() => run()).toThrow(/Usage/);
  });
});
