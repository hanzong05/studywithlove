"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { SubjectCard } from "@/components/cards";
import { useData } from "@/components/DataProvider";
import { SubjectForm } from "@/components/forms";
import { Empty, Header } from "@/components/ui";

export default function SubjectsPage() {
  const { subjects } = useData();
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState("");
  const shown = subjects.filter((s) => s.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <>
      <Header title="My Subjects">
        <input className="field !w-48" type="search" aria-label="Search subjects" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button className="btn" onClick={() => setAdding(true)}><Plus size={16} /> Add subject</button>
      </Header>
      {shown.length ? <div className="grid-cards">{shown.map((s) => <SubjectCard key={s.id} subject={s} />)}</div> : <Empty title="No subjects found" />}
      {adding && <SubjectForm onClose={() => setAdding(false)} />}
    </>
  );
}
