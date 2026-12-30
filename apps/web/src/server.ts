import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import { getAuth } from "./server/auth.ts";

getAuth(); // validate the environment at startup, not on the first request

export default createServerEntry({ fetch: (request) => handler.fetch(request) });
