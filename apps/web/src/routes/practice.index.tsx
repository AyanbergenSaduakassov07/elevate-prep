import { createFileRoute } from "@tanstack/react-router";
import { PracticeHome } from "../features/practice/PracticeHome";

export const Route = createFileRoute("/practice/")({ component: PracticeHome });
