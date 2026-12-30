import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { getCheckout, getPayment } from "../data/api";
import { Checkout } from "../features/account/Checkout";
import { loadStates } from "../features/mocks/states";

export const Route = createFileRoute("/checkout")({
  head: () => ({ meta: [{ title: "Checkout · elevate prep" }] }),
  // ?order= is the waiting screen of one payment: it survives a reload and is what the QR code opens.
  validateSearch: z.object({ order: z.uuid().optional().catch(undefined) }),
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => ({
    ...await getCheckout(),
    order: deps.order,
    payment: deps.order ? await getPayment({ data: deps.order }) : null,
  }),
  component: () => <Checkout data={Route.useLoaderData()} />,
  ...loadStates,
});
