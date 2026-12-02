"use client";

import { useState } from "react";
import { useData } from "@/components/DataProvider";
import { SessionList } from "@/components/lists";
import { Header } from "@/components/ui";
import { MODES } from "@/lib/types";

export default function HistoryPage() {
  const { sessions, subjects } = useData();
  const [subject, setSubject] = useState("");
  const [mode, setMode] = useState("");
  const shown = sessions.filter((s) => (!subject || s.answers.some((a) => a.subjectId === subject)) && (!mode || s.mode === mode));
  return (
    <>
      <Header title="Review History">
        <select className="field !w-48" aria-label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
          <option value="">All subjects</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="field !w-48" aria-label="Mode" value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="">All modes</option>
          {Object.entries(MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </Header>
      <SessionList sessions={shown} />
    </>
  );
}
