import { Field, LinkButton, Select } from "../../components/ui";
import { EXAM_SPEC } from "../../data/exam-spec";
import { AuthForm, AuthPage } from "./AuthForm";
import { auth } from "./client";
import { compact, text } from "./validation";

const TIME_ZONES = ["Asia/Almaty", "Asia/Aqtau", "Asia/Aqtobe", "Asia/Atyrau", "Asia/Oral", "Asia/Qostanay", "Asia/Qyzylorda"];
const FOCUS = ["Both papers", ...EXAM_SPEC.sections.map((s) => s.name)];

export function Onboarding() {
  return (
    <AuthPage title="Set up your profile" lead="Four short questions. You can change the answers later.">
      <AuthForm
        submitLabel="Save profile"
        pendingLabel="Saving…"
        validate={(d) => compact({ preferredName: text(d, "preferredName") ? undefined : "Enter the name we should use." })}
        action={(d) => auth.saveProfile({ preferredName: text(d, "preferredName"), city: text(d, "city"), timeZone: text(d, "timeZone"), focus: text(d, "focus") })}
        success={<>
          <p>Your profile is saved.</p>
          <LinkButton to="/dashboard">Go to dashboard</LinkButton>
        </>}
      >
        {(errors) => <>
          <Field label="What should we call you?" name="preferredName" autoComplete="given-name" required maxLength={60} error={errors.preferredName} />
          <Field label="City (optional)" name="city" autoComplete="address-level2" maxLength={60} />
          <Select label="Time zone" name="timeZone" options={TIME_ZONES} />
          <Select label="Where do you want to start?" name="focus" options={FOCUS} />
        </>}
      </AuthForm>
      <LinkButton to="/dashboard" variant="ghost">Skip for now</LinkButton>
    </AuthPage>
  );
}
