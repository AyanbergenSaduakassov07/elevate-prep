import { createFileRoute } from "@tanstack/react-router";
import { ContentReview } from "../features/admin/ContentReview";

export const Route = createFileRoute("/admin/review")({ component: ContentReview });
