"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Play } from "lucide-react";
import { useData } from "@/components/DataProvider";
import { Runner, type Item, type Round } from "@/components/Runner";
import { Empty, Field, Header, Skeleton, useUi } from "@/components/ui";
import { clozeQuestions, mistakes, parseNotes, shuffle } from "@/lib/quiz";
import { DIFFICULTIES, MODES, type Mode } from "@/lib/types";

const HELP: Record<Mode, string> = {
  practice: "No time limit, feedback after each answer.",
  exam: "Countdown, no feedback until you submit.",
  random: "Shuffled questions from the subjects you pick.",
  mistakes: "Questions you got wrong last time.",
};

function Review({ params }: { params: URLSearchParams }) {
  const { subjects, notes, quizzes, sessions, settings } = useData();
  const { toast } = useUi();
  const retry = sessions.find((s) => s.id === params.get("retry"));
  const asked = params.get("mode") ?? "";

  const [mode, setMode] = useState<Mode>(asked in MODES ? (asked as Mode) : "practice");
  const [picked, setPicked] = useState<string[]>(() => (params.get("subject") ? [params.get("subject")!] : []));
  const [quizId, setQuizId] = useState(params.get("quiz") ?? "");
  const [source, setSource] = useState<"bank" | "notes">("bank");
  const [topic, setTopic] = useState("");
  const [noteId, setNoteId] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const quiz = quizzes.find((q) => q.id === quizId);
  const [count, setCount] = useState(quiz ? quiz.questions.length : settings.questionCount);
  const [minutes, setMinutes] = useState(quiz?.timeLimit || settings.examMinutes);
  const [round, setRound] = useState<{ key: number; value: Round } | null>(null);

  const begin = (value: Round) => setRound((r) => ({ key: (r?.key ?? 0) + 1, value }));
  const inScope = (subjectId: string) => !picked.length || picked.includes(subjectId);
  const choosable = mode === "practice" || mode === "exam";
  const fromNotes = choosable && source === "notes";

  const bank: Item[] = (quiz ? [quiz] : quizzes.filter((q) => inScope(q.subjectId))).flatMap((z) => z.questions.map((question) => ({ question, subjectId: z.subjectId })));
  const scopedNotes = notes.filter((n) => inScope(n.subjectId) && (!noteId || n.id === noteId));
  const candidates: Item[] = mode === "mistakes" ? mistakes(sessions).filter((m) => inScope(m.subjectId)) : bank;
  const topics = [...new Set(fromNotes ? scopedNotes.map((n) => n.topic) : candidates.map((c) => c.question.topic))].sort();

  function start() {
    let pool = candidates;
    if (fromNotes) {
      // Generated per subject so multiple-choice distractors stay on topic.
      pool = [...new Set(scopedNotes.map((n) => n.subjectId))].flatMap((subjectId) => {
        const sentences = scopedNotes.filter((n) => n.subjectId === subjectId).flatMap((n) => parseNotes(n.content, n.topic));
        return clozeQuestions(sentences, sentences.length).map((question) => ({ question, subjectId }));
      });
    }
    const filtered = pool.filter((p) => (!topic || p.question.topic === topic) && (!difficulty || p.question.difficulty === difficulty));
    // One copy of each question text per round.
    const unique = [...new Map(filtered.map((p) => [p.question.text.trim().toLowerCase(), p])).values()];
    if (!unique.length) return toast("No questions match these choices.", true);
    const ordered = mode === "practice" && quiz ? unique : shuffle(unique);
    begin({ title: quiz?.title ?? `${MODES[mode]} review`, mode, minutes, items: ordered.slice(0, Math.min(count, 100)) });
  }

  if (round) return <Runner key={round.key} round={round.value} onExit={() => setRound(null)} />;

  if (retry) {
    const wrongOnly = Boolean(params.get("wrong"));
    const items = retry.answers.filter((a) => !wrongOnly || !a.correct).map((a) => ({ question: a.question, subjectId: a.subjectId }));
    const retryMode: Mode = wrongOnly ? "mistakes" : retry.mode;
    return (
      <Empty title={`Retry: ${retry.title}`}>
        <p className="muted">{items.length} questions · {MODES[retryMode]}</p>
        <button className="btn" disabled={!items.length} onClick={() => begin({ title: retry.title, mode: retryMode, items, minutes: settings.examMinutes })}><Play size={16} /> Start</button>
        <Link className="btn-soft" href="/history">Back to history</Link>
      </Empty>
    );
  }

  return (
    <>
      <Header title="Start reviewing" />
      <div className="card stack">
        <fieldset>
          <legend className="label">Review mode</legend>
          <div className="row">
            {(Object.keys(MODES) as Mode[]).map((m) => (
              <button key={m} className={mode === m ? "btn" : "btn-soft"} aria-pressed={mode === m} onClick={() => { setMode(m); setTopic(""); if (m === "random" || m === "mistakes") setQuizId(""); }}>{MODES[m]}</button>
            ))}
          </div>
          <p className="muted mt-1">{HELP[mode]}</p>
        </fieldset>
        <fieldset>
          <legend className="label">Subjects (none selected = all)</legend>
          <div className="row">
            {subjects.map((s) => (
              <label key={s.id} className="chip flex items-center gap-1">
                <input type="checkbox" checked={picked.includes(s.id)} onChange={(e) => { setPicked(e.target.checked ? [...picked, s.id] : picked.filter((x) => x !== s.id)); setQuizId(""); setNoteId(""); setTopic(""); }} /> {s.name}
              </label>
            ))}
            {!subjects.length && <Link className="btn" href="/subjects">Add a subject first</Link>}
          </div>
        </fieldset>
        <div className="grid gap-3 sm:grid-cols-3">
          {choosable && (
            <Field label="Questions from">
              <select className="field" value={source} onChange={(e) => { setSource(e.target.value as "bank" | "notes"); setQuizId(""); setTopic(""); }}>
                <option value="bank">Saved quizzes and exams</option>
                <option value="notes">My notes (fill in the blank)</option>
              </select>
            </Field>
          )}
          {choosable && source === "bank" && (
            <Field label="Quiz or exam">
              <select className="field" value={quizId} onChange={(e) => {
                const next = quizzes.find((q) => q.id === e.target.value);
                setQuizId(e.target.value);
                setTopic("");
                if (next) { setCount(next.questions.length); setMinutes(next.timeLimit || settings.examMinutes); }
              }}>
                <option value="">All saved questions</option>
                {quizzes.filter((q) => inScope(q.subjectId)).map((q) => <option key={q.id} value={q.id}>{q.title}</option>)}
              </select>
            </Field>
          )}
          {fromNotes && (
            <Field label="Note">
              <select className="field" value={noteId} onChange={(e) => { setNoteId(e.target.value); setTopic(""); }}>
                <option value="">All notes</option>
                {notes.filter((n) => inScope(n.subjectId)).map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}
              </select>
            </Field>
          )}
          <Field label="Topic"><select className="field" value={topic} onChange={(e) => setTopic(e.target.value)}><option value="">Any topic</option>{topics.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Difficulty"><select className="field" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}><option value="">Any difficulty</option>{DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}</select></Field>
          <Field label="Number of questions"><input type="number" className="field" min={1} max={100} value={count} onChange={(e) => setCount(Math.max(1, Math.min(100, Number(e.target.value) || 1)))} /></Field>
          {mode === "exam" && <Field label="Time limit (minutes)"><input type="number" className="field" min={1} max={300} value={minutes} onChange={(e) => setMinutes(Math.max(1, Math.min(300, Number(e.target.value) || 1)))} /></Field>}
        </div>
        {!fromNotes && <p className="muted">{candidates.length} questions available before topic and difficulty filters.</p>}
        <button className="btn self-start" onClick={start}><Play size={16} /> Start review</button>
      </div>
    </>
  );
}

function Keyed() {
  const params = useSearchParams();
  return <Review key={params.toString()} params={params} />;
}

export default function ReviewPage() {
  return <Suspense fallback={<Skeleton />}><Keyed /></Suspense>;
}
