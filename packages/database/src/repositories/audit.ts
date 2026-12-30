import { auditLogs } from "../schema/audit.ts";
import type { DatabaseReader } from "./content.ts";

export interface Actor { id: string; role: string }

/** Call inside the transaction of the change it records, so neither can exist without the other. */
export async function writeAudit(
  db: DatabaseReader, actor: Actor,
  entry: { action: string; targetType: string; targetId: string; reason?: string; before?: unknown; after?: unknown },
): Promise<void> {
  await db.insert(auditLogs).values({ actorId: actor.id, actorRole: actor.role, ...entry });
}
