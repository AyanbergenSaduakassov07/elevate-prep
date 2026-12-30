import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "../features/account/Settings";

export const Route = createFileRoute("/settings")({ component: Settings });
