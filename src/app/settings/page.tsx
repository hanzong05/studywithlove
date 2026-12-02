"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { useData } from "@/components/DataProvider";
import { Field, Form, Header, useUi } from "@/components/ui";
import { save } from "@/lib/data";
import { download } from "@/lib/files";
import type { Settings } from "@/lib/types";

export default function SettingsPage() {
  const { uid, settings, subjects, notes, quizzes, sessions } = useData();
  const { run } = useUi();
  const [form, setForm] = useState<Settings>(settings);
  const set = (patch: Partial<Settings>) => setForm((f) => ({ ...f, ...patch }));
  const number = (key: "questionCount" | "examMinutes" | "weeklyGoal", label: string, max: number) => (
    <Field label={label}>
      <input type="number" className="field" min={1} max={max} required value={form[key]} onChange={(e) => set({ [key]: Math.max(1, Math.min(max, Number(e.target.value) || 1)) })} />
    </Field>
  );

  const exportData = () =>
    download(
      `study-with-love-${new Date().toISOString().slice(0, 10)}.json`,
      new Blob([JSON.stringify({ settings, subjects, notes, quizzes, sessions }, null, 2)], { type: "application/json" }),
    );

  return (
    <div className="stack max-w-2xl">
      <Header title="Settings" />
      <div className="card">
        <Form submit="Save settings" onSave={() => run(() => {
          const { theme, questionCount, examMinutes, showTimer, weeklyGoal } = form;
          return save(uid, "meta", { theme, questionCount, examMinutes, showTimer, weeklyGoal }, "settings");
        }, "Settings saved")}>
          <h2>Theme</h2>
          <Field label="Color theme">
            <select className="field" value={form.theme} onChange={(e) => set({ theme: e.target.value as Settings["theme"] })}>
              <option value="pink">Pink</option><option value="lavender">Lavender</option><option value="mint">Mint</option>
            </select>
          </Field>
          <h2>Study and quiz defaults</h2>
          {number("weeklyGoal", "Weekly goal (reviews)", 100)}
          {number("questionCount", "Default number of questions", 100)}
          {number("examMinutes", "Default exam time (minutes)", 300)}
          <label className="row text-sm font-bold">
            <input type="checkbox" checked={form.showTimer} onChange={(e) => set({ showTimer: e.target.checked })} /> Show elapsed time in untimed reviews
          </label>
        </Form>
      </div>
      <div className="card">
        <h2>Your data</h2>
        <p className="muted my-2">Subjects, notes, quizzes, results and settings as JSON. Uploaded original files are not included.</p>
        <button className="btn-soft" onClick={exportData}><Download size={16} /> Export data</button>
      </div>
    </div>
  );
}
