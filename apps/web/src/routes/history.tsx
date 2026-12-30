import { createFileRoute } from "@tanstack/react-router";
import { History } from "../features/progress/History";

export const Route = createFileRoute("/history")({ component: History });
