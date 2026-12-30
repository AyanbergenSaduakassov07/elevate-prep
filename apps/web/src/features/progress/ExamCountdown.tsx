import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { countdown, formatExamDate, type ExamDate } from "../../data/exam-date";

const UNITS = ["days", "hours", "minutes", "seconds"] as const;

/** Ticks once a second. Screen readers get the date and the days left, never the ticking digits. */
export function ExamCountdown({ date, changeLink = true }: { date: ExamDate; changeLink?: boolean }) {
  // The server's clock is not the reader's: the time appears after mount, so hydration always matches.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const left = now === null ? null : countdown(date, now);
  const spoken = left?.phase === "upcoming" ? (left.days === 0 ? "Less than a day to go." : `${left.days} full ${left.days === 1 ? "day" : "days"} to go.`) : "";

  return (
    <section aria-labelledby="exam-countdown" className="rounded-[12px] border border-line bg-paper px-5 py-5 sm:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="exam-countdown" className="text-base">Your test: {formatExamDate(date)}</h2>
        {changeLink && <Link to="/settings" className="inline-flex min-h-11 items-center text-sm font-semibold text-slate underline">Change date</Link>}
      </div>
      {left?.phase === "today" && <p className="mt-2 text-xl font-bold text-heading">Your test is today. Good luck.</p>}
      {left?.phase === "passed" && <p className="mt-2 text-sm text-muted">This date has passed. Change it if you are sitting a later test.</p>}
      {(left === null || left.phase === "upcoming") && (
        <>
          <div aria-hidden="true" className="mt-3 grid max-w-md grid-cols-4 gap-2 text-center">
            {UNITS.map((unit) => (
              <div key={unit} className="rounded-[8px] bg-selected px-1 py-2">
                <p className="font-display text-2xl font-bold text-slate-deep tabular-nums sm:text-3xl">{left ? String(left[unit]).padStart(2, "0") : "--"}</p>
                <p className="text-xs text-muted">{unit}</p>
              </div>
            ))}
          </div>
          <p className="sr-only">{spoken}</p>
          <p className="mt-2 text-xs text-muted">Counted to the start of the day in Almaty. The start time is not announced yet.</p>
        </>
      )}
    </section>
  );
}
