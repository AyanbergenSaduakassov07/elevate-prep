/** The stored rich-text shape: paragraphs of markdown. In a stem, all paragraphs but the last are the passage. */
export function document(...paragraphs: string[]) {
  return { type: "doc", content: paragraphs.map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })) };
}

interface Doc { title?: string; content?: { content?: { text?: string }[] }[] }

export const paragraphsOf = (doc: unknown): string[] =>
  ((doc as Doc | null)?.content ?? []).map((p) => (p.content ?? []).map((t) => t.text ?? "").join(""));

export const textOf = (doc: unknown) => paragraphsOf(doc).join("\n\n");

export function stemOf(doc: unknown) {
  const paragraphs = paragraphsOf(doc);
  const stem = paragraphs.pop() ?? "";
  const title = (doc as Doc | null)?.title ?? "Passage";
  return { stem, ...(paragraphs.length > 0 && { passage: { title, paragraphs } }) };
}
