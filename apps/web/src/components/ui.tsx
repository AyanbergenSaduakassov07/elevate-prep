import { Link, type LinkProps } from "@tanstack/react-router";
import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

export type Variant = "primary" | "secondary" | "ghost" | "accent" | "danger";

const BASE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-[6px] border px-4 text-sm font-semibold transition-[background-color,border-color,transform] duration-150 active:translate-y-px disabled:opacity-45 disabled:active:translate-y-0";
const VARIANTS: Record<Variant, string> = {
  primary: "border-slate bg-slate text-cream enabled:hover:bg-slate-deep [a&]:hover:bg-slate-deep",
  secondary: "border-control bg-paper text-slate hover:bg-hover",
  ghost: "border-transparent text-slate hover:bg-hover",
  accent: "border-slate bg-lime text-ink hover:bg-lime-soft",
  danger: "border-bad bg-paper text-bad hover:bg-bad-bg",
};

export const buttonClass = (variant: Variant = "primary", extra = "") => `${BASE} ${VARIANTS[variant]} ${extra}`;

export function Button({ variant = "primary", className = "", type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}

export function LinkButton({ variant = "primary", className = "", ...props }: LinkProps & { variant?: Variant; className?: string; children: ReactNode }) {
  return <Link {...props} className={buttonClass(variant, className)} />;
}

/** An action that does not exist yet: visibly disabled, with the reason. */
export function Unavailable({ children, reason = "Not available yet", variant = "secondary" }: { children: ReactNode; reason?: string; variant?: Variant }) {
  const id = useId();
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button variant={variant} disabled aria-describedby={id}>{children}</Button>
      <span id={id} className="text-xs text-muted">{reason}</span>
    </span>
  );
}

export function Card({ children, className = "", as: Tag = "section" }: { children: ReactNode; className?: string; as?: "section" | "article" | "div" }) {
  return <Tag className={`rounded-[8px] border border-line bg-paper p-5 sm:p-6 ${className}`}>{children}</Tag>;
}

export function CardTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-base">{children}</h2>
      {action}
    </div>
  );
}

export type Tone = "neutral" | "info" | "ok" | "warn" | "bad" | "lime";
const TONES: Record<Tone, string> = {
  neutral: "bg-sunken text-muted",
  info: "bg-selected text-slate-deep",
  ok: "bg-ok-bg text-ok",
  warn: "bg-warn-bg text-warn",
  bad: "bg-bad-bg text-bad",
  lime: "bg-lime text-ink",
};

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${TONES[tone]}`}>{children}</span>;
}

/** Marks a surface that shows invented demonstration data. */
export function SampleNote({ children = "Sample data for demonstration. Nothing here is a real student record." }: { children?: ReactNode }) {
  return <p className="border-l-4 border-cornflower bg-hover px-3 py-2 text-xs text-muted">{children}</p>;
}

export function PageHeader({ title, lead, actions }: { title: string; lead?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="text-2xl sm:text-3xl">{title}</h1>
        {lead && <p className="mt-2 text-muted">{lead}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-start gap-2">{actions}</div>}
    </header>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-heading tabular-nums">{value}</p>
      {hint && <p className="text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function Progress({ value, label, showValue = true }: { value: number; label: string; showValue?: boolean }) {
  const pct = Math.round(Math.min(100, Math.max(0, value)));
  return (
    <div>
      <div className="mb-1 flex justify-between gap-3 text-sm">
        <span>{label}</span>
        {showValue && <span className="font-semibold tabular-nums">{pct}%</span>}
      </div>
      <div role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-selected">
        <div className="h-full origin-left bg-slate transition-transform duration-300" style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-[8px] border border-dashed border-control px-6 py-10 text-center">
      <h2 className="text-base">{title}</h2>
      {children && <p className="mx-auto mt-2 max-w-md text-sm text-muted">{children}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

/** Scrollable table. The first cell of each row is its header. */
export function Table({ caption, head, rows }: { caption: string; head: readonly string[]; rows: readonly { key: string; cells: readonly ReactNode[] }[] }) {
  return (
    <div className="overflow-x-auto rounded-[8px] border border-line bg-paper" tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full min-w-[36rem] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-sunken text-xs tracking-wide text-muted uppercase">
          <tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-t border-line">
              {row.cells.map((cell, i) =>
                i === 0 ? <th key={head[i]} scope="row" className="px-4 py-3 font-medium">{cell}</th> : <td key={head[i]} className="px-4 py-3">{cell}</td>,
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const CONTROL = "mt-1 w-full min-h-11 rounded-[6px] border border-control bg-paper px-3 py-2 text-base text-ink aria-[invalid=true]:border-bad";

type FieldMeta = { label: string; hint?: string; error?: string };

function FieldFrame({ id, label, hint, error, children }: FieldMeta & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      {children}
      {hint && <p id={`${id}-hint`} className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-xs font-semibold text-bad">{error}</p>}
    </div>
  );
}

const describe = (id: string, { hint, error }: FieldMeta) => ({
  "aria-describedby": [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
  "aria-invalid": error ? true : undefined,
});

export function Field({ label, hint, error, ...props }: FieldMeta & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      <input id={id} className={CONTROL} {...describe(id, { label, hint, error })} {...props} />
    </FieldFrame>
  );
}

export function TextArea({ label, hint, error, ...props }: FieldMeta & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      <textarea id={id} className={CONTROL} rows={4} {...describe(id, { label, hint, error })} {...props} />
    </FieldFrame>
  );
}

export function Select({ label, hint, error, options, ...props }: FieldMeta & SelectHTMLAttributes<HTMLSelectElement> & { options: readonly string[] }) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      <select id={id} className={CONTROL} {...describe(id, { label, hint, error })} {...props}>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </FieldFrame>
  );
}

export function Check({ children, ...props }: InputHTMLAttributes<HTMLInputElement> & { children: ReactNode }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-sm">
      <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-slate" {...props} />
      <span>{children}</span>
    </label>
  );
}

/** Native modal dialog: focus trapping and Escape come from the browser. `busy` holds it open. */
export function Dialog({ open, onClose, title, children, footer, busy }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; busy?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    else if (!open && el.open) el.close();
  }, [open]);
  // Chrome lets a second Escape past onCancel, so the key is stopped too: on the document, because
  // focus leaves the dialog when the button that had it is disabled.
  useEffect(() => {
    if (!busy) return;
    const stop = (e: KeyboardEvent) => { if (e.key === "Escape") e.preventDefault(); };
    document.addEventListener("keydown", stop, true);
    return () => document.removeEventListener("keydown", stop, true);
  }, [busy]);
  return (
    <dialog ref={ref} aria-labelledby={id} onClose={onClose} onCancel={(e) => busy && e.preventDefault()}>
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
        <h2 id={id} className="text-base">{title}</h2>
        <Button variant="ghost" onClick={onClose} disabled={busy}>Close</Button>
      </div>
      <div className="px-5 py-4">{children}</div>
      {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
    </dialog>
  );
}
