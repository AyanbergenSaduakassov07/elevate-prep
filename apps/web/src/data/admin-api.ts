/** Admin server functions. Each one authenticates and checks the role before the service does it again. */
import { getDb } from "@elevate/database";
import { createServerFn } from "@tanstack/react-start";
import { archiveInput, grantInput, mockInput, orderFilter, questionInput, reviewInput, revokeInput, userFilter } from "../features/admin/rules";
import * as admin from "../server/admin";
import { requireUser } from "../server/session";

async function actor(level: "staff" | "admin") {
  const user = await requireUser(level);
  return { id: user.id, role: user.role ?? "" };
}
const staff = () => actor("staff");
const owner = () => actor("admin");

export const getAdminOverview = createServerFn({ method: "GET" }).handler(async () => admin.getOverview(getDb(), await staff()));

export const getAdminQuestions = createServerFn({ method: "GET" }).handler(async () => admin.getQuestions(getDb(), await staff()));

export const saveAdminQuestion = createServerFn({ method: "POST" })
  .validator(questionInput)
  .handler(async ({ data }) => admin.storeQuestion(getDb(), await staff(), data));

export const reviewAdminQuestion = createServerFn({ method: "POST" })
  .validator(reviewInput)
  .handler(async ({ data }) => admin.reviewStep(getDb(), await staff(), data));

export const getExamBuilder = createServerFn({ method: "GET" }).handler(async () => admin.getExamBuilder(getDb(), await staff()));

export const publishAdminExam = createServerFn({ method: "POST" })
  .validator(mockInput)
  .handler(async ({ data }) => admin.publishExam(getDb(), await staff(), data));

export const archiveAdminExam = createServerFn({ method: "POST" })
  .validator(archiveInput)
  .handler(async ({ data }) => admin.archiveExam(getDb(), await owner(), data));

export const getAdminUsers = createServerFn({ method: "GET" })
  .validator(userFilter)
  .handler(async ({ data }) => admin.getUsers(getDb(), await owner(), data));

export const grantMockAttempts = createServerFn({ method: "POST" })
  .validator(grantInput)
  .handler(async ({ data }) => admin.grant(getDb(), await owner(), data));

export const revokeMockAttempts = createServerFn({ method: "POST" })
  .validator(revokeInput)
  .handler(async ({ data }) => admin.revoke(getDb(), await owner(), data));

export const getAdminPayments = createServerFn({ method: "GET" })
  .validator(orderFilter)
  .handler(async ({ data }) => admin.getOrders(getDb(), await owner(), data));
