import { describe, expect, it } from "vitest";
import { FAQS, searchFaqs } from "./faq";

describe("searchFaqs", () => {
  it("returns everything for a blank query", () => expect(searchFaqs("  ")).toHaveLength(FAQS.length));
  it("matches all words, ignoring case", () => expect(searchFaqs("CALCULATOR use")).toHaveLength(1));
  it("returns nothing for an unknown word", () => expect(searchFaqs("zzz")).toEqual([]));
});
