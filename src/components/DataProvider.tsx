"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { watch } from "@/lib/data";
import { DEFAULT_SETTINGS, type Note, type Quiz, type Session, type Settings, type Subject } from "@/lib/types";
import { useUser } from "./AuthProvider";
import { Skeleton } from "./ui";

type Data = { uid: string; subjects: Subject[]; notes: Note[]; quizzes: Quiz[]; sessions: Session[]; settings: Settings };

const DataContext = createContext<Data | null>(null);
export const useData = () => useContext(DataContext)!;

export function DataProvider({ children }: { children: ReactNode }) {
  const { uid } = useUser();
  const [subjects, setSubjects] = useState<Subject[]>();
  const [notes, setNotes] = useState<Note[]>();
  const [quizzes, setQuizzes] = useState<Quiz[]>();
  const [sessions, setSessions] = useState<Session[]>();
  const [meta, setMeta] = useState<(Partial<Settings> & { id: string })[]>();
  const [error, setError] = useState("");

  useEffect(() => {
    const fail = (e: Error) => setError(e.message);
    const stops = [
      watch<Subject>(uid, "subjects", setSubjects, fail),
      watch<Note>(uid, "notes", setNotes, fail),
      watch<Quiz>(uid, "quizzes", setQuizzes, fail),
      watch<Session>(uid, "sessions", setSessions, fail),
      watch<Partial<Settings> & { id: string }>(uid, "meta", setMeta, fail),
    ];
    return () => stops.forEach((stop) => stop());
  }, [uid]);

  const settings = { ...DEFAULT_SETTINGS, ...meta?.find((m) => m.id === "settings") };

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  if (error) {
    return (
      <div className="card" role="alert">
        <h2>Could not load your data</h2>
        <p className="my-2">{error}</p>
        <p className="muted">If this says &quot;permissions&quot;, publish the contents of firestore.rules in Firebase console &gt; Firestore Database &gt; Rules.</p>
        <button className="btn mt-3" onClick={() => location.reload()}>Try again</button>
      </div>
    );
  }
  if (!subjects || !notes || !quizzes || !sessions || !meta) return <Skeleton />;
  return <DataContext.Provider value={{ uid, subjects, notes, quizzes, sessions, settings }}>{children}</DataContext.Provider>;
}
