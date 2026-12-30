import { timestamp, uuid } from "drizzle-orm/pg-core";

export const id = () => uuid("id").defaultRandom().primaryKey();
export const instant = (name: string) => timestamp(name, { withTimezone: true });
