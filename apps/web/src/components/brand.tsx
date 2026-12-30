import { WING_PATH, WING_VIEWBOX, WORDMARK_PATH, WORDMARK_VIEWBOX } from "./logo-paths";

type ArtProps = Readonly<{ className?: string }>;

/** Wordmark; size with a height class, colour with a text class. */
export function Logo({ className = "h-6" }: ArtProps) {
  return (
    <svg viewBox={WORDMARK_VIEWBOX} className={`w-auto ${className}`} fill="currentColor" role="img" aria-label="elevate">
      <path d={WORDMARK_PATH} fillRule="evenodd" />
    </svg>
  );
}

export function WingMark({ className = "h-6" }: ArtProps) {
  return (
    <svg viewBox={WING_VIEWBOX} className={`w-auto ${className}`} fill="currentColor" aria-hidden="true">
      <path d={WING_PATH} fillRule="evenodd" />
    </svg>
  );
}

/* Motifs from the social posts. Marketing and reward surfaces only: never in the exam or admin. */
export function Star({ className = "size-5" }: ArtProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 0Q12.8 11.2 24 12Q12.8 12.8 12 24Q11.2 12.8 0 12Q11.2 11.2 12 0Z" />
    </svg>
  );
}

export function Wave({ className = "w-32" }: ArtProps) {
  return (
    <svg viewBox="0 0 120 24" className={className} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" aria-hidden="true">
      <path d="M3 17C13 3 22 3 32 12S50 22 61 11S80 2 90 12S108 22 117 8" />
    </svg>
  );
}

/** Corner ribbon; the parent needs `relative overflow-hidden`. */
export function Swoosh({ className = "" }: ArtProps) {
  return (
    <svg viewBox="0 0 200 200" className={`pointer-events-none absolute ${className}`} fill="currentColor" aria-hidden="true">
      <path d="M58 0C90 58 138 108 200 146V84C163 62 134 34 114 0Z" />
    </svg>
  );
}
