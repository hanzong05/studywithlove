"use client";

import { CuteHeart } from "@/components/Cute";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Flag, Timer } from "lucide-react";
import { save } from "@/lib/data";
import { petName } from "@/lib/love";
import { isCorrect } from "@/lib/quiz";
import { clock } from "@/lib/stats";
import type { Mode, Question, Session } from "@/lib/types";
import { useData } from "./DataProvider";
import { MyFace, PASSING_SCORE } from "./MyFace";
import { Results } from "./Results";
import { Modal, errorText, useUi } from "./ui";

export type Item = { question: Question; subjectId: string };
export type Round = { title: string; mode: Mode; items: Item[]; minutes: number };

type Done = Omit<Session, "id" | "createdAt" | "updatedAt">;

/** Says good luck first; the quiz (and its timer) starts only after the button is pressed. */
export function Runner(props: { round: Round; onExit: () => void }) {
  const [ready, setReady] = useState(false);
  const [name] = useState(petName);
  if (ready) return <Quiz {...props} />;
  const { round, onExit } = props;
  return (
    <div className="card flex flex-col items-center gap-3 text-center">
      <MyFace size={180} winking />
      <h1 className="text-deep">Good luck, {name}! <CuteHeart /></h1>
      <p>
        {round.title} · {round.items.length} questions{round.mode === "exam" ? ` · ${round.minutes} minutes` : ""}
      </p>
      <p className="muted">I believe in you.</p>
      <div className="row justify-center">
        <button className="btn-soft" onClick={onExit}>Not yet</button>
        <button className="btn" autoFocus onClick={() => setReady(true)}>Start</button>
      </div>
    </div>
  );
}

