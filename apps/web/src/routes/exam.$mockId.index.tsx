import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "../features/exam/Workspace";

export const Route = createFileRoute("/exam/$mockId/")({ head: () => ({ meta: [{ title: "Mock exam · elevate prep" }] }), component: Workspace });
