import { getRouteApi } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { AppShell } from "../../components/shells";
import { Button, Card, CardTitle, Field, PageHeader, Select } from "../../components/ui";
import { storeExamDate } from "../../data/api";
import { EXAM_DATES, formatExamDate, type ExamDate } from "../../data/exam-date";
import { ExamCountdown } from "../progress/ExamCountdown";
import { auth, AUTH_MESSAGES, type AuthResult } from "../auth/client";
import { EmailChange, SecurityAndData } from "./AccountAccess";
import { profileErrors, TIME_ZONES, type Profile } from "./data";

const route = getRouteApi("/settings");

async function save({ fullName, timeZone, examDate }: Profile) {
  const result = await auth.saveProfile({ preferredName: fullName.trim(), timeZone });
  if (result.ok && examDate) await storeExamDate({ data: examDate });
  return result;
}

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
    const result = await save(profile).catch((error: unknown): AuthResult => {
      console.error("could not save the profile", error);
      return { ok: false, code: "network" };
    });
    setStatus(result.ok ? { ok: true, text: "Profile saved." } : { ok: false, text: AUTH_MESSAGES[result.code] });
  }

  return (
    <AppShell>
      <PageHeader title="Profile and settings" />
      <div className="grid max-w-2xl gap-6">
        {profile.examDate && <ExamCountdown date={profile.examDate} changeLink={false} />}
        <Card>
          <CardTitle>Profile</CardTitle>
          <form onSubmit={submit} noValidate className="grid gap-4">
            <Field label="Full name" autoComplete="name" value={profile.fullName} error={errors.fullName} onChange={(e) => edit({ fullName: e.target.value })} />
            <div>
              <label htmlFor="exam-date" className="text-sm font-semibold">Exam date</label>
              <select id="exam-date" className="mt-1 min-h-11 w-full rounded-[6px] border border-control bg-paper px-3 py-2 text-base text-ink"
                value={profile.examDate ?? ""} onChange={(e) => edit({ examDate: e.target.value as ExamDate })}>
                {!profile.examDate && <option value="" disabled>Choose a date</option>}
                {EXAM_DATES.map((d) => <option key={d} value={d}>{formatExamDate(d)}</option>)}
              </select>
            </div>
            <Select label="Time zone" options={TIME_ZONES} value={profile.timeZone} onChange={(e) => edit({ timeZone: e.target.value })} />
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit">Save profile</Button>
              <p role="status" className={`text-sm font-semibold ${status?.ok === false ? "text-bad" : "text-ok"}`}>{status?.text}</p>
            </div>
          </form>
        </Card>
        <EmailChange current={profile.email} />
        <SecurityAndData />
      </div>
    </AppShell>
  );
}
