import { createFileRoute } from "@tanstack/react-router";
import { Achievements } from "../features/progress/Achievements";

export const Route = createFileRoute("/achievements")({ component: Achievements });
