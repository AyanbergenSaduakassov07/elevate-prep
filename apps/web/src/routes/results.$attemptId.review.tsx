import { createFileRoute } from "@tanstack/react-router";
import { QuestionReview } from "../features/results/QuestionReview";

export const Route = createFileRoute("/results/$attemptId/review")({ component: QuestionReview });
