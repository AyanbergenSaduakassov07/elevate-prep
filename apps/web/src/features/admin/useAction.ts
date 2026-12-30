import { useRouter } from "@tanstack/react-router";
import { useState } from "react";

type Outcome = { ok: true } | { ok: false; error: string };

/** Runs one admin write, reloads the route's data and reports what happened. */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function run(action: () => Promise<Outcome>, done: string): Promise<boolean> {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const result = await action();
      if (!result.ok) {
        setError(result.error);
        return false;
      }
      await router.invalidate();
      setMessage(done);
      return true;
    } catch (cause) {
      console.error(cause);
      setError("That did not work. Reload the page and try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, message, error, run };
}
