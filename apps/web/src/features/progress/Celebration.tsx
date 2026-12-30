import { useEffect, useState } from "react";
import { Button } from "../../components/ui";
import { getGame } from "../../data/api";
import type { Game } from "../../server/progress";
import { Flame, Medal } from "./art";
import { seenOf, whatIsNew, type News, type Seen } from "./game";

/**
 * One sequence for everything gained since the student last looked. Never mounted on exam screens.
 * shortcut: "seen" lives in this browser, so another device celebrates once more; store it server-side if that matters.
 */
export function Celebration({ game }: { game?: Game }) {
  const [shown, setShown] = useState<{ news: News; titles: string[] } | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const now = game ?? await getGame();
      if (!alive) return;
      const key = `elevate:seen:${now.userId}`;
      let before: Seen | null = null;
      try {
        before = JSON.parse(localStorage.getItem(key) ?? "null") as Seen | null;
        localStorage.setItem(key, JSON.stringify(seenOf(now)));
      } catch {
        return; // Storage blocked: skip the show rather than repeat it on every visit.
      }
      const news = whatIsNew(before, seenOf(now));
      if (news) setShown({ news, titles: now.achievements.filter((a) => news.earned.includes(a.code)).map((a) => a.title) });
    })().catch((error: unknown) => console.warn("progress celebration skipped", error));
    return () => { alive = false; };
  }, [game]);

  if (!shown) return null;
  const { news, titles } = shown;
  return (
    <aside aria-label="New progress" role="status" className="celebrate mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-slate bg-lime px-5 py-4 text-ink">
      <ul className="flex flex-wrap items-center gap-x-6 gap-y-3 font-semibold">
        {news.xp > 0 && <li className="font-display text-2xl">+{news.xp} XP</li>}
        {news.level && <li>Level {news.level} reached</li>}
        {news.streakDays && <li className="flex items-center gap-2"><Flame lit className="size-8" />{news.streakDays}-day streak</li>}
        {titles.map((title) => <li key={title} className="flex items-center gap-2"><Medal earned className="size-8" />{title} unlocked</li>)}
      </ul>
      <Button variant="secondary" onClick={() => setShown(null)}>Close</Button>
    </aside>
  );
}
