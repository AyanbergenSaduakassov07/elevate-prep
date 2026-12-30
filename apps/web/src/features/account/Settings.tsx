import { getRouteApi } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { AppShell } from "../../components/shells";
import { Button, Card, CardTitle, Field, LinkButton, PageHeader, Select, Unavailable } from "../../components/ui";
import { auth, AUTH_MESSAGES, type AuthResult } from "../auth/client";
import { profileErrors, TIME_ZONES, type Profile } from "./data";

const route = getRouteApi("/settings");

export function Settings() {
  const [profile, setProfile] = useState<Profile>(route.useLoaderData());
  const [errors, setErrors] = useState<ReturnType<typeof profileErrors>>({ fullName: undefined });
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const edit = (patch: Partial<Profile>) => { setProfile((p) => ({ ...p, ...patch })); setStatus(null); };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next = profileErrors(profile);
    setErrors(next);
    if (next.fullName) return;
    const result = await auth.saveProfile({ preferredName: profile.fullName.trim(), city: profile.city, timeZone: profile.timeZone, focus: "" })
      .catch((error: unknown): AuthResult => {
        console.error("could not save the profile", error);
        return { ok: false, code: "network" };
      });
    setStatus(result.ok ? { ok: true, text: "Name and time zone saved." } : { ok: false, text: AUTH_MESSAGES[result.code] });
  }

  return (
    <AppShell>
      <PageHeader title="Profile and settings" />
      <div className="grid max-w-2xl gap-6">
        <p className="text-sm text-muted">Your name and time zone are saved. City is not stored yet.</p>
        <Card>
          <CardTitle>Profile</CardTitle>
          <form onSubmit={submit} noValidate className="grid gap-4">
            <Field label="Full name" autoComplete="name" value={profile.fullName} error={errors.fullName} onChange={(e) => edit({ fullName: e.target.value })} />
            <Field label="Email" type="email" value={profile.email} readOnly hint="Email changes are not available yet." />
            <Field label="City" autoComplete="address-level2" value={profile.city} onChange={(e) => edit({ city: e.target.value })} />
            <Select label="Time zone" options={TIME_ZONES} value={profile.timeZone} onChange={(e) => edit({ timeZone: e.target.value })} />
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit">Save profile</Button>
              <p role="status" className={`text-sm font-semibold ${status?.ok === false ? "text-bad" : "text-ok"}`}>{status?.text}</p>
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
