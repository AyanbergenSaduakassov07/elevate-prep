import { createFileRoute } from "@tanstack/react-router";
import { Checkout } from "../features/account/Checkout";

export const Route = createFileRoute("/checkout")({ component: Checkout });