function Quiz({ round, onExit }: { round: Round; onExit: () => void }) {
  const { uid, settings } = useData();
  const { confirm } = useUi();
  const exam = round.mode === "exam";
  const [index, setIndex] = useState(0);
  const [given, setGiven] = useState<string[]>(() => round.items.map(() => ""));
  const [checked, setChecked] = useState<boolean[]>(() => round.items.map(() => false));
  const [flagged, setFlagged] = useState<boolean[]>(() => round.items.map(() => false));
  const [accepted, setAccepted] = useState<boolean[]>(() => round.items.map(() => false));
  const [start] = useState(() => Date.now());
  const [now, setNow] = useState(start);
  const [done, setDone] = useState<Done | null>(null);
  const [savedId, setSavedId] = useState<string>();
  const [saveError, setSaveError] = useState("");
  const finished = useRef(false);
  const [cheered, setCheered] = useState(false);
  const [name] = useState(petName);

  const q = round.items[index].question;
  const elapsed = (now - start) / 1000;
  const limit = exam ? round.minutes * 60 : 0;

  async function persist(result: Done) {
    setSaveError("");
    try {
      setSavedId(await save(uid, "sessions", result));
    } catch (e) {
      setSaveError(errorText(e));
    }
  }

  function finish(at: number) {
    if (finished.current) return;
    finished.current = true;
    // Practice-style modes count only checked answers; exams count whatever is filled in.
    const answers = round.items.map((it, i) => {
      const value = exam || checked[i] ? given[i].trim() : "";
      return {
        question: it.question,
        subjectId: it.subjectId,
        given: value,
        correct: Boolean(value) && (accepted[i] || isCorrect(value, it.question)),
        flagged: flagged[i],
      };
    });
    const correct = answers.filter((a) => a.correct).length;
    const subjects = new Set(round.items.map((it) => it.subjectId));
    const seconds = Math.round((at - start) / 1000);
    const result: Done = {
      title: round.title,
      mode: round.mode,
      subjectId: subjects.size === 1 ? round.items[0].subjectId : "",
      total: answers.length,
      correct,
      unanswered: answers.filter((a) => !a.given).length,
      score: Math.round((correct / answers.length) * 100),
      seconds: limit ? Math.min(seconds, limit) : seconds,
      answers,
    };
    setDone(result);
    void persist(result);
  }

  // The interval reads the latest finish() through a ref, so auto-submit sees current answers.
  const tick = useRef<() => void>(() => {});
  useEffect(() => {
    tick.current = () => {
      const t = Date.now();
      setNow(t);
      if (limit && t - start >= limit * 1000) finish(t);
    };
  });
  useEffect(() => {
    if (done) return;
    const timer = setInterval(() => tick.current(), 500);
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => { clearInterval(timer); window.removeEventListener("beforeunload", warn); };
  }, [done]);

  if (done) {
    return (
      <div className="stack">
        {saveError && (
          <div className="card" role="alert">
            <p className="mb-2 font-bold text-red-700">Result not saved: {saveError}</p>
            <button className="btn" onClick={() => persist(done)}>Try saving again</button>
          </div>
        )}
        <Results session={done} savedId={savedId} />
        {!cheered && done.score >= PASSING_SCORE && (
          <Modal title="Congratulations!" onClose={() => setCheered(true)}>
            <div className="flex flex-col items-center gap-3 text-center">
              <MyFace size={200} winking />
              <p className="text-xl font-extrabold text-deep">You passed with {done.score}%, {name}!</p>
              <p>I&apos;m so proud of you. <CuteHeart /></p>
              <button className="btn" onClick={() => setCheered(true)}>Thank you!</button>
            </div>
          </Modal>
        )}
        <button className="btn-soft self-center" onClick={onExit}>New review</button>
      </div>
    );
  }

  const put = <T,>(list: T[], value: T) => list.map((v, i) => (i === index ? value : v));
  const revealed = !exam && checked[index];
  const right = revealed && (accepted[index] || isCorrect(given[index], q));
  const last = index === round.items.length - 1;
  const choices = q.type === "mcq" ? q.options : q.type === "tf" ? ["True", "False"] : null;

  async function submit() {
    const left = round.items.filter((_, i) => !(exam ? given[i].trim() : checked[i])).length;
    const marks = flagged.filter(Boolean).length;
    const warning = [left ? `${left} unanswered` : "", marks ? `${marks} flagged` : ""].filter(Boolean).join(", ");
    if (await confirm(warning ? `Submit now? ${warning}.` : "Submit your answers?")) finish(Date.now());
  }

  return (
    <div className="stack">
      <div className="row justify-between">
        <button className="btn-soft" onClick={async () => { if (await confirm("Quit? This attempt will not be saved.")) onExit(); }}><ArrowLeft size={16} /> Quit</button>
        <h1 className="!text-lg">{round.title}</h1>
        <span className="chip">{index + 1} / {round.items.length}</span>
      </div>
      <div className="h-2 rounded-full bg-soft" aria-hidden="true">
        <div className="h-2 rounded-full bg-primary transition-all" style={{ width: `${((index + 1) / round.items.length) * 100}%` }} />
      </div>
      {(limit > 0 || settings.showTimer) && (
        <p className="row font-bold" role="timer"><Timer size={18} aria-hidden="true" /> {limit ? `${clock(Math.ceil(limit - elapsed))} left` : clock(elapsed)}</p>
      )}

      <div className="grid gap-4 md:grid-cols-[9rem_1fr]">
        <div className="flex flex-col items-center gap-2"><MyFace size={120} winking /><span className="chip">You got this!</span></div>
        <div className="card stack">
          <div className="row"><span className="chip">{q.topic}</span><span className="chip">{q.difficulty}</span></div>
          <p className="text-lg font-bold whitespace-pre-line">{q.text}</p>
          {choices ? (
            <div className="flex flex-col gap-2">
              {choices.map((option) => {
                const picked = given[index] === option;
                const tone = revealed && isCorrect(option, q) ? "border-green-600 bg-green-50" : revealed && picked ? "border-red-500 bg-red-50" : picked ? "border-deep bg-soft" : "border-soft";
                return (
                  <button key={option} className={`rounded-2xl border-2 px-4 py-3 text-left ${tone}`} aria-pressed={picked} disabled={revealed} onClick={() => setGiven(put(given, option))}>{option}</button>
                );
              })}
            </div>
          ) : q.type === "short" ? (
            <textarea key={q.id} className="field" aria-label="Your answer" value={given[index]} disabled={revealed} onChange={(e) => setGiven(put(given, e.target.value))} />
          ) : (
            <input key={q.id} className="field" aria-label="Your answer" placeholder="Type your answer" autoComplete="off" value={given[index]} disabled={revealed}
              onChange={(e) => setGiven(put(given, e.target.value))}
              onKeyDown={(e) => { if (e.key === "Enter" && !exam && given[index].trim()) setChecked(put(checked, true)); }} />
          )}

          <div role="status">
            {revealed && (
              <div className={`rounded-2xl p-3 ${right ? "bg-green-50" : "bg-red-50"}`}>
                <p className="font-bold">{right ? "Correct!" : `Correct answer: ${q.answer.split("|").join(" or ")}`}</p>
                {q.explanation && <p className="text-sm">{q.explanation}</p>}
                {!right && q.type === "short" && <button className="btn-soft mt-2" onClick={() => setAccepted(put(accepted, true))}>My answer means the same</button>}
              </div>
            )}
          </div>

          <div className="row justify-between">
            <button className="btn-soft" disabled={index === 0} onClick={() => setIndex(index - 1)}><ArrowLeft size={16} /> Previous</button>
            {exam && <button className="btn-soft" aria-pressed={flagged[index]} onClick={() => setFlagged(put(flagged, !flagged[index]))}><Flag size={16} fill={flagged[index] ? "currentColor" : "none"} /> {flagged[index] ? "Flagged" : "Flag"}</button>}
            {!exam && !revealed && <button className="btn" disabled={!given[index].trim()} onClick={() => setChecked(put(checked, true))}>Check answer</button>}
            <button className="btn-soft" disabled={last} onClick={() => setIndex(index + 1)}>Next <ArrowRight size={16} /></button>
          </div>
        </div>
      </div>

      <nav className="row" aria-label="Questions">
        {round.items.map((it, i) => (
          <button key={it.question.id} onClick={() => setIndex(i)} aria-current={i === index ? "step" : undefined}
            aria-label={`Question ${i + 1}${flagged[i] ? ", flagged" : ""}${given[i] ? ", answered" : ""}`}
            className={`size-9 rounded-full border-2 text-sm font-bold ${i === index ? "border-deep" : "border-transparent"} ${flagged[i] ? "bg-amber-200" : given[i] ? "bg-lavender" : "bg-white"}`}>
            {i + 1}
          </button>
        ))}
        <button className="btn ml-auto" onClick={submit}>Submit</button>
      </nav>
    </div>
  );
}
