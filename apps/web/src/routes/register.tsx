import { createFileRoute } from "@tanstack/react-router";
import { Register } from "../features/auth/Register";

export const Route = createFileRoute("/register")({ head: () => ({ meta: [{ title: "Create account · elevate prep" }] }), component: Register });
