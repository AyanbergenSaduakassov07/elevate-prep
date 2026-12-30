/** A throwaway database and an elevate-content/1 mock built from the fictional fixture questions. */
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { createDatabaseConnection, migrateDatabase } from "@elevate/database";

const root = (path: string) => fileURLToPath(new URL(`../../../${path}`, import.meta.url));

function baseUrl(): string {
  if (!process.env.DATABASE_TEST_URL && !process.env.DATABASE_URL) {
    try {
      loadEnvFile(root(".env"));
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
      loadEnvFile(root(".env.example"));
    }
  }
  return process.env.DATABASE_TEST_URL ?? process.env.DATABASE_URL!;
}

/** The name is always random, so the clean-up can only ever remove a database made here. */
export async function createTestDatabase() {
  const name = `elevate_web_test_${randomUUID().replaceAll("-", "")}`;
  const admin = createDatabaseConnection({ DATABASE_URL: baseUrl() });
  await admin.pool.query(`create database ${name}`);
  const url = new URL(baseUrl());
  url.pathname = `/${name}`;
  const connection = createDatabaseConnection({ DATABASE_URL: url.href });
  await migrateDatabase(connection.db);
  return {
    ...connection,
    url: url.href,
    async drop() {
      await connection.close();
      await admin.pool.query(`drop database ${name} with (force)`);
      await admin.close();
    },
  };
}

interface SeedQuestion { topic: string; passage?: string; stem: string; options: string[]; correct: number; explanation: string }
const seed = (file: string) => JSON.parse(readFileSync(root(`packages/database/test/fixtures/${file}`), "utf8")) as {
  questions: SeedQuestion[];
  openQuestion?: { topic: string; prompt: string; explanation: string };
};

export function fixtureMock(version = 1) {
  const math = seed("mathematics.json");
  const ct = seed("critical-thinking.json");
  const passages: { id: string; title: string; body: string }[] = [];
  const convert = (section: "MATH" | "CT", list: SeedQuestion[]) => list.map((q, i) => {
    const passageId = q.passage === undefined ? undefined : `p-${section}-${i}`;
    if (passageId) passages.push({ id: passageId, title: "Passage", body: q.passage! });
    return {
      id: `${section}-${i + 1}`, section, number: i + 1, kind: "MCQ", topic: q.topic, stem: q.stem, explanation: q.explanation,
      ...(passageId && { passageId }),
      options: q.options.map((text, j) => ({ id: "ABCDE"[j]!, text })), answer: "ABCDE"[q.correct]!,
    };
  });
  const questions = [
    ...convert("MATH", math.questions),
    ...convert("CT", ct.questions),
    {
      id: "CT-open", section: "CT", number: ct.questions.length + 1, kind: "OPEN", topic: ct.openQuestion!.topic,
      stem: ct.openQuestion!.prompt, options: [], answer: null, explanation: ct.openQuestion!.explanation,
    },
  ];
  return {
    format: "elevate-content/1",
    mock: {
      id: "fixture-mock", title: "Fixture mock", version, status: "published",
      sections: [{ id: "MATH", minutes: 60 }, { id: "CT", minutes: 60 }],
    },
    passages,
    questions,
  };
}

/** The key of the fixture, by section position. */
export const fixtureKeys = () => [seed("mathematics.json"), seed("critical-thinking.json")]
  .map((s) => s.questions.map((q) => "ABCDE"[q.correct]!));
