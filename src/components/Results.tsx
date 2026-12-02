"use client";

import { CuteHeart } from "@/components/Cute";
import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Flag, XCircle } from "lucide-react";
import { clock } from "@/lib/stats";
import type { Session } from "@/lib/types";
import { Stat } from "./cards";
import { MyFace } from "./MyFace";

const message = (score: number) =>
  score >= 90 ? "Great job! You're awesome" : score >= 75 ? "Well done, you passed!" : score >= 50 ? "Good effort. Review the misses." : "Keep going, practice makes progress!";

export function Results({ session, savedId }: { session: Omit<Session, "id" | "createdAt" | "updatedAt">; savedId?: string }) {
  const [filter, setFilter] = useState<"none" | "all" | "wrong">("none");
  const wrong = session.total - session.correct - session.unanswered;
  const shown = session.answers.filter((a) => filter === "all" || !a.correct);
  return (
    <div className="stack">
      <section className="card flex flex-col items-center text-center">
        <MyFace winking />
        <h1>{message(session.score)} {session.score >= 75 && <CuteHeart />}</h1>
        <p className="muted">{session.title}</p>
        <p className="text-5xl font-extrabold text-deep">{session.score}%</p>
      </section>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Stat label="Questions" value={session.total} />
        <Stat label="Correct" value={session.correct} />
        <Stat label="Incorrect" value={wrong} />
        <Stat label="Unanswered" value={session.unanswered} />
        <Stat label="Time taken" value={clock(session.seconds)} />
      </div>
      <div className="row justify-center">
        <button className="btn-soft" aria-pressed={filter === "all"} onClick={() => setFilter(filter === "all" ? "none" : "all")}>Review answers</button>
        <button className="btn-soft" disabled={session.correct === session.total} aria-pressed={filter === "wrong"} onClick={() => setFilter(filter === "wrong" ? "none" : "wrong")}>Review incorrect</button>
        {savedId && <Link className="btn" href={`/review?retry=${savedId}`}>Retry</Link>}
        {savedId && session.correct < session.total && <Link className="btn-soft" href={`/review?retry=${savedId}&wrong=1`}>Retry incorrect only</Link>}
        <Link className="btn-soft" href="/">Back to dashboard</Link>
      </div>
      {filter !== "none" && shown.map((a, i) => (
        <div key={a.question.id} className="card">
          <div className="row mb-1">
            {a.correct ? <CheckCircle2 className="text-green-700" size={20} aria-label="Correct" /> : <XCircle className="text-red-700" size={20} aria-label="Incorrect" />}
            <span className="chip">{a.question.topic}</span>
            {a.flagged && <Flag size={16} aria-label="Flagged" />}
          </div>
          <p className="font-bold whitespace-pre-line">{i + 1}. {a.question.text}</p>
          <p className="text-sm">Your answer: {a.given || <em>not answered</em>}</p>
          <p className="text-sm">Correct answer: <strong>{a.question.answer.split("|").join(" or ")}</strong></p>
          {a.question.explanation && <p className="muted mt-1">{a.question.explanation}</p>}
        </div>
      ))}
    </div>
  );
}
