import { useSearch } from "@tanstack/react-router";
import { Field, LinkButton } from "../../components/ui";
import { AuthForm, AuthPage } from "./AuthForm";
import { AUTH_MESSAGES, auth } from "./client";
import { compact, emailError, text } from "./validation";

export function VerifyEmail() {
  const search: Record<string, unknown> = useSearch({ strict: false });
  const failed = search.error !== undefined;

  // The URL alone proves nothing, so the wording is conditional and login is the real check.
  if (!failed && search.verified !== undefined) {
    return (
      <AuthPage title="Continue to log in" lead="If you opened the link in your email, your address is now confirmed.">
        <LinkButton to="/login">Log in</LinkButton>
      </AuthPage>
    );
  }

  if (!failed && search.changed !== undefined) {
    return (
      <AuthPage title="Link accepted" lead="If you just approved an email change from your old address, now open the link we sent to the new one. If this was that second link, you have been signed out everywhere: log in with your new address.">
        <LinkButton to="/login">Log in</LinkButton>
      </AuthPage>
    );
  }

  return (
    <AuthPage title="Verify your email" lead="Open the link we emailed when you registered. If it did not arrive, request another.">
      {failed && <p role="alert" className="rounded-[6px] bg-bad-bg px-3 py-2 text-sm text-bad">{AUTH_MESSAGES.invalid_token}</p>}
      <AuthForm
        submitLabel="Resend verification email"
        pendingLabel="Sending…"
        validate={(d) => compact({ email: emailError(text(d, "email")) })}
        action={(d) => auth.sendVerification({ email: text(d, "email") })}
        success={<p>If that address needs verification, a new link is on its way.</p>}
      >
        {(errors) => <Field label="Email" name="email" type="email" autoComplete="email" required error={errors.email} />}
      </AuthForm>
      <LinkButton to="/login" variant="ghost">Back to log in</LinkButton>
    </AuthPage>
  );
}
