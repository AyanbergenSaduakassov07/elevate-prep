import { Link, useSearch } from "@tanstack/react-router";
import { Field, LinkButton } from "../../components/ui";
import { AuthForm, AuthPage } from "./AuthForm";
import { AUTH_MESSAGES, auth } from "./client";
import { PASSWORD_MAX, PASSWORD_MIN, compact, emailError, newPasswordError, secret, text } from "./validation";

const backToLogin = <p className="text-sm"><Link to="/login" className="inline-flex min-h-11 items-center font-semibold text-slate underline">Back to log in</Link></p>;

/** One route, two steps: without a token it requests a link, with a token it sets the password. */
export function ResetPassword() {
  const search: Record<string, unknown> = useSearch({ strict: false });
  const token = typeof search.token === "string" ? search.token : "";

  if (token) {
    return (
      <AuthPage title="Set a new password">
        <AuthForm
          key="set"
          submitLabel="Change password"
          pendingLabel="Changing password…"
          validate={(d) => compact({
            password: newPasswordError(secret(d, "password")),
            confirm: secret(d, "confirm") === secret(d, "password") ? undefined : "The passwords do not match.",
          })}
          action={(d) => auth.resetPassword({ token, newPassword: secret(d, "password") })}
          success={<>
            <p>Your password is changed.</p>
            <LinkButton to="/login">Log in</LinkButton>
          </>}
        >
          {(errors) => <>
            <Field label="New password" name="password" type="password" autoComplete="new-password" required maxLength={PASSWORD_MAX} hint={`At least ${PASSWORD_MIN} characters.`} error={errors.password} />
            <Field label="Repeat new password" name="confirm" type="password" autoComplete="new-password" required maxLength={PASSWORD_MAX} error={errors.confirm} />
          </>}
        </AuthForm>
        {backToLogin}
      </AuthPage>
    );
  }

  return (
    <AuthPage title="Reset your password" lead="Enter your account email and we will send a reset link.">
      {search.error !== undefined && <p role="alert" className="rounded-[6px] bg-bad-bg px-3 py-2 text-sm text-bad">{AUTH_MESSAGES.invalid_token}</p>}
      <AuthForm
        key="request"
        submitLabel="Send reset link"
        pendingLabel="Sending…"
        validate={(d) => compact({ email: emailError(text(d, "email")) })}
        action={(d) => auth.requestPasswordReset({ email: text(d, "email") })}
        success={<p>If an account exists for that address, a reset link is on its way. Check your spam folder too.</p>}
      >
        {(errors) => <Field label="Email" name="email" type="email" autoComplete="email" required error={errors.email} />}
      </AuthForm>
      {backToLogin}
    </AuthPage>
  );
}
