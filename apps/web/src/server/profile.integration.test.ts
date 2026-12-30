import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDatabase } from "../../test/support";
import { createAuth } from "./auth";
import { parseEnv } from "./env";
import { deleteAccount, getProfile, saveExamDate, saveProfile } from "./profile";

const base = "http://localhost:3000";
const password = "correct-horse-battery";
let database: Awaited<ReturnType<typeof createTestDatabase>>;
let auth: ReturnType<typeof createAuth>;
const mails: { kind: string; to: string; url: string }[] = [];

beforeAll(async () => {
  database = await createTestDatabase();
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
});
