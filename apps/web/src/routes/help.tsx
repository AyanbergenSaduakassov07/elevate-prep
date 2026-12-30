import { createFileRoute } from "@tanstack/react-router";
import { Help } from "../features/public/Help";

export const Route = createFileRoute("/help")({ component: Help });
