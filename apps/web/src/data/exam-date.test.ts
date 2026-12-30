import { describe, expect, it } from "vitest";
import { countdown, formatExamDate } from "./exam-date";

const at = (iso: string) => Date.parse(iso);

describe("exam countdown", () => {
  it("counts to the start of the date in Asia/Almaty (UTC+5)", () => {
    expect(countdown("2027-02-06", at("2027-02-04T16:58:59Z"))).toEqual({ phase: "upcoming", days: 1, hours: 2, minutes: 1, seconds: 1 });
    expect(countdown("2027-02-06", at("2027-02-05T18:59:59Z"))).toMatchObject({ phase: "upcoming", days: 0, seconds: 1 });
  });
  it("says today for the whole Almaty day, then passed", () => {
    expect(countdown("2027-02-13", at("2027-02-12T19:00:00Z"))).toEqual({ phase: "today" });
    expect(countdown("2027-02-13", at("2027-02-13T18:59:59Z"))).toEqual({ phase: "today" });
    expect(countdown("2027-02-13", at("2027-02-13T19:00:00Z"))).toEqual({ phase: "passed" });
  });
  it("writes the date the same way in every time zone", () => {
    expect(formatExamDate("2027-02-06")).toBe("6 February 2027");
  });
});
