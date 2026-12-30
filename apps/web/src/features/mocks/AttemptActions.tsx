import { useNavigate, useRouter } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Button, Card, CardTitle, Dialog, LinkButton, type Variant } from "../../components/ui";
import { restartExam } from "../../data/api";
import type { Mock } from "../../data/student-api";

/** The one set of attempt buttons: Start, Resume and Restart, Retake, or Unlock. */
export function AttemptActions({ mock, variant = "primary", unlockLabel = "Unlock this mock" }: {
  mock: Mock; variant?: Variant; unlockLabel?: string;
}) {
  const params = { mockId: mock.id };
  // Lives here because Restart disappears once the reload shows the attempt is over.
  const [stale, setStale] = useState(false);
  if (mock.access === "locked") return <LinkButton to="/checkout" variant={variant}>{unlockLabel}</LinkButton>;
  const link = (to: "/exam/$mockId" | "/mocks/$mockId/instructions" | "/mocks/$mockId/readiness", label: string) => (
    <LinkButton to={to} params={params} variant={variant} aria-label={`${label}: ${mock.title}`}>{label}</LinkButton>
  );
  return (
    <div className="flex flex-wrap gap-2">
      {mock.openAttempt ? link("/exam/$mockId", "Resume")
        : mock.status === "completed" ? link("/mocks/$mockId/readiness", "Retake")
        : link("/mocks/$mockId/instructions", "Start")}
      {mock.restartableId && <Restart mock={mock} attemptId={mock.restartableId} onStale={setStale} />}
      {stale && <p role="status" className="basis-full text-sm font-semibold">That attempt was no longer running, so nothing was discarded. This page is up to date now.</p>}
    </div>
  );
}

function Restart({ mock, attemptId, onStale }: { mock: Mock; attemptId: string; onStale: (stale: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [spend, setSpend] = useState(false);
  const router = useRouter();
  // State updates too late to stop a double click; the ref does not.
  const busy = useRef(false);
  const navigate = useNavigate();

  const restart = async () => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      const { kind } = await restartExam({ data: { attemptId, confirmSpend: spend } });
      if (kind === "ok") return void await navigate({ to: "/exam/$mockId", params: { mockId: mock.id } });
      if (kind === "not_open") {
        setOpen(false);
        onStale(true);
        await router.invalidate();
      } else if (kind === "confirm") setSpend(true);
      else setError(kind === "locked" ? "Your access no longer covers this mock. Nothing was discarded." : "This mock is not available. Nothing was discarded.");
    } catch (cause) {
      console.error("could not restart the mock", cause);
      setError("We could not reach the server. Check your connection and try again.");
    }
    busy.current = false;
    setPending(false);
  };

  return (
    <>
      <Button
        variant="secondary" aria-haspopup="dialog" aria-label={`Restart: ${mock.title}`}
        onClick={() => { setError(""); setSpend(false); onStale(false); setOpen(true); }}
      >
        Restart
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Restart this mock?"
        busy={pending}
        footer={<>
          <Button variant="secondary" onClick={() => setOpen(false)} disabled={pending}>Keep my attempt</Button>
          <Button variant="danger" onClick={() => void restart()} disabled={pending} aria-busy={pending}>
            {pending && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
            {pending ? "Restarting…" : spend ? "Use one paid attempt and restart" : "Discard and restart"}
          </Button>
        </>}
      >
        <p className="text-sm">Your unfinished attempt at {mock.title} will be discarded: its answers, marked questions and time used. It will not be scored, and it stays in your history as discarded.</p>
        <p className="mt-2 text-sm">A new attempt starts at once with a full clock.{mock.access === "included" && !spend && " Restarting does not use another paid attempt."}</p>
        {spend && <p role="alert" className="mt-3 text-sm font-semibold text-warn">The access this attempt started with has ended. Restarting uses one of your paid attempts.</p>}
        {error && <p role="alert" className="mt-3 text-sm font-semibold text-bad">{error}</p>}
      </Dialog>
    </>
  );
}

/** Each mock with its buttons, for screens that are about past attempts. */
export function MockActionList({ mocks }: { mocks: readonly Mock[] }) {
  if (mocks.length === 0) return null;
  return (
    <Card>
      <CardTitle>Sit a mock</CardTitle>
      <ul className="space-y-4">
        {mocks.map((mock) => (
          <li key={mock.id} className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-semibold">{mock.title}</span>
            <AttemptActions mock={mock} unlockLabel={`Unlock ${mock.title}`} />
          </li>
        ))}
      </ul>
    </Card>
  );
}
