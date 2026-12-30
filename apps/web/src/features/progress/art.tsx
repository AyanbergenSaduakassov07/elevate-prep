/** Original artwork for progress screens: a flame, a medal and a ring. Decorative; the text beside each says it all. */

export function Flame({ lit, className = "size-12" }: { lit: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={`${className} ${lit ? "flame" : ""}`}>
      <path d="M24 3c2 9 14 13 14 26a14 14 0 0 1-28 0c0-6 3-10 6-12 0 4 2 6 4 7-1-8 1-15 4-21z"
        className={lit ? "fill-slate" : "fill-sunken stroke-control"} strokeWidth="1.5" />
      <path d="M24 24c1 5 7 7 7 12a7 7 0 0 1-14 0c0-4 5-6 7-12z" className={lit ? "fill-lime" : "fill-paper"} />
    </svg>
  );
}

export function Medal({ earned, className = "size-12" }: { earned: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d="M14 26l-5 18 9-4 6 6 4-16zM34 26l5 18-9-4-6 6-4-16z" className={earned ? "fill-cornflower" : "fill-sunken"} />
      <circle cx="24" cy="20" r="17" className={earned ? "fill-slate" : "fill-paper stroke-control"} strokeWidth="1.5" />
      <path d="M24 10l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" className={earned ? "fill-lime" : "fill-sunken"} />
    </svg>
  );
}

/** `value` is 0-100, or null for not started. `text` replaces the number in the middle. */
export function Ring({ value, text = value ?? "–", className = "size-16" }: { value: number | null; text?: string | number; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={`shrink-0 ${className}`}>
      <circle cx="20" cy="20" r="17" fill="none" strokeWidth="5" className="stroke-selected" strokeDasharray={value === null ? "3 4" : undefined} />
      {!!value && (
        <circle cx="20" cy="20" r="17" fill="none" strokeWidth="5" pathLength={100} strokeDasharray={`${value} 100`}
          className="ring-fill stroke-slate" transform="rotate(-90 20 20)" />
      )}
      <text x="20" y="23.5" textAnchor="middle" className="fill-heading text-[10px] font-bold">{text}</text>
    </svg>
  );
}
