"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Pencil, Play, Plus, Trash2 } from "lucide-react";
import { Stat } from "@/components/cards";
import { useData } from "@/components/DataProvider";
import { SubjectForm, useDelete } from "@/components/forms";
import { NoteList, QuizList, SessionList } from "@/components/lists";
import { Empty, Header, Skeleton, useUi } from "@/components/ui";
import { save } from "@/lib/data";
import { summarize } from "@/lib/stats";

const TABS = ["overview", "notes", "quizzes", "performance"] as const;
const LABELS = { overview: "Overview", notes: "Notes", quizzes: "Quizzes & Exams", performance: "Performance" };

function SubjectDetail() {
  const { id } = useParams<{ id: string }>();
  const { uid, subjects, notes, quizzes, sessions } = useData();
  const { run } = useUi();
  const router = useRouter();
  const destroy = useDelete();
  const [tab, setTab] = useState<string>(useSearchParams().get("tab") ?? "overview");
  const [editing, setEditing] = useState(false);
  const subject = subjects.find((s) => s.id === id);

  if (!subject) return <Empty title="That subject could not be found"><Link className="btn" href="/subjects">Back to subjects</Link></Empty>;

  const ownNotes = notes.filter((n) => n.subjectId === id);
  const ownQuizzes = quizzes.filter((q) => q.subjectId === id);
  const ownSessions = sessions.filter((s) => s.subjectId === id);
  const stats = summarize(sessions, [subject]);
  const legacy = subject.notes?.trim();

  return (
    <div className="stack">
      <Header title={subject.name}>
        <Link className="btn" href={`/review?subject=${id}`}><Play size={16} /> Review</Link>
        <button className="btn-soft" onClick={() => setEditing(true)}><Pencil size={16} /> Edit</button>
        <button className="btn-danger" onClick={async () => { if (await destroy("subjects", id, subject.name)) router.replace("/subjects"); }}>
          <Trash2 size={16} /> Delete
        </button>
      </Header>

      <div className="row" role="tablist">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "btn" : "btn-soft"} onClick={() => setTab(t)}>{LABELS[t]}</button>)}
      </div>

      {tab === "overview" && (
        <>
          <div className="card" style={{ borderTop: `6px solid ${subject.color ?? "#F58BB8"}` }}>{subject.description || <span className="muted">No description yet.</span>}</div>
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Notes" value={ownNotes.length} />
            <Stat label="Quizzes & exams" value={ownQuizzes.length} />
            <Stat label="Reviews" value={ownSessions.length} />
          </div>
          {legacy && (
            <div className="card">
              <p className="mb-2">This subject has notes from the earlier version of the app.</p>
              <button className="btn" onClick={() => run(async () => {
                await save(uid, "notes", { subjectId: id, title: `${subject.name} notes`.slice(0, 120), topic: "General", content: legacy });
                await save(uid, "subjects", { notes: "" }, id);
              }, "Moved to Notes")}>Move them into Notes</button>
            </div>
          )}
        </>
      )}
      {tab === "notes" && <NoteList subjectId={id} />}
      {tab === "quizzes" && (
        <>
          <Link className="btn self-start" href={`/quizzes/new?subject=${id}`}><Plus size={16} /> Add quiz / exam</Link>
          <QuizList quizzes={ownQuizzes} />
        </>
      )}
      {tab === "performance" && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Answers correct" value={stats.bySubject[0] ? `${stats.bySubject[0].score}%` : "–"} />
            <Stat label="Questions answered" value={stats.bySubject[0]?.answered ?? 0} />
          </div>
          <SessionList sessions={ownSessions} />
        </>
      )}
      {editing && <SubjectForm subject={subject} onClose={() => setEditing(false)} />}
    </div>
  );
}

export default function SubjectPage() {
  return <Suspense fallback={<Skeleton />}><SubjectDetail /></Suspense>;
}
