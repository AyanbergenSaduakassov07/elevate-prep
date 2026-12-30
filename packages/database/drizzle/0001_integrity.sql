-- Published content and its descendants remain readable after archival.
CREATE FUNCTION guard_content_version() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  editable_fields text[] := ARRAY['status', 'published_at', 'published_by', 'reviewed_by'];
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'draft' THEN
      RAISE EXCEPTION 'A content version must start as a draft' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' THEN
    IF OLD.status <> 'draft' THEN
      RAISE EXCEPTION 'A non-draft content version is immutable' USING ERRCODE = '23514';
    END IF;
    RETURN OLD;
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Content version identifiers are immutable' USING ERRCODE = '23514';
  END IF;
  IF OLD.status IN ('published', 'archived') THEN
    IF OLD.status <> 'published' OR NEW.status <> 'archived'
       OR to_jsonb(NEW) - 'status' IS DISTINCT FROM to_jsonb(OLD) - 'status' THEN
      RAISE EXCEPTION 'A published or archived version is immutable' USING ERRCODE = '23514';
    END IF;
  ELSIF OLD.status <> 'draft' AND to_jsonb(NEW) - editable_fields IS DISTINCT FROM to_jsonb(OLD) - editable_fields THEN
    RAISE EXCEPTION 'Only draft versions can be edited' USING ERRCODE = '23514';
  END IF;
  IF NEW.status = 'archived' AND OLD.status NOT IN ('published', 'archived') THEN
    RAISE EXCEPTION 'Only a published version can be archived' USING ERRCODE = '23514';
  END IF;

  IF NEW.status = 'published' THEN
    NEW.published_at := now();
    IF TG_TABLE_NAME = 'question_versions' THEN
      IF (NEW.kind = 'mcq' AND NOT EXISTS (
        SELECT 1 FROM question_options WHERE question_version_id = NEW.id AND is_correct
      )) OR (NEW.kind = 'open' AND EXISTS (
        SELECT 1 FROM question_options WHERE question_version_id = NEW.id
      )) THEN
        RAISE EXCEPTION 'An MCQ requires exactly one correct option and an open question allows no options'
          USING ERRCODE = '23514';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER guard_question_version
  BEFORE INSERT OR UPDATE OR DELETE ON question_versions
  FOR EACH ROW EXECUTE FUNCTION guard_content_version();
--> statement-breakpoint
CREATE TRIGGER guard_exam_version
  BEFORE INSERT OR UPDATE OR DELETE ON exam_versions
  FOR EACH ROW EXECUTE FUNCTION guard_content_version();
--> statement-breakpoint
CREATE FUNCTION validate_exam_publication() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM exam_sections WHERE exam_version_id = NEW.id)
    OR EXISTS (
      SELECT 1 FROM exam_sections WHERE exam_version_id = NEW.id
      HAVING max(position) <> count(*)
    )
    OR EXISTS (
      SELECT 1 FROM exam_sections s
      LEFT JOIN exam_question_sets qs ON qs.exam_section_id = s.id
      LEFT JOIN question_versions qv ON qv.id = qs.question_version_id
      LEFT JOIN questions q ON q.id = qv.question_id
      WHERE s.exam_version_id = NEW.id
      GROUP BY s.id
      HAVING count(qs.position) = 0 OR max(qs.position) <> count(qs.position)
        OR bool_or(qv.status <> 'published' OR q.subject_id <> s.subject_id
          OR (qv.kind = 'open' AND qs.counts_in_score))
    ) THEN
    RAISE EXCEPTION 'An exam needs consecutive, nonempty sections with published questions in the correct subject'
      USING ERRCODE = '23514';
  END IF;
  -- Hold the published status of referenced questions until publication commits.
  PERFORM qv.id FROM question_versions qv
    JOIN exam_question_sets qs ON qs.question_version_id = qv.id
    JOIN exam_sections s ON s.id = qs.exam_section_id
    WHERE s.exam_version_id = NEW.id
    ORDER BY qv.id FOR SHARE OF qv;
  IF EXISTS (
    SELECT 1 FROM exam_sections s
    JOIN exam_question_sets qs ON qs.exam_section_id = s.id
    JOIN question_versions qv ON qv.id = qs.question_version_id
    WHERE s.exam_version_id = NEW.id AND qv.status <> 'published'
  ) THEN
    RAISE EXCEPTION 'An exam can only publish published questions' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER validate_exam_publication
  BEFORE UPDATE OF status ON exam_versions
  FOR EACH ROW WHEN (NEW.status = 'published' AND OLD.status <> 'published')
  EXECUTE FUNCTION validate_exam_publication();
--> statement-breakpoint
CREATE FUNCTION guard_version_child() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  parent_id uuid;
  exam_id uuid;
