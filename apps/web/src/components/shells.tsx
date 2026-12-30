import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Logo, WingMark } from "./brand";
import { LinkButton } from "./ui";
import { auth, useSession } from "../features/auth/client";

export const INDEPENDENCE_NOTICE =
  "elevate is an independent preparation platform. It is not affiliated with, endorsed by or sponsored by Cardiff University or Cardiff University Kazakhstan.";

type NavItem = readonly [label: string, to: string];

const STUDENT_NAV: readonly NavItem[] = [
  ["Dashboard", "/dashboard"],
  ["Mock exams", "/mocks"],
  ["Practice", "/practice"],
  ["Mistakes", "/mistakes"],
  ["Results", "/results"],
  ["Analytics", "/analytics"],
  ["Achievements", "/achievements"],
  ["History", "/history"],
];
const ACCOUNT_NAV: readonly NavItem[] = [
  ["Purchases", "/purchases"],
  ["Settings", "/settings"],
  ["Help", "/help"],
];
const ADMIN_NAV: readonly NavItem[] = [
  ["Overview", "/admin"],
  ["Question bank", "/admin/questions"],
  ["Exam builder", "/admin/exams"],
  ["Content review", "/admin/review"],
  ["Users", "/admin/users"],
  ["Payments", "/admin/payments"],
];

function SkipLink() {
  return <a href="#main" className="sr-only rounded-[6px] bg-slate px-4 py-2 text-cream focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50">Skip to content</a>;
}

function NavLinks({ items }: { items: readonly NavItem[] }) {
  return items.map(([label, to]) => (
    <Link
      key={to}
      to={to}
      activeOptions={{ exact: to === "/admin" }}
      className="flex min-h-11 shrink-0 items-center rounded-[6px] px-3 text-sm font-medium text-muted hover:bg-hover hover:text-slate [&.active]:bg-selected [&.active]:font-semibold [&.active]:text-slate-deep"
    >
      {label}
    </Link>
  ));
}

export function Footer() {
  return (
    <footer className="border-t border-line px-4 py-8 text-sm text-muted sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-wrap items-start justify-between gap-4">
        <Logo className="h-5 text-slate" />
        <p className="max-w-xl">{INDEPENDENCE_NOTICE}</p>
        <nav aria-label="Footer" className="flex gap-4">
          <Link to="/pricing" className="underline">Pricing</Link>
          <Link to="/help" className="underline">Help</Link>
        </nav>
      </div>
    </footer>
  );
}

/** Marketing and auth pages. */
export function PublicShell({ children }: { children: ReactNode }) {
  const signedIn = Boolean(useSession().data);
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-8">
          <Link to="/" aria-label="elevate prep home" className="flex min-h-11 items-center text-slate"><Logo className="h-6" /></Link>
          <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
            <Link to="/pricing" className="hidden min-h-11 items-center px-3 text-sm font-semibold text-slate sm:flex">Pricing</Link>
            {signedIn ? <LinkButton to="/dashboard">Dashboard</LinkButton> : (
              <>
                <LinkButton to="/login" variant="ghost">Log in</LinkButton>
                <LinkButton to="/register">Register</LinkButton>
              </>
            )}
          </nav>
        </div>
      </header>
      <main id="main" className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

function SideShell({ children, nav, secondary, label, home, tag }: { children: ReactNode; nav: readonly NavItem[]; secondary?: readonly NavItem[]; label: string; home: string; tag?: string }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <SkipLink />
      <header className="border-b border-line bg-paper lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-r lg:border-b-0">
        <Link to={home} className="flex h-16 items-center gap-2 px-4 text-slate">
          <Logo className="h-6" />
          {tag && <span className="text-xs font-bold tracking-widest uppercase">{tag}</span>}
        </Link>
        <nav aria-label={label} className="flex gap-1 overflow-x-auto px-2 pb-2 lg:flex-1 lg:flex-col lg:overflow-y-auto">
          <NavLinks items={nav} />
          {secondary && (
            <>
              <span className="mx-3 my-2 hidden border-t border-line lg:block" />
              <NavLinks items={secondary} />
            </>
          )}
          <button type="button" className="flex min-h-11 shrink-0 items-center rounded-[6px] px-3 text-sm font-medium text-muted hover:bg-hover hover:text-slate"
            onClick={() => void auth.signOut().then((r) => { if (r.ok) window.location.assign("/"); })}>
            Log out
          </button>
        </nav>
      </header>
      <div className="flex min-w-0 flex-col">
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">{children}</main>
        <p className="flex items-center gap-2 px-4 py-4 text-xs text-muted sm:px-8">
          <WingMark className="h-4 shrink-0 text-slate" /> {INDEPENDENCE_NOTICE}
        </p>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return <SideShell nav={STUDENT_NAV} secondary={ACCOUNT_NAV} label="Student" home="/dashboard">{children}</SideShell>;
}

export function AdminShell({ children }: { children: ReactNode }) {
  return <SideShell nav={ADMIN_NAV} label="Administration" home="/admin" tag="admin">{children}</SideShell>;
}
