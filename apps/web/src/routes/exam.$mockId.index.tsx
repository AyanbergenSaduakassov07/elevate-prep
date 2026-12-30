import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "../features/exam/Workspace";

export const Route = createFileRoute("/exam/$mockId/")({ component: Workspace });
