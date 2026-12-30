import * as audit from "./audit.ts";
import * as content from "./content.ts";
import * as exam from "./exam.ts";
import * as identity from "./identity.ts";
import * as learning from "./learning.ts";
import * as payments from "./payments.ts";
import * as outbox from "./outbox.ts";

export * from "./audit.ts";
export * from "./content.ts";
export * from "./exam.ts";
export * from "./identity.ts";
export * from "./learning.ts";
export * from "./payments.ts";
export * from "./outbox.ts";

export const schema = { ...audit, ...content, ...exam, ...identity, ...learning, ...payments, ...outbox };
export type DatabaseSchema = typeof schema;
