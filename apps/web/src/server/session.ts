import { consumeRateLimit, getDb } from "@elevate/database";
import { redirect } from "@tanstack/react-router";
import { getRequest, getRequestHeaders, setResponseStatus } from "@tanstack/react-start/server";
import { allows, type Level } from "../lib/access.ts";
import { getAuth } from "./auth.ts";

/** POST server functions per account per minute, far above what one person taking an exam sends. */
export const WRITE_LIMIT = 300;

/** The signed-in user from the session cookie. Never take a user id from the client. */
export async function requireUser(level: Level = "student") {
  const session = await getAuth().api.getSession({ headers: getRequestHeaders() });
  // Better Auth checks a ban only when a session is created, so a ban set later is checked here.
  const { banned, banExpires } = session?.user ?? {};
  if (!session || (banned && (!banExpires || banExpires > new Date()))) throw redirect({ to: "/login" });
  if (!allows(session.user.role, level)) {
    setResponseStatus(403);
    throw new Error("Forbidden");
  }
  // Every write is a POST server function that comes through here; auth endpoints are limited in auth.ts.
  if (getRequest().method === "POST" && !await consumeRateLimit(getDb(), `write:${session.user.id}`, WRITE_LIMIT, 60_000)) {
    setResponseStatus(429);
    throw new Error("Too many requests. Please try again in a minute.");
  }
  return session.user;
}
