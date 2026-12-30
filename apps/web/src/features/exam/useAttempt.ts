import { useCallback, useEffect, useState } from "react";
import { newAttempt, parseAttempt, reduce, storageKey, type Action, type Attempt, type Plan } from "./attempt";

/** Loads, ticks and saves the attempt. `saved` is false when the browser refuses storage. */
export function useAttempt(mockId: string, plan: Plan) {
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [status, setStatus] = useState<"loading" | "resume" | "active">("loading");
  const [now, setNow] = useState(() => Date.now());
  const [saved, setSaved] = useState(true);
  const [otherTab, setOtherTab] = useState(false);
  const key = storageKey(mockId);

  useEffect(() => {
    let found: Attempt | null = null;
    try {
      found = parseAttempt(localStorage.getItem(key));
    } catch (error) {
      if (!(error instanceof DOMException)) throw error;
      setSaved(false);
    }
    const usable = found && found.phase !== "submitted" ? found : null;
    setAttempt(usable ?? newAttempt(plan, Date.now()));
    setStatus(usable ? "resume" : "active");
    const onStorage = (e: StorageEvent) => e.key === key && setOtherTab(true);
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key, plan]);

  useEffect(() => {
    if (!attempt || otherTab || status !== "active") return;
    try {
      localStorage.setItem(key, JSON.stringify(attempt));
      setSaved(true);
    } catch (error) {
      if (!(error instanceof DOMException)) throw error;
      setSaved(false);
    }
  }, [attempt, key, otherTab, status]);

  const dispatch = useCallback((action: Action) => setAttempt((a) => a && reduce(a, action, plan)), [plan]);

  useEffect(() => {
    if (status !== "active" || otherTab) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      dispatch({ type: "tick", now: t });
    }, 500);
    return () => clearInterval(id);
  }, [status, otherTab, dispatch]);

  return { attempt, status, now, saved, otherTab, dispatch, resume: () => setStatus("active") };
}
