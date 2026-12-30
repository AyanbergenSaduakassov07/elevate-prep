import { createFileRoute } from "@tanstack/react-router";
import { MockCatalog } from "../features/mocks/MockCatalog";

export const Route = createFileRoute("/mocks/")({ component: MockCatalog });
