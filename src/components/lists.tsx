"use client";

import Link from "next/link";
import { useState } from "react";
import { Download, Pencil, Play, Plus, Trash2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { loadAttachment } from "@/lib/data";
import { download } from "@/lib/files";
import { clock, day } from "@/lib/stats";
import { MODES, type Note, type Quiz, type Session } from "@/lib/types";
import { useData } from "./DataProvider";
import { NoteForm, useDelete } from "./forms";
import { Empty, useUi } from "./ui";

export function NoteList({ subjectId }: { subjectId?: string }) {
  const { uid, notes, subjects } = useData();
  const { run } = useUi();
  const destroy = useDelete();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [topic, setTopic] = useState("");
  const [selected, setSelected] = useState("");
  const [editing, setEditing] = useState<Note | "new" | null>(null);

  const scope = subjectId ?? filter;
  const inScope = notes.filter((n) => !scope || n.subjectId === scope);
  const topics = [...new Set(inScope.map((n) => n.topic))].sort();
  const needle = search.toLowerCase();
  const shown = inScope.filter((n) => (!topic || n.topic === topic) && `${n.title} ${n.topic} ${n.content}`.toLowerCase().includes(needle));
  const current = shown.find((n) => n.id === selected) ?? shown[0];
  const subjectName = (id: string) => subjects.find((s) => s.id === id)?.name ?? "";

  return (
    <div className="stack">
      <div className="row">
        <input className="field !w-56" type="search" placeholder="Search notes" aria-label="Search notes" value={search} onChange={(e) => setSearch(e.target.value)} />
        {!subjectId && (
          <select className="field !w-48" aria-label="Filter by subject" value={filter} onChange={(e) => { setFilter(e.target.value); setTopic(""); }}>
            <option value="">All subjects</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        <select className="field !w-48" aria-label="Filter by topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
          <option value="">All topics</option>
          {topics.map((t) => <option key={t}>{t}</option>)}
        </select>
        <button className="btn ml-auto" disabled={!subjects.length} onClick={() => setEditing("new")}><Plus size={16} /> Add note</button>
      </div>

      {!current ? (
        <Empty title="No notes found">{!subjects.length && <Link className="btn" href="/subjects">Add a subject first</Link>}</Empty>
      ) : (
        <div className="grid gap-3 md:grid-cols-[16rem_1fr]">
          <ul className="flex max-h-[28rem] flex-col gap-2 overflow-y-auto">
            {shown.map((n) => (
              <li key={n.id}>
                <button onClick={() => setSelected(n.id)} aria-pressed={n.id === current.id} className={`card w-full !p-3 text-left ${n.id === current.id ? "!border-primary !bg-soft" : ""}`}>
                  <span className="block font-bold">{n.title}</span>
                  <span className="muted">{n.topic} · {day(n.updatedAt)}</span>
                </button>
              </li>
            ))}
          </ul>
          <article className="card min-w-0">
            <h2>{current.title}</h2>
            <p className="muted mb-3">{subjectName(current.subjectId)} · {current.topic} · Created {day(current.createdAt)} · Updated {day(current.updatedAt)}</p>
            <div className="markdown mb-4"><ReactMarkdown>{current.content}</ReactMarkdown></div>
            <div className="row">
              <button className="btn-soft" onClick={() => setEditing(current)}><Pencil size={16} /> Edit</button>
              {current.attachmentId && (
                <button className="btn-soft" onClick={() => run(async () => download(current.attachmentName ?? "file", await loadAttachment(uid, current.attachmentId!)))}>
                  <Download size={16} /> Original file
                </button>
              )}
              <button className="btn-danger" onClick={() => destroy("notes", current.id, current.title)}><Trash2 size={16} /> Delete</button>
            </div>
          </article>
        </div>
      )}
      {editing && <NoteForm note={editing === "new" ? undefined : editing} subjectId={scope || undefined} onClose={() => setEditing(null)} />}
    </div>
  );
}

export function QuizList({ quizzes }: { quizzes: Quiz[] }) {
  const { subjects } = useData();
  const destroy = useDelete();
  if (!quizzes.length) return <Empty title="No quizzes or exams yet" />;
  return (
    <div className="grid-cards">
      {quizzes.map((q) => (
        <div key={q.id} className="card flex flex-col gap-2">
          <div className="row"><span className="chip">{q.kind === "exam" ? "Exam" : "Quiz"}</span><span className="chip">{q.difficulty}</span></div>
          <h2>{q.title}</h2>
          <p className="muted">{subjects.find((s) => s.id === q.subjectId)?.name} · {q.questions.length} questions{q.timeLimit ? ` · ${q.timeLimit} min` : ""}</p>
          {q.description && <p className="text-sm">{q.description}</p>}
          <div className="row mt-auto">
            <Link className="btn" href={`/review?quiz=${q.id}${q.kind === "exam" ? "&mode=exam" : ""}`}><Play size={16} /> Start</Link>
            <Link className="btn-soft" href={`/quizzes/${q.id}`}><Pencil size={16} /> Edit</Link>
            <button className="btn-danger" aria-label={`Delete ${q.title}`} onClick={() => destroy("quizzes", q.id, q.title)}><Trash2 size={16} /></button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function SessionList({ sessions }: { sessions: Session[] }) {
  const { subjects } = useData();
  if (!sessions.length) return <Empty title="No completed reviews yet"><Link className="btn" href="/review">Start reviewing</Link></Empty>;
  return (
    <ul className="flex flex-col gap-2">
      {sessions.map((s) => (
        <li key={s.id}>
          <Link href={`/history/${s.id}`} className="card flex flex-wrap items-center justify-between gap-2 !p-3 hover:!border-primary">
            <span>
              <span className="block font-bold">{s.title}</span>
              <span className="muted">
                {subjects.find((x) => x.id === s.subjectId)?.name ?? "Mixed subjects"} · {MODES[s.mode]} · {day(s.createdAt)} · {s.correct}/{s.total} correct · {clock(s.seconds)}
              </span>
            </span>
            <span className="chip !text-base">{s.score}%</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
