import { createFileRoute } from "@tanstack/react-router";
import { Mistakes } from "../features/practice/Mistakes";

export const Route = createFileRoute("/mistakes")({ component: Mistakes });
