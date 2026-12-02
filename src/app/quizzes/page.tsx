"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { useData } from "@/components/DataProvider";
import { QuizList } from "@/components/lists";
import { Header } from "@/components/ui";

export default function QuizzesPage() {
  const { quizzes, subjects } = useData();
  const [subject, setSubject] = useState("");
  const [kind, setKind] = useState("");
  const [search, setSearch] = useState("");
  const shown = quizzes.filter((q) => (!subject || q.subjectId === subject) && (!kind || q.kind === kind) && q.title.toLowerCase().includes(search.toLowerCase()));
  return (
    <>
      <Header title="Quizzes & Exams"><Link className="btn" href="/quizzes/new"><Plus size={16} /> Add quiz / exam</Link></Header>
      <div className="row mb-4">
        <input className="field !w-56" type="search" aria-label="Search quizzes" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="field !w-48" aria-label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
          <option value="">All subjects</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="field !w-48" aria-label="Type" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="">Quizzes and exams</option>
          <option value="quiz">Quizzes</option>
          <option value="exam">Exams</option>
        </select>
      </div>
      <QuizList quizzes={shown} />
    </>
  );
}
