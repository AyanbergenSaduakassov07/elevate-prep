import { z } from "zod";

const text = z.string().refine((value) => value.trim() !== "", "must not be empty");
const positive = z.number().int().min(1);
const sectionId = z.enum(["MATH", "CT"]);
const optionId = z.enum(["A", "B", "C", "D", "E"]);
const image = z.strictObject({ file: text, alt: text });

export const contentSchema = z.strictObject({
  format: z.literal("elevate-content/1"),
  mock: z.strictObject({
    id: text,
    title: text,
    version: positive,
    status: z.enum(["draft", "published"]),
    sections: z.array(z.strictObject({ id: sectionId, minutes: positive })).min(1),
  }),
  passages: z.array(z.strictObject({ id: text, title: z.string().optional(), body: text })),
  questions: z.array(
    z.strictObject({
      id: text,
      section: sectionId,
      number: positive,
      kind: z.enum(["MCQ", "OPEN"]),
      topic: z.string().optional(),
      passageId: z.string().optional(),
      stem: text,
      image: image.optional(),
      // OPEN questions may leave the key out
      options: z.array(z.strictObject({ id: optionId, text: z.string(), image: image.optional() })).default([]),
      answer: optionId.nullable(),
      explanation: z.string().optional(),
    }),
  ),
});

export type Content = z.infer<typeof contentSchema>;
export type Mock = Content["mock"];
export type Passage = Content["passages"][number];
export type Question = Content["questions"][number];
export type Option = Question["options"][number];
export type ImageRef = z.infer<typeof image>;
