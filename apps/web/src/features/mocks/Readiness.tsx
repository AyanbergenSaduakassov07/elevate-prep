import { useEffect, useState } from "react";
import { AppShell } from "../../components/shells";
import { Badge, Button, Check, LinkButton, PageHeader } from "../../components/ui";
import type { Mock } from "../../data/student-api";
import { deviceChecks, type CheckState, type DeviceCheck } from "./checks";
import { BackLink, Locked } from "./parts";

const LABEL: Record<CheckState, string> = { ok: "Passed", warn: "Advice", bad: "Problem" };

function runChecks() {
  let storage = true;
  try {
    localStorage.setItem("elevate.probe", "1");
    localStorage.removeItem("elevate.probe");
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
    storage = false;
  }
  const dialog = typeof HTMLDialogElement === "function";
  return { checks: deviceChecks({ storage, dialog, online: navigator.onLine, width: window.innerWidth }) };
}

export function Readiness({ mock }: { mock: Mock }) {
  // null until the browser has run the checks (they cannot run on the server).
  const [result, setResult] = useState<{ checks: readonly DeviceCheck[] } | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => setResult(runChecks()), [mock.id]);

  if (mock.access === "locked") return <Locked mock={mock} />;
  const blocked = result?.checks.some((c) => c.state === "bad") ?? true;
  // A running attempt is never held back: its clock does not stop for a failed check.
  const canStart = mock.openAttempt || (!blocked && ready);
  const action = mock.openAttempt ? "Resume attempt" : "Start mock";

  return (
    <AppShell>
      <BackLink mockId={mock.id}>{mock.title}</BackLink>
      <PageHeader title="device check" lead="A quick look at this browser before the clock starts." />
      <div className="max-w-2xl">
        <div aria-live="polite">
          {!result ? <p className="border-t border-line py-4 text-muted">Checking this device…</p> : (
            <ul>
              {result.checks.map((check) => (
                <li key={check.name} className="flex flex-wrap items-start justify-between gap-2 border-t border-line py-4">
                  <div className="max-w-md">
                    <p className="font-semibold">{check.name}</p>
                    <p className="text-sm text-muted">{check.detail}</p>
                  </div>
                  <Badge tone={check.state}>{LABEL[check.state]}</Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="border-t border-line pt-4">
          <Button variant="secondary" onClick={() => setResult(runChecks())}>Check again</Button>
          {mock.openAttempt ? (
            <p className="my-4 text-sm font-semibold">You have an unfinished attempt. Its clock has kept running.</p>
          ) : (
            <div className="my-4"><Check checked={ready} onChange={(e) => setReady(e.target.checked)}>I am ready. I understand the clock starts when the mock opens.</Check></div>
          )}
          {mock.access === "included" && !mock.openAttempt && <p className="mb-3 text-sm">Starting this mock uses one paid attempt.</p>}
          {canStart ? (
            <LinkButton to="/exam/$mockId" params={{ mockId: mock.id }}>{action}</LinkButton>
          ) : (
            <>
              <Button disabled aria-describedby="start-blocked">{action}</Button>
              <p id="start-blocked" className="mt-1 text-xs text-muted">{blocked ? "The checks must finish without a problem." : "Tick the box to start."}</p>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
