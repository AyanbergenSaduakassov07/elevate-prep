import { getRouteApi } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { AppShell } from "../../components/shells";
import { Button, Card, CardTitle, Field, LinkButton, PageHeader, Select, Unavailable } from "../../components/ui";
import { profileErrors, TIME_ZONES, type Profile } from "./data";

const route = getRouteApi("/settings");

export function Settings() {
  const [profile, setProfile] = useState<Profile>(route.useLoaderData());
  const [errors, setErrors] = useState<ReturnType<typeof profileErrors>>({ fullName: undefined, city: undefined });
  const [saved, setSaved] = useState(false);
  const edit = (patch: Partial<Profile>) => { setProfile((p) => ({ ...p, ...patch })); setSaved(false); };

  function submit(e: FormEvent) {
    e.preventDefault();
    const next = profileErrors(profile);
    setErrors(next);
    setSaved(!next.fullName && !next.city);
  }

  return (
    <AppShell>
      <PageHeader title="Profile and settings" />
      <div className="grid max-w-2xl gap-6">
        <p className="text-sm text-muted">Profile changes on this screen are not saved yet and last only while this page is open.</p>
        <Card>
          <CardTitle>Profile</CardTitle>
          <form onSubmit={submit} noValidate className="grid gap-4">
            <Field label="Full name" autoComplete="name" value={profile.fullName} error={errors.fullName} onChange={(e) => edit({ fullName: e.target.value })} />
            <Field label="Email" type="email" value={profile.email} readOnly hint="Email changes are not available yet." />
            <Field label="City" autoComplete="address-level2" value={profile.city} error={errors.city} onChange={(e) => edit({ city: e.target.value })} />
            <Select label="Time zone" hint="Study days and streaks are counted in this time zone." options={TIME_ZONES} value={profile.timeZone} onChange={(e) => edit({ timeZone: e.target.value })} />
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit">Save profile</Button>
              <p role="status" className="text-sm font-semibold text-ok">{saved && "Saved for this visit."}</p>
            </div>
          </form>
        </Card>
        <Card>
          <CardTitle>Security and data</CardTitle>
          <p className="mb-4 text-sm text-muted">Animations follow your device's reduced motion setting.</p>
          <div className="flex flex-wrap items-start gap-4">
            <LinkButton to="/reset-password" variant="secondary">Reset password</LinkButton>
            <Unavailable reason="Account deletion needs the server." variant="danger">Delete account</Unavailable>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
