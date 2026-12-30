import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { parseContent } from "@elevate/content";
import { getAdminCounts, importMock, listUsers } from "@elevate/database";
import { createTestDatabase, fixtureMock } from "../../test/support";
import { createAuth } from "./auth";
import { parseEnv } from "./env";
import { finishSection, saveExamAnswers, startExam } from "./exam";
import { deleteAccount, getProfile, saveExamDate, saveProfile } from "./profile";

const base = "http://localhost:3000";
const password = "correct-horse-battery";
let database: Awaited<ReturnType<typeof createTestDatabase>>;
let auth: ReturnType<typeof createAuth>;
const mails: { kind: string; to: string; url: string }[] = [];

beforeAll(async () => {
  database = await createTestDatabase();
  const parsed = parseContent(fixtureMock(), fileURLToPath(new URL(".", import.meta.url)));
  if (!parsed.ok) throw new Error("The fixture mock is invalid");
  await importMock(database.db, parsed.content, { isFree: true });
  auth = createAuth(database.db, parseEnv({
    DATABASE_URL: database.url, BETTER_AUTH_URL: base, BETTER_AUTH_SECRET: "s".repeat(40), NODE_ENV: "test",
  }), async (kind, to, url) => { mails.push({ kind, to, url }); });
}, 60_000);
afterAll(() => database?.drop());

const rows = async (sql: string, value: string) => (await database.pool.query(sql, [value])).rows;
const userBy = async (column: "id" | "email", value: string) => (await rows(`select * from "user" where ${column} = $1`, value))[0];

const post = (path: string, body: object, cookie = "") => auth.handler(new Request(`${base}/api/auth${path}`, {
  method: "POST", headers: { "content-type": "application/json", origin: base, cookie }, body: JSON.stringify(body),
}));

async function signedIn(email: string) {
  await post("/sign-up/email", { name: "Aru Test", email, password });
  await rows(`update "user" set email_verified = true where email = $1`, email);
  const response = await post("/sign-in/email", { email, password });
  const cookie = response.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  const { id } = await userBy("email", email);
  return { cookie, id: id as string, headers: new Headers({ cookie, origin: base }) };
}

describe("exam date", () => {
  it("starts empty, is saved, can change and survives a profile save", async () => {
    const { id } = await signedIn("date@example.test");
    expect((await getProfile(database.db, id)).examDate).toBeNull();
    await saveExamDate(database.db, { id, name: "Aru Test" }, "2027-02-06");
    await saveExamDate(database.db, { id, name: "Aru Test" }, "2027-02-13");
    await saveProfile(database.db, id, { displayName: "Aru", timeZone: "Europe/London" });
    expect(await getProfile(database.db, id)).toEqual({ timeZone: "Europe/London", examDate: "2027-02-13" });
  });
  it("is refused by the database when it is not an exam date", async () => {
    const { id } = await signedIn("bad-date@example.test");
    await expect(saveExamDate(database.db, { id, name: "Aru" }, "2027-02-07" as "2027-02-06")).rejects.toThrow();
  });
});

describe("account deletion", () => {
  it("needs the password, then removes the personal data and every way in", async () => {
    const email = "leaving@example.test";
    const me = await signedIn(email);
    await saveExamDate(database.db, { id: me.id, name: "Aru Test" }, "2027-02-06");

    expect(await deleteAccount(auth, database.db, me.headers, "wrong-password-123")).toBe("wrong_password");
    expect(await deleteAccount(auth, database.db, me.headers, password)).toBe("deleted");

    const row = await userBy("id", me.id);
    expect(row).toMatchObject({ name: "Deleted account", banned: true, email_verified: false });
    expect(row.email).not.toContain("leaving");
    for (const table of ["profiles", "account", "session"]) {
      expect(await rows(`select 1 from ${table} where user_id = $1`, me.id)).toEqual([]);
    }
    expect((await post("/sign-in/email", { email, password })).status).toBe(401);
    expect(await auth.api.getSession({ headers: me.headers })).toBeNull();
    expect(await rows("select action from audit_logs where target_id = $1", me.id)).toEqual([{ action: "account.delete" }]);
    // The address is free again.
    await signedIn(email);
  });
  it("is refused to staff, whose accounts an administrator manages", async () => {
    const me = await signedIn("staff@example.test");
    await rows(`update "user" set role = 'admin' where id = $1`, me.id);
    expect(await deleteAccount(auth, database.db, me.headers, password)).toBe("staff");
  });
});

