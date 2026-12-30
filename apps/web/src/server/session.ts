import { redirect } from "@tanstack/react-router";
import { getRequestHeaders, setResponseStatus } from "@tanstack/react-start/server";
import { allows, type Level } from "../lib/access.ts";
import { getAuth } from "./auth.ts";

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
  return session.user;
}
