import { createHash } from "node:crypto";
import { and, asc, eq, inArray, isNull, notInArray, sql } from "drizzle-orm";
import type { Database } from "./client.ts";
import type { DatabaseTransaction } from "./repositories/content.ts";
import { auditLogs } from "./schema/audit.ts";
import {
  examQuestionSets, examSections, examTemplates, examVersions, questionOptions,
  questions, questionVersions, subjects, topics,
} from "./schema/content.ts";
import { document, topicCode } from "./seed.ts";

/** The parts of a validated elevate-content/1 file that are stored. */
export interface MockInput {
  mock: { id: string; title: string; version: number; sections: readonly { id: "MATH" | "CT"; minutes: number }[] };
  passages: readonly { id: string; title?: string | undefined; body: string }[];
  questions: readonly {
    section: "MATH" | "CT"; number: number; kind: "MCQ" | "OPEN"; topic?: string | undefined; passageId?: string | undefined;
    stem: string; image?: unknown; options: readonly { id: string; text: string; image?: unknown }[];
    answer: string | null; explanation?: string | undefined;
  }[];
}

const SUBJECTS = { MATH: { code: "math", name: "Mathematics" }, CT: { code: "critical_thinking", name: "Critical Thinking" } } as const;

function planned({ mock, passages, questions: all }: MockInput) {
  if (!/^[a-z0-9][a-z0-9-]{0,99}$/i.test(mock.id)) throw new Error("mock.id may only contain letters, digits and hyphens");
  // shortcut: no image storage yet; add question_assets here when a mock needs pictures.
  if (all.some((q) => q.image || q.options.some((o) => o.image))) throw new Error("Images cannot be imported yet");
  if (!(["MATH", "CT"] as const).every((id) => all.some((q) => q.section === id && q.kind === "MCQ"))) {
    throw new Error("A mock needs multiple-choice questions in both MATH and CT");
  }
  return mock.sections.map((section) => ({
    ...section,
    items: all.filter((q) => q.section === section.id).sort((a, b) => a.number - b.number).map((question) => {
      const passage = passages.find((p) => p.id === question.passageId);
      const stem = passage
        ? { ...document(passage.body, question.stem), title: passage.title ?? "Passage" }
        : document(question.stem);
      const hash = createHash("sha256").update(JSON.stringify([question, stem, section])).digest("hex");
      return { question, stem, hash };
    }),
  }));
}

async function insertQuestion(
  tx: DatabaseTransaction, subjectId: string, { question, stem, hash }: ReturnType<typeof planned>[number]["items"][number],
): Promise<string> {
  const name = question.topic ?? "General";
  const code = topicCode(name);
  await tx.insert(topics).values({ subjectId, code, name }).onConflictDoNothing({ target: [topics.subjectId, topics.code] });
  const [topic] = await tx.select({ id: topics.id }).from(topics).where(and(eq(topics.subjectId, subjectId), eq(topics.code, code)));
  const [row] = await tx.insert(questions).values({ subjectId }).returning({ id: questions.id });
  const [version] = await tx.insert(questionVersions).values({
    questionId: row!.id, versionNo: 1, kind: question.kind === "MCQ" ? "mcq" : "open", topicId: topic!.id, stem,
    explanation: question.explanation === undefined ? null : document(question.explanation), difficulty: 3, contentHash: hash,
  }).returning({ id: questionVersions.id });
  if (question.options.length) {
    await tx.insert(questionOptions).values(question.options.map((option, index) => ({
      questionVersionId: version!.id, label: option.id, sort: index + 1, body: document(option.text),
      isCorrect: option.id === question.answer,
    })));
  }
  await tx.update(questionVersions).set({ status: "published" }).where(eq(questionVersions.id, version!.id));
  await tx.update(questions).set({ currentVersionId: version!.id }).where(eq(questions.id, row!.id));
  return version!.id;
}

async function storedHashes(tx: DatabaseTransaction, versionId: string): Promise<string> {
  const rows = await tx.select({ hash: questionVersions.contentHash }).from(examSections)
    .innerJoin(examQuestionSets, eq(examQuestionSets.examSectionId, examSections.id))
    .innerJoin(questionVersions, eq(questionVersions.id, examQuestionSets.questionVersionId))
    .where(eq(examSections.examVersionId, versionId))
    .orderBy(asc(examSections.position), asc(examQuestionSets.position));
  return rows.map((row) => row.hash).join();
}

