import { createFileRoute } from "@tanstack/react-router";
import { Instructions } from "../features/mocks/Instructions";

export const Route = createFileRoute("/mocks/$mockId/instructions")({ component: Instructions });
