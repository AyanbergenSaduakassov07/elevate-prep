import type { Content, ImageRef, Option, Question } from "./schema.ts";

type StudentOption = { id: Option["id"]; text: string; image?: ImageRef };
export type StudentQuestion = Pick<Question, "id" | "section" | "number" | "kind" | "topic" | "passageId" | "stem" | "image"> & {
  options: StudentOption[];
};
export type StudentContent = Pick<Content, "format" | "mock" | "passages"> & { questions: StudentQuestion[] };
export interface AnswerKey {
  mockId: string;
  version: number;
  answers: Record<string, { answer: Question["answer"]; explanation?: string }>;
}

/** Fields are copied by name, so a field added to the schema later stays private until listed here. */
export function splitContent({ format, mock, passages, questions }: Content): { student: StudentContent; answerKey: AnswerKey } {
  return {
    student: {
      format,
      mock,
      passages,
      questions: questions.map(({ id, section, number, kind, topic, passageId, stem, image, options }) => ({
        id,
        section,
        number,
        kind,
        ...(topic !== undefined && { topic }),
        ...(passageId !== undefined && { passageId }),
        stem,
        ...(image && { image }),
        options: options.map(({ id, text, image }) => ({ id, text, ...(image && { image }) })),
      })),
    },
    answerKey: {
      mockId: mock.id,
      version: mock.version,
      answers: Object.fromEntries(
        questions.map(({ id, answer, explanation }) => [id, { answer, ...(explanation !== undefined && { explanation }) }]),
      ),
    },
  };
}

/** May `next` replace `previous`? A published version is never edited, only superseded. */
export function versionErrors(previous: Content, next: Content): string[] {
  const [before, after] = [previous.mock, next.mock];
  if (before.id !== after.id) return [`mock id changed from "${before.id}" to "${after.id}"`];
  if (after.version < before.version) return [`version went back from ${before.version} to ${after.version}`];
  // shortcut: compares parsed JSON only; an image replaced under the same name passes until assets are stored by hash
  if (before.status === "published" && after.version === before.version && JSON.stringify(previous) !== JSON.stringify(next)) {
    return [`version ${before.version} is published and cannot change: raise mock.version`];
  }
  return [];
}