/** Takes the questions of this exam's replaced versions out of the bank, unless a live exam still uses them. */
export async function archiveReplaced(tx: DatabaseTransaction, templateId: string): Promise<void> {
  const used = () => tx.select({ id: questionVersions.questionId }).from(examVersions)
    .innerJoin(examSections, eq(examSections.examVersionId, examVersions.id))
    .innerJoin(examQuestionSets, eq(examQuestionSets.examSectionId, examSections.id))
    .innerJoin(questionVersions, eq(questionVersions.id, examQuestionSets.questionVersionId));
  await tx.update(questions).set({ archivedAt: sql`now()` }).where(and(
    isNull(questions.archivedAt),
    inArray(questions.id, used().where(and(eq(examVersions.templateId, templateId), eq(examVersions.status, "archived")))),
    notInArray(questions.id, used().where(eq(examVersions.status, "published"))),
  ));
}

/** The import command has no signed-in actor. */
function audit(
  tx: DatabaseTransaction, action: string, targetType: string, targetId: string, change: { before?: unknown; after: unknown },
) {
  return tx.insert(auditLogs).values({ actorRole: "cli", action, targetType, targetId, ...change });
}

/**
 * Publishes a mock as free or paid. Importing the same file again only applies that choice; changed content needs a
 * higher mock.version, which replaces the live one (running attempts keep the version they started).
 */
export async function importMock(
  db: Database, content: MockInput, { isFree }: { isFree: boolean },
): Promise<{ versionId: string; created: boolean }> {
  const sections = planned(content);
  const { mock } = content;
  return db.transaction(async (tx) => {
    await tx.insert(examTemplates).values({ code: mock.id, title: mock.title, mode: "cardiff_mock", isFree })
      .onConflictDoNothing({ target: examTemplates.code });
    const [template] = await tx.select({ id: examTemplates.id, isFree: examTemplates.isFree }).from(examTemplates)
      .where(eq(examTemplates.code, mock.id)).for("update");
    if (template!.isFree !== isFree) {
      await tx.update(examTemplates).set({ isFree }).where(eq(examTemplates.id, template!.id));
      await audit(tx, "exam.access", "exam_template", template!.id, { before: { isFree: template!.isFree }, after: { isFree } });
    }
    const versions = await tx.select({ id: examVersions.id, no: examVersions.versionNo, status: examVersions.status })
      .from(examVersions).where(eq(examVersions.templateId, template!.id));
    const same = versions.find((v) => v.no === mock.version);
    if (same) {
      if (same.status === "archived") throw new Error(`Version ${mock.version} is archived: raise mock.version`);
      const incoming = sections.flatMap((s) => s.items.map((i) => i.hash)).join();
      if (await storedHashes(tx, same.id) !== incoming) throw new Error(`Version ${mock.version} already differs: raise mock.version`);
      return { versionId: same.id, created: false };
    }
    if (versions.some((v) => v.no > mock.version)) throw new Error("A newer version is already imported");
    await tx.update(examTemplates).set({ title: mock.title }).where(eq(examTemplates.id, template!.id));
    const replaced = await tx.update(examVersions).set({ status: "archived" })
      .where(and(eq(examVersions.templateId, template!.id), eq(examVersions.status, "published"))).returning({ id: examVersions.id });
    for (const { id } of replaced) {
      await audit(tx, "exam.archive", "exam_version", id, { before: { status: "published" }, after: { status: "archived" } });
    }
    const count = (id: "MATH" | "CT") => content.questions.filter((q) => q.section === id && q.kind === "MCQ").length;
    const [version] = await tx.insert(examVersions).values({
      templateId: template!.id, versionNo: mock.version,
      scoringSpec: { version: 1, mathTotal: count("MATH"), ctTotal: count("CT") },
    }).returning({ id: examVersions.id });
    for (const [index, section] of sections.entries()) {
      const { code, name } = SUBJECTS[section.id];
      await tx.insert(subjects).values({ code, name }).onConflictDoNothing({ target: subjects.code });
      const [subject] = await tx.select({ id: subjects.id }).from(subjects).where(eq(subjects.code, code));
      const [stored] = await tx.insert(examSections).values({
        examVersionId: version!.id, subjectId: subject!.id, position: index + 1, title: name, durationSeconds: section.minutes * 60,
      }).returning({ id: examSections.id });
      for (const [position, item] of section.items.entries()) {
        const counts = item.question.kind === "MCQ";
        await tx.insert(examQuestionSets).values({
          examSectionId: stored!.id, position: position + 1, questionVersionId: await insertQuestion(tx, subject!.id, item),
          countsInScore: counts, points: counts ? 1 : 0,
        });
      }
    }
    await tx.update(examVersions).set({ status: "published" }).where(eq(examVersions.id, version!.id));
    await archiveReplaced(tx, template!.id);
    await audit(tx, "exam.publish", "exam_version", version!.id, { after: { code: mock.id, versionNo: mock.version, isFree } });
    return { versionId: version!.id, created: true };
  });
}
