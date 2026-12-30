/** Demo content seeded by earlier builds. Students never see it, whether or not `db:seed` has archived it yet. */
import { sql } from "drizzle-orm";

export const RETIRED_DEMO_CODES = ["fictional-fixture-v1", "practice-demo-v1"];
const codes = sql.join(RETIRED_DEMO_CODES.map((code) => sql`${code}`), sql`, `);

export const retiredTemplates = sql`(select id from exam_templates where code in (${codes}))`;
export const retiredExamVersions = sql`(select id from exam_versions where template_id in ${retiredTemplates})`;
export const retiredQuestions = sql`(
  select q.question_version_id from exam_question_sets q
  join exam_sections s on s.id = q.exam_section_id where s.exam_version_id in ${retiredExamVersions}
)`;
