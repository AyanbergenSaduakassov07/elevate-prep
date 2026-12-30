/** Changing the sign-in email and deleting the account. */
import { useState, type FormEvent } from "react";
import { Button, Card, CardTitle, Dialog, Field, LinkButton } from "../../components/ui";
import { removeAccount } from "../../data/api";
import { auth, AUTH_MESSAGES } from "../auth/client";
import { emailError } from "../auth/validation";

const DELETE_PROBLEMS = {
  wrong_password: "That password is not right.",
  rate_limited: "Too many attempts. Wait 15 minutes and try again.",
  staff: "Staff accounts cannot be deleted here. Ask an administrator.",
  network: "The account was not deleted. Check your connection and try again.",
} as const;

export function EmailChange({ current }: { current: string }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const newEmail = value.trim().toLowerCase();
    const found = emailError(newEmail) ?? (newEmail === current.toLowerCase() ? "That is already your email." : undefined);
    setError(found);
    setStatus(null);
    if (found) return;
    setPending(true);
    const result = await auth.changeEmail({ newEmail }).catch((problem: unknown) => {
      console.error("could not change the email", problem);
      return { ok: false, code: "network" } as const;
    });
    setPending(false);
    // The same words whether or not the address is taken, so this cannot be used to look accounts up.
    setStatus(result.ok
      ? { ok: true, text: `Check ${current}: approve the change there, then open the link sent to the new address.` }
      : { ok: false, text: AUTH_MESSAGES[result.code] });
  }

  return (
    <Card>
      <CardTitle>Email</CardTitle>
      <p className="mb-4 text-sm text-muted">You log in with <strong className="break-all">{current}</strong>. It changes only after you confirm from both addresses.</p>
      <form onSubmit={submit} noValidate className="grid gap-4">
        <Field label="New email" type="email" autoComplete="email" value={value} error={error} onChange={(e) => setValue(e.target.value)} />
        <div><Button type="submit" variant="secondary" disabled={pending}>{pending ? "Sending…" : "Change email"}</Button></div>
        <p role="status" className={`text-sm font-semibold ${status?.ok === false ? "text-bad" : "text-ok"}`}>{status?.text}</p>
      </form>
    </Card>
  );
}

export function SecurityAndData() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<string>();
  const [pending, setPending] = useState(false);
  const close = () => { setOpen(false); setPassword(""); setProblem(undefined); };

  async function confirm(event: FormEvent) {
    event.preventDefault();
    if (!password) return setProblem("Enter your password.");
    setPending(true);
    setProblem(undefined);
    const result = await removeAccount({ data: { password } }).catch((error: unknown) => {
      console.error("could not delete the account", error);
      return "network" as const;
    });
    if (result === "deleted") return window.location.assign("/");
    setPending(false);
    setProblem(DELETE_PROBLEMS[result]);
  }

  return (
    <Card>
      <CardTitle>Security and data</CardTitle>
      <p className="mb-4 text-sm text-muted">Animations follow your device's reduced motion setting.</p>
      <div className="flex flex-wrap items-start gap-4">
        <LinkButton to="/reset-password" variant="secondary">Reset password</LinkButton>
        <Button variant="danger" onClick={() => setOpen(true)}>Delete account</Button>
      </div>
      <Dialog open={open} onClose={close} title="Delete your account?">
        <form onSubmit={confirm} noValidate className="grid gap-4">
          <p className="text-sm">This cannot be undone. Your name, email, password, exam date and written answers are removed, and any paid attempts you have left are lost. Scores and payment records are kept without your name.</p>
          <Field label="Your password" type="password" autoComplete="current-password" value={password} error={problem} onChange={(e) => setPassword(e.target.value)} />
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={close}>Keep my account</Button>
            <Button type="submit" variant="danger" disabled={pending}>{pending ? "Deleting…" : "Delete account for good"}</Button>
          </div>
        </form>
      </Dialog>
    </Card>
  );
}
