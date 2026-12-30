import { createFileRoute } from "@tanstack/react-router";
import { ResetPassword } from "../features/auth/ResetPassword";

export const Route = createFileRoute("/reset-password")({ head: () => ({ meta: [{ title: "Reset password · elevate prep" }] }), component: ResetPassword });