// Review findings 2, 5 and 7: deletion during a running mock with an autosave still in flight.
describe("account deletion during a mock", () => {
  it("waits for the save, removes the written answer and closes the attempt for good", async () => {
    const me = await signedIn("mid-exam@example.test");
    const begun = await startExam(database.db, me.id, "fixture-mock");
    if (begun.kind !== "ok") throw new Error(begun.kind);
    const { attemptId } = begun.state;
    await finishSection(database.db, me.id, attemptId, begun.lease, 1);
    const save = (openText: string, clientSeq: number) => saveExamAnswers(database.db, me.id, attemptId, begun.lease,
      [{ opId: randomUUID(), clientSeq, sectionPosition: 2, position: 34, selectedLabel: null, openText, flagged: false, eliminated: [] }]);
    await save("Written by Aru.", 1);
    const written = () => rows("select open_text from attempt_answers where attempt_id = $1 and question_position = 34", attemptId);
    expect(await written()).toEqual([{ open_text: "Written by Aru." }]);

    const other = await database.pool.connect();
    let deletion: Promise<unknown>;
    try {
      await other.query("begin");
      await other.query("select 1 from attempts where id = $1 for update", [attemptId]);
      await other.query("update attempt_answers set open_text = 'Still typing, Aru.' where attempt_id = $1 and question_position = 34", [attemptId]);
      deletion = deleteAccount(auth, database.db, me.headers, password);
      await new Promise((resolve) => setTimeout(resolve, 500));
      await other.query("commit");
    } finally {
      other.release();
    }
    expect(await deletion).toBe("deleted");
    expect(await written()).toEqual([{ open_text: null }]);
    expect(await rows("select status from attempts where id = $1", attemptId)).toEqual([{ status: "invalidated" }]);

    await save("After deletion.", 2);
    expect(await written()).toEqual([{ open_text: null }]);
    // Requests that passed their session check just before the deletion write nothing personal back.
    await expect(saveExamDate(database.db, { id: me.id, name: "Aru Test" }, "2027-02-06")).rejects.toThrow();
    await expect(saveProfile(database.db, me.id, { displayName: "Aru Test", timeZone: "Asia/Almaty" })).rejects.toThrow();
    expect(await rows("select 1 from profiles where user_id = $1", me.id)).toEqual([]);
    expect((await startExam(database.db, me.id, "fixture-mock")).kind).not.toBe("ok");
  });
  it("leaves the deleted account out of the admin count and list", async () => {
    const me = await signedIn("counted@example.test");
    const before = (await getAdminCounts(database.db)).users;
    await deleteAccount(auth, database.db, me.headers, password);
    expect((await getAdminCounts(database.db)).users).toBe(before - 1);
    expect((await listUsers(database.db)).users.map((u) => u.name)).not.toContain("Deleted account");
  });
});

describe("email change", () => {
  it("needs approval from the old address, then verification of the new one", async () => {
    const me = await signedIn("old@example.test");
    const emailNow = async () => (await userBy("id", me.id)).email;
    mails.length = 0;
    expect((await post("/change-email", { newEmail: "new@example.test" }, me.cookie)).status).toBe(200);
    expect(mails.map((m) => [m.kind, m.to])).toEqual([["change", "old@example.test"]]);
    await auth.handler(new Request(mails[0]!.url, { headers: { cookie: me.cookie } }));
    expect(await emailNow()).toBe("old@example.test");
    expect(mails.at(-1)).toMatchObject({ kind: "verify", to: "new@example.test" });
    await auth.handler(new Request(mails.at(-1)!.url, { headers: { cookie: me.cookie } }));
    expect(await emailNow()).toBe("new@example.test");
  });
  // Review finding 1: whoever holds the old mailbox or another session must be cut off.
  it("kills earlier reset links and every session once the address changes", async () => {
    const me = await signedIn("before@example.test");
    const elsewhere = await post("/sign-in/email", { email: "before@example.test", password });
    const stolen = new Headers({ cookie: elsewhere.headers.getSetCookie().map((c) => c.split(";")[0]).join("; "), origin: base });
    mails.length = 0;
    await post("/request-password-reset", { email: "before@example.test", redirectTo: "/reset-password" });
    const token = new URL(mails[0]!.url).pathname.split("/").at(-1)!;

    await post("/change-email", { newEmail: "after@example.test" }, me.cookie);
    await auth.handler(new Request(mails.at(-1)!.url, { headers: { cookie: me.cookie } }));
    await auth.handler(new Request(mails.at(-1)!.url, { headers: { cookie: me.cookie } }));
    expect((await userBy("id", me.id)).email).toBe("after@example.test");

    expect((await post("/reset-password", { token, newPassword: "attacker-password-1" })).status).toBe(400);
    expect(await auth.api.getSession({ headers: stolen })).toBeNull();
    expect(await auth.api.getSession({ headers: me.headers })).toBeNull();
  });
  // Review finding 6: the approval link stays valid for an hour and can be opened again and again.
  it("does not let a replayed approval link flood the new address", async () => {
    const me = await signedIn("replay@example.test");
    mails.length = 0;
    await post("/change-email", { newEmail: "target@example.test" }, me.cookie);
    const approval = mails[0]!.url;
    for (let i = 0; i < 10; i++) await auth.handler(new Request(approval));
    expect(mails.filter((m) => m.to === "target@example.test")).toHaveLength(3);
  });
});
