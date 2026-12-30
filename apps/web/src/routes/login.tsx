import { createFileRoute } from "@tanstack/react-router";
import { Login } from "../features/auth/Login";

export const Route = createFileRoute("/login")({ head: () => ({ meta: [{ title: "Log in · elevate prep" }] }), component: Login });
