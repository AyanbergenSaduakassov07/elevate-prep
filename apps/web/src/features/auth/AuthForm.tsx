import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { PublicShell } from "../../components/shells";
import { Button } from "../../components/ui";
import { AUTH_MESSAGES, AUTH_READY, type AuthResult } from "./client";
import type { Errors } from "./validation";

export function AuthPage({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <PublicShell>
      <div className="rise mx-auto w-full max-w-md px-4 py-10 sm:py-16">
        <h1 className="text-2xl sm:text-3xl">{title}</h1>
        {lead && <p className="mt-2 text-muted">{lead}</p>}
        <div className="mt-6 space-y-4">{children}</div>
      </div>
    </PublicShell>
  );
}

/** A form that validates, shows progress, reports failures and replaces itself on success. */
export function AuthForm({ submitLabel, pendingLabel, validate, action, success, children }: {
  submitLabel: string;
  pendingLabel: string;
  validate: (data: FormData) => Errors;
  action: (data: FormData) => Promise<AuthResult>;
  success: ReactNode;
  children: (errors: Errors) => ReactNode;
}) {
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "pending" | "done">("idle");
  const busy = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const found = validate(data);
    flushSync(() => {
      setErrors(found);
      setFailure(null);
    });
    if (Object.keys(found).length > 0) {
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    busy.current = true;
    setStatus("pending");
    let result: AuthResult;
    try {
      result = await action(data);
    } catch (error) {
      console.error("auth request failed", error);
      result = { ok: false, code: "network" };
    }
    busy.current = false;
    setStatus(result.ok ? "done" : "idle");
    if (!result.ok) setFailure(AUTH_MESSAGES[result.code]);
  }

  if (status === "done") {
    return <div role="status" className="space-y-4 rounded-[8px] border border-line bg-paper p-5">{success}</div>;
  }

  // method="post" keeps passwords out of the URL if the form is submitted before hydration.
  return (
    <form method="post" noValidate onSubmit={submit} className="space-y-4">
      {!AUTH_READY && <p className="rounded-[6px] bg-warn-bg px-3 py-2 text-sm text-warn">Accounts are not open yet. You can preview this form; nothing is sent or saved.</p>}
      {children(errors)}
      {failure && <p role="alert" className="rounded-[6px] bg-bad-bg px-3 py-2 text-sm font-semibold text-bad">{failure}</p>}
      <Button type="submit" className="w-full" disabled={status === "pending"}>{status === "pending" ? pendingLabel : submitLabel}</Button>
    </form>
  );
}
