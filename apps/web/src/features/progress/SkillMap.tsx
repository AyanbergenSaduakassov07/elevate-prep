import { Card, CardTitle } from "../../components/ui";
import { EXAM_SPEC } from "../../data/exam-spec";
import type { Skill } from "../../server/results";
import { Ring } from "./art";

/** Labels from the share of answers right. Not a predicted or official mark. */
const label = (value: number | null) =>
  value === null ? "Not started" : value >= 80 ? "Strong" : value >= 50 ? "Getting there" : "Needs work";

export function SkillMap({ skills }: { skills: readonly Skill[] }) {
  if (skills.length === 0) return null;
  return (
    <Card>
      <CardTitle>Skill map</CardTitle>
      <p className="-mt-2 mb-4 text-sm text-muted">Percent right by topic, from your latest sitting of each mock with at least 10 answers.</p>
      <div className="space-y-6">
        {EXAM_SPEC.sections.map((section) => {
          const own = skills.filter((s) => s.section === section.id);
          return own.length > 0 && (
            <section key={section.id} aria-label={section.name}>
              <h3 className="mb-3 text-sm">{section.name}</h3>
              <ul className="skill-path grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
                {own.map((s) => (
                  <li key={s.id} className="flex flex-col items-center text-center">
                    <Ring value={s.mastery} />
                    <span className="mt-2 text-sm font-semibold break-words">{s.name}</span>
                    <span className="text-xs text-muted">{label(s.mastery)}{s.mastery !== null && <span className="sr-only">, {s.mastery}% right</span>}</span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </Card>
  );
}
