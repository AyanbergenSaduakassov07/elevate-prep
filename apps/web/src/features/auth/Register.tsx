import { Link } from "@tanstack/react-router";
import { Field, LinkButton } from "../../components/ui";
import { AuthForm, AuthPage } from "./AuthForm";
import { auth } from "./client";
import { PASSWORD_MAX, PASSWORD_MIN, compact, emailError, newPasswordError, secret, text } from "./validation";

export function Register() {
  return (
    <AuthPage title="Create your account" lead="You need an email address you can open.">
      <AuthForm
        submitLabel="Create account"
        pendingLabel="Creating account…"
        validate={(d) => compact({
          name: text(d, "name") ? undefined : "Enter your name.",
          email: emailError(text(d, "email")),
          password: newPasswordError(secret(d, "password")),
          confirm: secret(d, "confirm") === secret(d, "password") ? undefined : "The passwords do not match.",
        })}
        action={(d) => auth.signUp({ name: text(d, "name"), email: text(d, "email"), password: secret(d, "password") })}
        success={<>
          <p>Check your inbox for a verification link.</p>
          <LinkButton to="/verify-email">Did not get it?</LinkButton>
        </>}
      >
        {(errors) => <>
          <Field label="Name" name="name" autoComplete="name" required maxLength={100} error={errors.name} />
          <Field label="Email" name="email" type="email" autoComplete="email" required error={errors.email} />
          <Field label="Password" name="password" type="password" autoComplete="new-password" required maxLength={PASSWORD_MAX} hint={`At least ${PASSWORD_MIN} characters.`} error={errors.password} />
          <Field label="Repeat password" name="confirm" type="password" autoComplete="new-password" required maxLength={PASSWORD_MAX} error={errors.confirm} />
        </>}
      </AuthForm>
      <p className="text-sm">Already registered? <Link to="/login" className="font-semibold text-slate underline">Log in</Link></p>
    </AuthPage>
  );
}
