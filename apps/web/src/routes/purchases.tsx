import { createFileRoute } from "@tanstack/react-router";
import { Purchases } from "../features/account/Purchases";

export const Route = createFileRoute("/purchases")({ component: Purchases });
