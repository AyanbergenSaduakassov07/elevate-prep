import { createFileRoute } from "@tanstack/react-router";
import { PracticeSession } from "../features/practice/PracticeSession";

export const Route = createFileRoute("/practice/$topicId")({ component: PracticeSession });
