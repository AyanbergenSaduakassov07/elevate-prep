import { createFileRoute } from "@tanstack/react-router";
import { Analytics } from "../features/results/Analytics";

export const Route = createFileRoute("/analytics")({ component: Analytics });
