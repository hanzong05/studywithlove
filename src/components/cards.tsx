"use client";

import Link from "next/link";
import { summarize } from "@/lib/stats";
import type { Subject } from "@/lib/types";
import { useData } from "./DataProvider";

export function SubjectCard({ subject }: { subject: Subject }) {
  const { notes, quizzes, sessions } = useData();
  const progress = summarize(sessions, [subject]).bySubject[0]?.score ?? 0;
  const noteCount = notes.filter((n) => n.subjectId === subject.id).length;
  const quizCount = quizzes.filter((q) => q.subjectId === subject.id).length;
  const color = subject.color ?? "#F58BB8";
  return (
    <Link href={`/subjects/${subject.id}`} className="card block transition hover:-translate-y-0.5" style={{ background: `${color}26` }}>
      <h2 className="truncate">{subject.name}</h2>
      <p className="muted">{noteCount} notes · {quizCount} quizzes</p>
      <div className="mt-3 flex items-center gap-2">
        <div className="h-2 flex-1 rounded-full bg-white">
          <div className="h-2 rounded-full" style={{ width: `${progress}%`, background: color }} />
        </div>
        <span className="text-xs font-bold" title="Share of answers correct">{progress}%</span>
      </div>
    </Link>
  );
}

export function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card">
      <p className="text-2xl font-extrabold text-deep">{value}</p>
      <p className="muted">{label}</p>
    </div>
  );
}
