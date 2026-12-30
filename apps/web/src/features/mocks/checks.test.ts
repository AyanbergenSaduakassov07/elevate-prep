import { describe, expect, it } from "vitest";
import { deviceChecks } from "./checks";

const good = { storage: true, dialog: true, online: true, width: 1440 };
const states = (facts: typeof good) => deviceChecks(facts).map((c) => c.state);

describe("device checks", () => {
  it("passes a capable desktop", () => expect(states(good)).toEqual(["ok", "ok", "ok", "ok"]));
  it("only warns about a phone or a lost connection", () => expect(states({ ...good, width: 390, online: false })).toEqual(["ok", "ok", "warn", "warn"]));
  it("blocks when answers cannot be saved", () => expect(states({ ...good, storage: false })[0]).toBe("bad"));
});
