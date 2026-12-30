import { createFileRoute } from "@tanstack/react-router";
import { Landing } from "../features/public/Landing";

export const Route = createFileRoute("/")({ head: () => ({ meta: [{ title: "Entrance test preparation · elevate prep" }] }), component: Landing });
