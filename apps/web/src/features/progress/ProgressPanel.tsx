import { Link } from "@tanstack/react-router";
import { Card, CardTitle, Progress } from "../../components/ui";
import type { Game } from "../../server/progress";
import { Flame, Ring } from "./art";
import { DAILY_GOAL, levelOf } from "./game";

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

export function ProgressPanel({ game }: { game: Game }) {
  const { level, next, percent } = levelOf(game.xp);
  const done = game.answeredToday >= DAILY_GOAL;
  const earned = game.achievements.filter((a) => a.progress >= a.target).length;
  return (
    <Card>
      <CardTitle action={<Link to="/achievements" className="inline-flex min-h-11 items-center text-sm font-semibold text-slate underline">{earned} of {game.achievements.length} achievements</Link>}>
        Your progress
      </CardTitle>
      <div className="grid gap-6 md:grid-cols-3">
        <section aria-label="Level">
          <p className="font-display text-2xl font-bold text-heading">Level {level}</p>
          <p className="mb-2 text-sm text-muted">{game.xp} XP in total. Each mock pays once; retaking adds none.</p>
          <Progress value={percent} label={`${next - game.xp} XP to level ${level + 1}`} showValue={false} />
        </section>
        <section aria-label="Streak" className="flex items-center gap-3">
          <Flame lit={game.streakDays > 0} />
          <div>
            <p className="font-display text-2xl font-bold text-heading">{days(game.streakDays)}</p>
            <p className="text-sm text-muted">Streak of days with a finished mock. Longest: {days(game.longestStreakDays)}.</p>
          </div>
        </section>
        <section aria-label="Daily goal" className="flex items-center gap-3">
          <Ring value={(game.answeredToday / DAILY_GOAL) * 100} text={`${game.answeredToday}/${DAILY_GOAL}`} />
          <div>
            <p className="font-semibold">{done ? "Daily goal met" : "Daily goal"}</p>
            <p className="text-sm text-muted">{game.answeredToday} of {DAILY_GOAL} questions answered today.</p>
          </div>
        </section>
      </div>
    </Card>
  );
}
