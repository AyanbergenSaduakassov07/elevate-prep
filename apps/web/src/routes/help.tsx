import { createFileRoute } from "@tanstack/react-router";
import { Help } from "../features/public/Help";

export const Route = createFileRoute("/help")({ head: () => ({ meta: [{ title: "Help · elevate prep" }] }), component: Help });
