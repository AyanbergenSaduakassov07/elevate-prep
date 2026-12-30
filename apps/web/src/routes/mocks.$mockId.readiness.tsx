import { createFileRoute } from "@tanstack/react-router";
import { Readiness } from "../features/mocks/Readiness";

export const Route = createFileRoute("/mocks/$mockId/readiness")({ component: Readiness });
