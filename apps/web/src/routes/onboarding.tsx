import { createFileRoute } from "@tanstack/react-router";
import { Onboarding } from "../features/auth/Onboarding";

export const Route = createFileRoute("/onboarding")({ component: Onboarding });
