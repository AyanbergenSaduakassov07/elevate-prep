import { createFileRoute } from "@tanstack/react-router";
import { getPurchases } from "../data/api";
import { Purchases } from "../features/account/Purchases";
import { loadStates } from "../features/mocks/states";

export const Route = createFileRoute("/purchases")({
  head: () => ({ meta: [{ title: "Purchases · elevate prep" }] }),
  loader: () => getPurchases(),
  component: () => <Purchases data={Route.useLoaderData()} />,
  ...loadStates,
});
