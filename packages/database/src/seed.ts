import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { sql, eq } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "./client.ts";
import type { DatabaseTransaction } from "./repositories/content.ts";
import {
  examQuestionSets, examSections, examTemplates, examVersions, questionOptions,
  questions, questionVersions, subjects, topics,
} from "./schema/content.ts";
import { products } from "./schema/payments.ts";

const common = z.object({
  id: z.string().min(1),
  subject: z.string().min(1),
  topic: z.string().min(1),
  difficulty: z.enum(["easy", "medium", "hard"]),
  explanation: z.string().min(1),
});
const mcq = common.extend({
  stem: z.string().min(1),
  passage: z.string().min(1).optional(),
  options: z.array(z.string().min(1)).min(4).max(5),
  correct: z.number().int().nonnegative(),
}).refine((value) => value.correct < value.options.length, { message: "Correct option index is out of range" });
const openQuestion = common.extend({ prompt: z.string().min(1) });
const mathematics = z.object({ subject: z.literal("Mathematics"), questions: z.array(mcq).length(30) });
const criticalThinking = z.object({
  subject: z.literal("Critical Thinking"), questions: z.array(mcq).length(33), openQuestion,
});
type FixtureQuestion = z.infer<typeof mcq> | z.infer<typeof openQuestion>;
/** A readable slug for ASCII names; a hash otherwise, so names that differ only outside ASCII stay apart. */
export function topicCode(name: string): string {
  const slug = name.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug && /^[\x00-\x7f]*$/.test(name) ? slug : createHash("sha256").update(name).digest("hex").slice(0, 16);
}
const difficulty = { easy: 1, medium: 3, hard: 5 };
/** The seeded exam is practice filler: the app never suggests it as a next step. */
export const DEMO_EXAM_CODE = "fictional-fixture-v1";
const paragraph = (value: string) => ({ type: "paragraph", content: [{ type: "text", text: value }] });
export const document = (...paragraphs: string[]) => ({ type: "doc", content: paragraphs.map(paragraph) });

async function loadFixture() {
  const dir = new URL("../../../content/seed/", import.meta.url);
  const [math, ct] = await Promise.all([
    readFile(new URL("mathematics.json", dir), "utf8"),
    readFile(new URL("critical-thinking.json", dir), "utf8"),
  ]);
  const first = mathematics.parse(JSON.parse(math));
  const second = criticalThinking.parse(JSON.parse(ct));
  const sections = [
    { code: "math", title: first.subject, items: first.questions },
    { code: "critical_thinking", title: second.subject, items: [...second.questions, second.openQuestion] },
  ];
  const ids = new Set<string>();
  for (const { title, items } of sections) {
    for (const item of items) {
      if (item.subject !== title || ids.has(item.id)) throw new Error(`Invalid fixture question: ${item.id}`);
      ids.add(item.id);
    }
  }
  return sections;
}

async function seedQuestion(tx: DatabaseTransaction, subjectId: string, item: FixtureQuestion): Promise<string> {
  const code = topicCode(item.topic);
  const [insertedTopic] = await tx.insert(topics).values({ subjectId, code, name: item.topic })
    .onConflictDoNothing({ target: [topics.subjectId, topics.code] }).returning({ id: topics.id });
  const topicId = insertedTopic?.id ?? (await tx.select({ id: topics.id }).from(topics)
    .where(sql`${topics.subjectId} = ${subjectId} and ${topics.code} = ${code}`))[0]!.id;
  const [question] = await tx.insert(questions).values({ subjectId }).returning({ id: questions.id });
  const stem = "prompt" in item ? document(item.prompt)
    : item.passage ? document(item.passage, item.stem) : document(item.stem);
  const [version] = await tx.insert(questionVersions).values({
    questionId: question!.id, versionNo: 1, kind: "options" in item ? "mcq" : "open",
    topicId, stem, explanation: document(item.explanation), difficulty: difficulty[item.difficulty],
    contentHash: createHash("sha256").update(JSON.stringify(item)).digest("hex"),
  }).returning({ id: questionVersions.id });
  if ("options" in item) {
    await tx.insert(questionOptions).values(item.options.map((option, index) => ({
      questionVersionId: version!.id, label: String.fromCharCode(65 + index),
      sort: index + 1, body: document(option), isCorrect: index === item.correct,
    })));
  }
  await tx.update(questionVersions).set({ status: "published", publishedAt: sql`now()` })
    .where(eq(questionVersions.id, version!.id));
  await tx.update(questions).set({ currentVersionId: version!.id }).where(eq(questions.id, question!.id));
  return version!.id;
}

const PRACTICE_CODE = "practice-demo-v1";

/** Loads original fictional practice content under a reserved template code. */
export const seedDemoExam = (db: Database) =>
  seedExam(db, { code: DEMO_EXAM_CODE, title: "Fictional practice fixture (unofficial)", mode: "cardiff_mock" });

/** The practice pool: only questions of "practice" templates are served with their answers outside an exam. */
export const seedPractice = (db: Database) =>
  seedExam(db, { code: PRACTICE_CODE, title: "Fictional practice questions", mode: "practice" });

/** Placeholder price until the client decides. Only the mock payment provider can sell it. */
export async function seedProducts(db: Database): Promise<void> {
  await db.insert(products).values({
    sku: "mock-pack-3", title: "Mock pack (3 mock attempts)", priceMinor: 24_900_00n, grants: { mock_credits: 3 },
  }).onConflictDoNothing({ target: products.sku });
}

async function seedExam(
  db: Database, exam: { code: string; title: string; mode: "cardiff_mock" | "practice" },
): Promise<string> {
  const fixture = await loadFixture();
  return db.transaction(async (tx) => {
    const [template] = await tx.insert(examTemplates).values({
      ...exam, isFree: true,
    }).onConflictDoNothing({ target: examTemplates.code }).returning({ id: examTemplates.id });
    if (!template) {
      const [existing] = await tx.select({ id: examVersions.id }).from(examVersions)
        .innerJoin(examTemplates, eq(examTemplates.id, examVersions.templateId))
        .where(sql`${examTemplates.code} = ${exam.code} and ${examVersions.versionNo} = 1`);
      if (!existing) throw new Error("Reserved fixture template exists without its initial version");
      return existing.id;
    }
    const [version] = await tx.insert(examVersions).values({
      templateId: template.id, versionNo: 1, scoringSpec: { version: 1, mathTotal: 30, ctTotal: 33 },
    }).returning({ id: examVersions.id });
    for (const [index, group] of fixture.entries()) {
      const [insertedSubject] = await tx.insert(subjects).values({ code: group.code, name: group.title })
        .onConflictDoNothing({ target: subjects.code }).returning({ id: subjects.id });
      const subjectId = insertedSubject?.id ?? (await tx.select({ id: subjects.id }).from(subjects)
        .where(eq(subjects.code, group.code)))[0]!.id;
      const [section] = await tx.insert(examSections).values({
        examVersionId: version!.id, subjectId, position: index + 1, title: group.title, durationSeconds: 3600,
      }).returning({ id: examSections.id });
      for (const [position, item] of group.items.entries()) {
        const countsInScore = "options" in item;
        await tx.insert(examQuestionSets).values({
          examSectionId: section!.id, position: position + 1,
          questionVersionId: await seedQuestion(tx, subjectId, item),
          countsInScore, points: countsInScore ? 1 : 0,
        });
      }
    }
    await tx.update(examVersions).set({ status: "published", publishedAt: sql`now()` })
      .where(eq(examVersions.id, version!.id));
    return version!.id;
  });
}
