import { EXAM_SPEC } from "../../data/exam-spec";

export interface Faq { readonly q: string; readonly a: string }

const sections = EXAM_SPEC.sections
  .map((s) => `${s.name}: ${s.mcq} multiple-choice${s.open ? ` and ${s.open} open` : ""} in ${s.minutes} minutes`)
  .join(". ");

export const FAQS: readonly Faq[] = [
  { q: "Is elevate part of Cardiff University?", a: "No. elevate is an independent preparation platform, not affiliated with, endorsed by or sponsored by Cardiff University or Cardiff University Kazakhstan." },
  { q: "What is in the test?", a: `${sections}. ${EXAM_SPEC.order}.` },
  { q: "Can I use a calculator?", a: EXAM_SPEC.calculatorsAllowed ? "Yes." : "No. Calculators are not allowed." },
  { q: "Do wrong answers lose marks?", a: EXAM_SPEC.negativeMarking ? "Yes." : "No. There is no negative marking." },
  { q: "Is the real test taken on a computer?", a: EXAM_SPEC.delivery },
  { q: "Are these official exam questions?", a: "elevate is not affiliated with Cardiff University, and a mock here is not the test you will sit. Scores are unofficial." },
  { q: "Can I buy a plan now?", a: "Not with real money. Where test checkout is switched on, nothing is charged; prices shown are placeholders." },
  { q: "Why can't I register or log in?", a: "Verify your email address before you log in. The log-in page can send the verification link again or reset your password." },
];

/** Every word of the query must appear in the question or the answer. */
export function searchFaqs(query: string, faqs: readonly Faq[] = FAQS): readonly Faq[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return faqs.filter(({ q, a }) => words.every((w) => `${q} ${a}`.toLowerCase().includes(w)));
}