BEGIN
  IF TG_OP = 'UPDATE' AND (to_jsonb(OLD) -> TG_ARGV[0]) IS DISTINCT FROM (to_jsonb(NEW) -> TG_ARGV[0]) THEN
    RAISE EXCEPTION 'Move a draft child by deleting and recreating it' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'DELETE' THEN
    parent_id := (to_jsonb(OLD) ->> TG_ARGV[0])::uuid;
  ELSE
    parent_id := (to_jsonb(NEW) ->> TG_ARGV[0])::uuid;
  END IF;

  -- Touch the parent so concurrent publishing and child edits serialize, even at repeatable read.
  IF TG_ARGV[0] = 'question_version_id' THEN
    UPDATE question_versions SET status = status WHERE id = parent_id AND status = 'draft';
  ELSE
    IF TG_ARGV[0] = 'exam_section_id' THEN
      SELECT exam_version_id INTO exam_id FROM exam_sections WHERE id = parent_id;
    ELSE
      exam_id := parent_id;
    END IF;
    UPDATE exam_versions SET status = status WHERE id = exam_id AND status = 'draft';
  END IF;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only draft versions can have their children edited' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER guard_question_options BEFORE INSERT OR UPDATE OR DELETE ON question_options
  FOR EACH ROW EXECUTE FUNCTION guard_version_child('question_version_id');
--> statement-breakpoint
CREATE TRIGGER guard_question_assets BEFORE INSERT OR UPDATE OR DELETE ON question_assets
  FOR EACH ROW EXECUTE FUNCTION guard_version_child('question_version_id');
--> statement-breakpoint
CREATE TRIGGER guard_exam_sections BEFORE INSERT OR UPDATE OR DELETE ON exam_sections
  FOR EACH ROW EXECUTE FUNCTION guard_version_child('exam_version_id');
--> statement-breakpoint
CREATE TRIGGER guard_exam_question_sets BEFORE INSERT OR UPDATE OR DELETE ON exam_question_sets
  FOR EACH ROW EXECUTE FUNCTION guard_version_child('exam_section_id');
--> statement-breakpoint
CREATE FUNCTION guard_exam_attempt() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM 1 FROM exam_versions WHERE id = NEW.exam_version_id AND status = 'published' FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Attempts must start from a published version' USING ERRCODE = '23514';
    END IF;
  ELSIF (NEW.id, NEW.user_id, NEW.exam_version_id, NEW.entitlement_id, NEW.started_at) IS DISTINCT FROM
        (OLD.id, OLD.user_id, OLD.exam_version_id, OLD.entitlement_id, OLD.started_at) THEN
    RAISE EXCEPTION 'Attempt identity and snapshot are immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER guard_exam_attempt BEFORE INSERT OR UPDATE ON attempts
  FOR EACH ROW EXECUTE FUNCTION guard_exam_attempt();
--> statement-breakpoint
CREATE FUNCTION guard_subject_code() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Subject codes are immutable' USING ERRCODE = '23514';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER guard_subject_code BEFORE UPDATE OF code ON subjects
  FOR EACH ROW WHEN (NEW.code IS DISTINCT FROM OLD.code) EXECUTE FUNCTION guard_subject_code();
--> statement-breakpoint
CREATE FUNCTION guard_audit_log() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Audit logs are append-only' USING ERRCODE = '23514';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER guard_audit_log BEFORE UPDATE OR DELETE OR TRUNCATE ON audit_logs
  FOR EACH STATEMENT EXECUTE FUNCTION guard_audit_log();
--> statement-breakpoint
REVOKE UPDATE, DELETE, TRUNCATE ON audit_logs FROM PUBLIC;
--> statement-breakpoint
CREATE FUNCTION prevent_snapshot_truncate() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Versioned content cannot be truncated' USING ERRCODE = '23514';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER prevent_question_versions_truncate BEFORE TRUNCATE ON question_versions
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_snapshot_truncate();
--> statement-breakpoint
CREATE TRIGGER prevent_question_options_truncate BEFORE TRUNCATE ON question_options
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_snapshot_truncate();
--> statement-breakpoint
CREATE TRIGGER prevent_question_assets_truncate BEFORE TRUNCATE ON question_assets
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_snapshot_truncate();
--> statement-breakpoint
CREATE TRIGGER prevent_exam_versions_truncate BEFORE TRUNCATE ON exam_versions
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_snapshot_truncate();
--> statement-breakpoint
CREATE TRIGGER prevent_exam_sections_truncate BEFORE TRUNCATE ON exam_sections
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_snapshot_truncate();
--> statement-breakpoint
CREATE TRIGGER prevent_exam_question_sets_truncate BEFORE TRUNCATE ON exam_question_sets
  FOR EACH STATEMENT EXECUTE FUNCTION prevent_snapshot_truncate();
