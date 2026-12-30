import { sql } from "drizzle-orm";
import { bigint, boolean, check, date, index, integer, pgTable, smallint, text, unique, uuid } from "drizzle-orm/pg-core";
import { id, instant } from "./columns.ts";

export const user = pgTable("user", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role", { enum: ["student", "content_admin", "admin"] }).notNull().default("student"),
  banned: boolean("banned").notNull().default(false),
  banReason: text("ban_reason"),
  banExpires: instant("ban_expires"),
  createdAt: instant("created_at").notNull().defaultNow(),
  updatedAt: instant("updated_at").notNull().defaultNow(),
}, (t) => [
  check("user_role", sql`${t.role} in ('student', 'content_admin', 'admin')`),
]);

export const session = pgTable("session", {
  id: id(),
  token: text("token").notNull().unique(),
  userId: uuid("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  impersonatedBy: uuid("impersonated_by").references(() => user.id, { onDelete: "set null" }),
  expiresAt: instant("expires_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: instant("created_at").notNull().defaultNow(),
  updatedAt: instant("updated_at").notNull().defaultNow(),
}, (t) => [
  index("session_user_idx").on(t.userId),
  index("session_impersonator_idx").on(t.impersonatedBy),
]);

export const account = pgTable("account", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  password: text("password"),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: instant("access_token_expires_at"),
  refreshTokenExpiresAt: instant("refresh_token_expires_at"),
  scope: text("scope"),
  createdAt: instant("created_at").notNull().defaultNow(),
  updatedAt: instant("updated_at").notNull().defaultNow(),
}, (t) => [
  index("account_user_idx").on(t.userId),
  unique("account_provider_account").on(t.providerId, t.accountId),
]);

export const verification = pgTable("verification", {
  id: id(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: instant("expires_at").notNull(),
  createdAt: instant("created_at").notNull().defaultNow(),
  updatedAt: instant("updated_at").notNull().defaultNow(),
}, (t) => [index("verification_identifier_idx").on(t.identifier)]);

export const rateLimit = pgTable("rate_limit", {
  id: id(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

export const profiles = pgTable("profiles", {
  userId: uuid("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  displayName: text("display_name").notNull(),
  birthYear: smallint("birth_year"),
  locale: text("locale", { enum: ["en", "ru", "kk"] }).notNull().default("en"),
  timezone: text("timezone").notNull().default("Asia/Almaty"),
  guardianConsentAt: instant("guardian_consent_at"),
  marketingOptIn: boolean("marketing_opt_in").notNull().default(false),
  examDate: date("exam_date"),
}, (t) => [
  check("profiles_locale", sql`${t.locale} in ('en', 'ru', 'kk')`),
  check("profiles_exam_date", sql`${t.examDate} in ('2027-02-06', '2027-02-13')`),
]);

export const guardianConsents = pgTable("guardian_consents", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  guardianEmail: text("guardian_email").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  confirmedAt: instant("confirmed_at"),
  createdAt: instant("created_at").notNull().defaultNow(),
}, (t) => [index("guardian_consents_user_idx").on(t.userId)]);
