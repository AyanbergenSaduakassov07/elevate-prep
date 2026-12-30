import { Link, useNavigate } from "@tanstack/react-router";
import { Check, Field, LinkButton } from "../../components/ui";
import { AuthForm, AuthPage } from "./AuthForm";
import { auth } from "./client";
import { compact, emailError, secret, text } from "./validation";

export function Login() {
  const navigate = useNavigate();
  return (
    <AuthPage title="Log in">
      <AuthForm
        submitLabel="Log in"
        pendingLabel="Logging in…"
        validate={(d) => compact({ email: emailError(text(d, "email")), password: secret(d, "password") ? undefined : "Enter your password." })}
        action={async (d) => {
          const result = await auth.signIn({ email: text(d, "email"), password: secret(d, "password"), rememberMe: d.has("remember") });
          if (result.ok) await navigate({ to: "/dashboard" });
          return result;
        }}
        success={<>
          <p>You are logged in. Opening your dashboard…</p>
          <LinkButton to="/dashboard">Go to dashboard</LinkButton>
        </>}
      >
        {(errors) => <>
          <Field label="Email" name="email" type="email" autoComplete="email" required error={errors.email} />
          <Field label="Password" name="password" type="password" autoComplete="current-password" required error={errors.password} />
          <Check name="remember">Keep me logged in on this device</Check>
        </>}
      </AuthForm>
      <ul className="text-sm">
        <li><Link to="/reset-password" className="inline-flex min-h-11 items-center font-semibold text-slate underline">Forgot your password?</Link></li>
        <li><Link to="/verify-email" className="inline-flex min-h-11 items-center font-semibold text-slate underline">Resend verification email</Link></li>
        <li><Link to="/register" className="inline-flex min-h-11 items-center font-semibold text-slate underline">Create an account</Link></li>
      </ul>
    </AuthPage>
  );
}
