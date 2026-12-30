import { useCallback, useEffect, useRef, useState } from "react";
import { finishExamSection, getExamState, saveExamAnswers, startExam } from "../../data/api";
import type { AnswerOp, ExamState, Lease } from "../../data/types";
import { answerOf, newAttempt, reduce, reissue, restorePlace, type Action, type Attempt, type Marks, type Place } from "./attempt";

const SAVE_DELAY_MS = 600;
const RETRY_MS = 5000;

type Running = Extract<ExamState, { phase: "question" }>;

/** Storage that may be blocked; the exam still works, the caller warns. */
type Store = "localStorage" | "sessionStorage";
function read<T>(key: string, fallback: T, store: Store = "localStorage"): T {
  try {
    const raw = window[store].getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch (error) {
    if (error instanceof DOMException || error instanceof SyntaxError) return fallback;
    throw error;
  }
}
function write(key: string, value: unknown, store: Store = "localStorage"): boolean {
  try {
    window[store].setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    if (error instanceof DOMException) return false;
    throw error;
  }
}

/** Starts or resumes the mock, keeps the server in step and survives a dropped connection. */
export function useExam(mockId: string) {
  const [state, setState] = useState<ExamState | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [problem, setProblem] = useState<"not_found" | "locked" | "confirm" | "lease" | "network" | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [saved, setSaved] = useState(true);
  const [synced, setSynced] = useState(true);
  const [finishFailed, setFinishFailed] = useState(false);
  const started = useRef(false);
  const lease = useRef<Lease | null>(null);
  const attemptId = useRef("");
  const current = useRef<{ state: Running; attempt: Attempt } | null>(null);
  /** Latest unacknowledged op per question, mirrored to localStorage. */
  // shortcut: localStorage, not IndexedDB; move when answers outgrow a few hundred KB.
  const outbox = useRef<Record<string, AnswerOp>>({});
  const seq = useRef(0);
  const offset = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const busy = useRef(false);

  const outboxKey = () => `elevate.outbox.${attemptId.current}`;
  const marksKey = (section: number) => `elevate.marks.${attemptId.current}.${section}`;
  const placeKey = (section: number) => `elevate.place.${attemptId.current}.${section}`;
  /** Per tab, so it outlives the "Continue here" reload and no other tab can touch it. */
  const refusedKey = () => `elevate.refused.${attemptId.current}`;
  const persist = () => setSaved(write(outboxKey(), outbox.current));

  /** Another tab owns the attempt now: set our unsent ops aside and write nothing more until reopened. */
  const takenOver = useCallback(() => {
    const mine = new Set(Object.values(outbox.current).map((op) => op.opId));
    const stored = Object.entries(read<Record<string, AnswerOp>>(outboxKey(), {}));
    write(outboxKey(), Object.fromEntries(stored.filter(([, op]) => !mine.has(op.opId))));
    // shortcut: with storage blocked these are lost on reload, as the storage warning says.
    write(refusedKey(), outbox.current, "sessionStorage");
    lease.current = null;
    clearTimeout(timer.current);
    outbox.current = {};
    setProblem("lease");
  }, []);

  const load = useCallback((next: ExamState) => {
    setFinishFailed(false);
    attemptId.current = next.attemptId;
    if (next.phase === "break" || next.phase === "question") offset.current = next.serverNow - Date.now();
    if (next.phase === "question") {
      outbox.current = { ...read<Record<string, AnswerOp>>(`elevate.outbox.${next.attemptId}`, {}), ...outbox.current };
      const pending = Object.values(outbox.current);
      seq.current = Math.max(seq.current, next.lastClientSeq, ...pending.map((op) => op.clientSeq));
      const marks = read<Marks>(`elevate.marks.${next.attemptId}.${next.section.position}`, { notes: {}, highlights: {} });
      const fresh = newAttempt(next.section.position, next.answers, pending, marks);
      const same = current.current?.state.section.position === next.section.position ? current.current.attempt : null;
      const place = same ?? read<Place | null>(`elevate.place.${next.attemptId}.${next.section.position}`, null);
      const merged = restorePlace(fresh, place, next.questions.length);
      current.current = { state: next, attempt: merged };
      setAttempt(merged);
    } else current.current = null;
    setState(next);
    setNow(Date.now());
  }, []);

  const refresh = useCallback(async () => {
    if (!lease.current) return;
    const next = await getExamState({ data: { attemptId: attemptId.current } });
    if (lease.current) load(next);
  }, [load]);

  /** Queues what a takeover set aside, for the questions the other device left unanswered. */
  const requeue = useCallback((next: ExamState) => {
    if (next.phase !== "question") return;
    attemptId.current = next.attemptId;
    const refused = Object.values(read<Record<string, AnswerOp>>(refusedKey(), {}, "sessionStorage"));
    if (refused.length === 0) return;
    const stored = read<Record<string, AnswerOp>>(outboxKey(), {});
    const lastSeq = Math.max(next.lastClientSeq, ...Object.values(stored).map((op) => op.clientSeq));
    const resent = reissue(refused, next.section.position, next.answers, lastSeq);
    // An op another tab has queued for the same question is newer than ours.
    outbox.current = { ...Object.fromEntries(resent.map((op) => [`${op.sectionPosition}:${op.position}`, op])), ...stored };
    persist();
    write(refusedKey(), {}, "sessionStorage");
  }, []);

  const flush = useCallback(async () => {
    const ops = Object.values(outbox.current).slice(0, 100);
    if (busy.current || !lease.current) return;
    if (ops.length === 0) return setSynced(true);
    busy.current = true;
    try {
      const result = await saveExamAnswers({ data: { attemptId: attemptId.current, ...lease.current, ops } });
      if (!lease.current) return;
      if (!result.ok) return takenOver();
      const acked = new Set(result.acked);
      outbox.current = Object.fromEntries(Object.entries(outbox.current).filter(([, op]) => !acked.has(op.opId)));
      persist();
      setSynced(true);
      if (result.refresh) await refresh();
    } catch (error) {
      console.error("autosave failed", error);
      setSynced(false);
    } finally {
      busy.current = false;
    }
  }, [refresh, takenOver]);

  const open = useCallback(async (confirmSpend = false) => {
    setProblem(null);
    try {
      const result = await startExam({ data: { mockId, confirmSpend } });
      if (result.kind !== "ok") return setProblem(result.kind);
      lease.current = result.lease;
      requeue(result.state);
      load(result.state);
      void flush();
    } catch (error) {
      console.error("could not open the mock", error);
      setProblem("network");
    }
  }, [mockId, load, requeue, flush]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void open();
  }, [open]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    const retry = setInterval(() => void flush(), RETRY_MS);
    const onHide = () => void flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("online", onHide);
    return () => {
      clearInterval(id);
      clearInterval(retry);
      clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("online", onHide);
    };
  }, [flush]);

  const endsAt = state?.phase === "question" ? state.deadlineAt : state?.phase === "break" ? state.breakEndsAt : null;
  const remaining = endsAt === null ? 0 : endsAt - (now + offset.current);
  const expired = endsAt !== null && remaining <= 0;

  // The browser clock only prompts the question; the server decides whether time is up.
  useEffect(() => {
    if (!expired) return;
    const ask = () => void flush().then(refresh).catch((error) => console.error("could not reach the server", error));
    ask();
    const id = setInterval(ask, 2000);
    return () => clearInterval(id);
  }, [expired, flush, refresh]);

  // A lost reply does not mean the section is still open, and its clock may be running: ask the server.
  useEffect(() => {
    if (!finishFailed) return;
    const ask = () => void refresh().catch((error) => console.error("could not reach the server", error));
    ask();
    const id = setInterval(ask, 2000);
    return () => clearInterval(id);
  }, [finishFailed, refresh]);

  const dispatch = useCallback((action: Action) => {
    const live = current.current;
    if (!live) return;
    const { state: running } = live;
    const section = running.section.position;
    const next = reduce(live.attempt, action, running.questions.length);
    current.current = { state: running, attempt: next };
    setAttempt(next);
    if (action.type === "goto" || action.type === "review") write(placeKey(section), { index: next.index, phase: next.phase });
    if (action.type === "note" || action.type === "highlight" || action.type === "unhighlight") {
      setSaved(write(marksKey(section), { notes: next.notes, highlights: next.highlights }));
    } else if (action.type === "answer" || action.type === "flag" || action.type === "eliminate") {
      const question = running.questions.find((q) => q.id === action.id);
      if (!question) return;
      outbox.current[question.id] = {
        ...answerOf(next, section, question), sectionPosition: section, clientSeq: ++seq.current, opId: crypto.randomUUID(),
      };
      persist();
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), SAVE_DELAY_MS);
    }
  }, [flush]);

  const finish = useCallback(async () => {
    const live = current.current;
    if (!live || !lease.current) return;
    clearTimeout(timer.current);
    setFinishFailed(false);
    try {
      const next = await finishExamSection({ data: {
        attemptId: attemptId.current, ...lease.current, position: live.state.section.position,
        ops: Object.values(outbox.current).slice(0, 100),
      } });
      if (!lease.current) return;
      if (next.phase === "lease") return takenOver();
      outbox.current = {};
      persist();
      setSynced(true);
      load(next);
    } catch (error) {
      console.error("could not finish the section", error);
      setFinishFailed(true);
    }
  }, [load, takenOver]);

  return { state, attempt, problem, remaining, saved, synced, finishFailed, dispatch, finish, open };
}
