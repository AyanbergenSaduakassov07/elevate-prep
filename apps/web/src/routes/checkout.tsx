import { createFileRoute } from "@tanstack/react-router";
import { getCheckout } from "../data/api";
import { Checkout } from "../features/account/Checkout";
import { loadStates } from "../features/mocks/states";

export const Route = createFileRoute("/checkout")({
  head: () => ({ meta: [{ title: "Checkout · elevate prep" }] }),
  loader: () => getCheckout(),
  component: () => <Checkout data={Route.useLoaderData()} />,
  ...loadStates,
});
