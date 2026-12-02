"use client";

import { CuteHeart, CuteStar } from "@/components/Cute";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, FileText, ListChecks, Play, Plus } from "lucide-react";
import { Stat, SubjectCard } from "@/components/cards";
import { useData } from "@/components/DataProvider";
import { NoteForm, SubjectForm } from "@/components/forms";
import { SessionList } from "@/components/lists";
import { MyFace } from "@/components/MyFace";
import { Empty, Modal } from "@/components/ui";
import { WELCOME_KEY, greeting, petName } from "@/lib/love";
import { day, summarize } from "@/lib/stats";

const MESSAGES = ["Small steps today, big results tomorrow!", "You're doing great. Keep going!", "One more question, one more win.", "Study smart, review better!"];

export default function Dashboard() {
  const { subjects, notes, sessions, settings } = useData();
  const [adding, setAdding] = useState<"subject" | "note" | null>(null);
  const [today] = useState(() => new Date());
  const [name] = useState(petName);
  const [welcome, setWelcome] = useState(() => typeof window !== "undefined" && sessionStorage.getItem(WELCOME_KEY) === "1");
  const { hello, note } = greeting(today.getHours());
  const closeWelcome = () => {
    sessionStorage.removeItem(WELCOME_KEY);
    setWelcome(false);
  };
  const stats = summarize(sessions, subjects);
  const week = sessions.filter((s) => today.getTime() - s.createdAt < 7 * 86_400_000).length;

  return (
    <div className="stack">
      <section className="card flex items-center justify-between gap-3 !bg-soft">
        <div>
          <h1>{hello}, {name}! <CuteStar /></h1>
          <p className="muted">{today.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</p>
          <p className="mt-2">{note} <CuteHeart /></p>
          <p className="font-bold text-deep">{MESSAGES[today.getDate() % MESSAGES.length]}</p>
          <p className="muted">{week} of {settings.weeklyGoal} reviews done in the last 7 days.</p>
        </div>
        <MyFace size={110} winking />
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Subjects" value={subjects.length} />
        <Stat label="Notes" value={notes.length} />
        <Stat label="Quizzes taken" value={sessions.length} />
        <Stat label="Average score" value={sessions.length ? `${stats.average}%` : "–"} />
        <Stat label="Best score" value={sessions.length ? `${stats.best}%` : "–"} />
      </div>

      <div className="row">
        <Link className="btn" href="/review"><Play size={16} /> Start reviewing</Link>
        <button className="btn-soft" onClick={() => setAdding("subject")}><Plus size={16} /> Add subject</button>
        <button className="btn-soft" disabled={!subjects.length} onClick={() => setAdding("note")}><FileText size={16} /> Add note</button>
        <Link className="btn-soft" href="/quizzes/new"><ListChecks size={16} /> Add quiz / exam</Link>
      </div>

      <section>
        <div className="mb-2 flex justify-between"><h2>Your subjects</h2><Link className="text-sm font-bold text-deep" href="/subjects">View all <ArrowRight className="inline" size={14} aria-hidden="true" /></Link></div>
        {subjects.length ? (
          <div className="grid-cards">{subjects.slice(0, 6).map((s) => <SubjectCard key={s.id} subject={s} />)}</div>
        ) : <Empty title="Add your first subject to begin" />}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section>
          <h2 className="mb-2">Recently added notes</h2>
          <ul className="flex flex-col gap-2">
            {notes.slice(0, 5).map((n) => (
              <li key={n.id}><Link href={`/subjects/${n.subjectId}?tab=notes`} className="card block !p-3"><span className="font-bold">{n.title}</span> <span className="muted">· {day(n.createdAt)}</span></Link></li>
            ))}
            {!notes.length && <li className="muted">No notes yet.</li>}
          </ul>
        </section>
        <section>
          <h2 className="mb-2">Latest results</h2>
          <SessionList sessions={sessions.slice(0, 5)} />
        </section>
      </div>

      {welcome && (
        <Modal title="Welcome" onClose={closeWelcome}>
          <div className="flex flex-col items-center gap-3 text-center">
            <MyFace size={160} winking />
            <p className="text-xl font-extrabold text-deep">{hello}, {name}!</p>
            <p>{note} <CuteHeart /></p>
            <button className="btn" onClick={closeWelcome}>Let&apos;s study</button>
          </div>
        </Modal>
      )}
      {adding === "subject" && <SubjectForm onClose={() => setAdding(null)} />}
      {adding === "note" && <NoteForm onClose={() => setAdding(null)} />}
    </div>
  );
}
