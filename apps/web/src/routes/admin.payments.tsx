import { createFileRoute } from "@tanstack/react-router";
import { Payments } from "../features/admin/Payments";

export const Route = createFileRoute("/admin/payments")({ component: Payments });
