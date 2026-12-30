import { createFileRoute } from "@tanstack/react-router";
import { MockDetail } from "../features/mocks/MockDetail";

export const Route = createFileRoute("/mocks/$mockId/")({ component: MockDetail });
