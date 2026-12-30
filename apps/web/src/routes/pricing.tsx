import { createFileRoute } from "@tanstack/react-router";
import { getPlans } from "../data/api";
import { Pricing } from "../features/public/Pricing";

export const Route = createFileRoute("/pricing")({
  head: () => ({ meta: [{ title: "Plans · elevate prep" }] }),
  loader: () => getPlans(),
  component: () => <Pricing data={Route.useLoaderData()} />,
});
