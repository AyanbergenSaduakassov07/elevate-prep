import { createFileRoute } from "@tanstack/react-router";
import { Onboarding } from "../features/auth/Onboarding";

export const Route = createFileRoute("/onboarding")({ head: () => ({ meta: [{ title: "Set up profile · elevate prep" }] }), component: Onboarding });
