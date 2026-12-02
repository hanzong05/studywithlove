"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Plus, Sparkles, Trash2, WandSparkles } from "lucide-react";
import { useData } from "@/components/DataProvider";
import { FileButton } from "@/components/forms";
import { Empty, Field, Form, Header, Skeleton, errorText, useUi } from "@/components/ui";
import { save } from "@/lib/data";
import { readTextFile } from "@/lib/files";
import { auth } from "@/lib/firebase";
import { blankQuestion, clozeQuestions, parseNotes, parseQuestions, questionProblem } from "@/lib/quiz";
import { DIFFICULTIES, QUESTION_TYPES, type Difficulty, type Question, type QuestionType, type Quiz } from "@/lib/types";

function QuestionEditor({ q, number, onChange, onRemove }: { q: Question; number: number; onChange: (q: Question) => void; onRemove: () => void }) {
  const set = (patch: Partial<Question>) => onChange({ ...q, ...patch });
  const problem = questionProblem(q);
  return (
    <fieldset className="card stack">
      <legend className="chip">Question {number}</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Type">
          <select className="field" value={q.type} onChange={(e) => {
            const type = e.target.value as QuestionType;
            set({ type, answer: type === "tf" ? "True" : "", options: type === "mcq" ? ["", "", "", ""] : [] });
          }}>
            {Object.entries(QUESTION_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <Field label="Difficulty">
          <select className="field" value={q.difficulty} onChange={(e) => set({ difficulty: e.target.value as Difficulty })}>
            {DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Topic"><input className="field" value={q.topic} maxLength={60} onChange={(e) => set({ topic: e.target.value })} /></Field>
      </div>
      <Field label="Question"><textarea className="field" value={q.text} maxLength={1000} onChange={(e) => set({ text: e.target.value })} /></Field>
      {q.type === "mcq" && (
        <div className="flex flex-col gap-2">
          <span className="label !mb-0">Options (select the correct one)</span>
          {q.options.map((option, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="radio" name={`correct-${q.id}`} aria-label={`Option ${i + 1} is correct`} checked={!!option && q.answer === option} onChange={() => set({ answer: option })} />
              <input className="field" aria-label={`Option ${i + 1}`} value={option} maxLength={300}
                onChange={(e) => set({ options: q.options.map((o, j) => (j === i ? e.target.value : o)), answer: q.answer === option && option ? e.target.value : q.answer })} />
              <button type="button" aria-label={`Remove option ${i + 1}`} disabled={q.options.length <= 2} onClick={() => set({ options: q.options.filter((_, j) => j !== i), answer: q.answer === option ? "" : q.answer })}>
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <button type="button" className="btn-soft self-start" disabled={q.options.length >= 8} onClick={() => set({ options: [...q.options, ""] })}><Plus size={14} /> Option</button>
        </div>
      )}
      {q.type === "tf" && (
        <Field label="Correct answer"><select className="field" value={q.answer} onChange={(e) => set({ answer: e.target.value })}><option>True</option><option>False</option></select></Field>
      )}
      {q.type !== "mcq" && q.type !== "tf" && (
        <Field label='Correct answer (separate accepted alternatives with "|")'><input className="field" value={q.answer} maxLength={500} onChange={(e) => set({ answer: e.target.value })} /></Field>
      )}
      <Field label="Explanation"><textarea className="field" value={q.explanation} maxLength={1000} onChange={(e) => set({ explanation: e.target.value })} /></Field>
      <div className="row justify-between">
        <span className="text-sm font-bold text-red-700">{problem}</span>
        <button type="button" className="btn-danger" onClick={onRemove}><Trash2 size={14} /> Delete question</button>
      </div>
    </fieldset>
  );
}

function Generator({ subjectId, onAdd }: { subjectId: string; onAdd: (q: Question[]) => void }) {
  const { notes } = useData();
  const { toast } = useUi();
  const own = notes.filter((n) => n.subjectId === subjectId);
  const [picked, setPicked] = useState<string[]>([]);
  const [uploaded, setUploaded] = useState("");
  const [count, setCount] = useState(5);
  const [ai, setAi] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/generate").then((r) => r.json()).then((d) => setAi(Boolean(d.configured)), () => setAi(false));
  }, []);

  const chosen = own.filter((n) => picked.includes(n.id));
  const source = [...chosen.map((n) => `# ${n.topic}\n${n.content}`), uploaded].filter(Boolean).join("\n\n");

  function offline() {
    const sentences = [...chosen.flatMap((n) => parseNotes(n.content, n.topic)), ...parseNotes(uploaded)];
    const made = clozeQuestions(sentences, count);
    if (!made.length) return toast("No usable sentences (40 to 220 characters) in the selected source.", true);
    onAdd(made);
    toast(`${made.length} questions added. Check them before saving.`);
  }

  async function withAi() {
    setBusy(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await auth!.currentUser!.getIdToken()}` },
        body: JSON.stringify({ source, count }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      if (!data.questions.length) throw new Error("The AI could not write questions from this material.");
      onAdd(data.questions);
      toast(`${data.questions.length} questions added. Check them before saving.`);
    } catch (e) {
      toast(errorText(e), true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="card">
      <summary className="cursor-pointer font-bold">Generate questions from notes or a file</summary>
      <div className="stack mt-3">
        {own.length ? (
          <div className="row">
            {own.map((n) => (
              <label key={n.id} className="chip flex items-center gap-1">
                <input type="checkbox" checked={picked.includes(n.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, n.id] : picked.filter((x) => x !== n.id))} /> {n.title}
              </label>
            ))}
          </div>
        ) : <p className="muted">This subject has no notes yet. You can upload a file instead.</p>}
        <div className="row">
          <FileButton label={uploaded ? "File loaded. Choose another" : "Upload TXT, MD or PDF"} accept=".txt,.md,.markdown,.pdf" onFile={async (f) => setUploaded(await readTextFile(f))} />
          <label className="row text-sm font-bold">How many <input type="number" className="field !w-20" min={1} max={20} value={count} onChange={(e) => setCount(Math.min(20, Math.max(1, Number(e.target.value) || 1)))} /></label>
        </div>
        <div className="row">
          <button type="button" className="btn" disabled={!source || !ai || busy} onClick={withAi}><Sparkles size={16} /> {busy ? "Generating..." : "Generate with AI"}</button>
          <button type="button" className="btn-soft" disabled={!source} onClick={offline}><WandSparkles size={16} /> Fill-in-the-blank (no AI)</button>
        </div>
        {ai === false && <p className="muted">AI generation is not configured (no ANTHROPIC_API_KEY on the server). The no-AI option blanks words in your own sentences.</p>}
      </div>
    </details>
  );
}

function Editor({ quiz }: { quiz?: Quiz }) {
  const { uid, subjects } = useData();
  const { run, toast, confirm } = useUi();
  const router = useRouter();
  const params = useSearchParams();
  const [form, setForm] = useState(() => ({
    title: quiz?.title ?? "",
    description: quiz?.description ?? "",
    subjectId: quiz?.subjectId ?? params.get("subject") ?? subjects[0]?.id ?? "",
    kind: quiz?.kind ?? ("quiz" as Quiz["kind"]),
    difficulty: quiz?.difficulty ?? ("medium" as Difficulty),
    timeLimit: quiz?.timeLimit ?? 0,
    questions: quiz?.questions ?? [blankQuestion()],
  }));
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const add = (more: Question[]) => setForm((f) => ({ ...f, questions: [...f.questions.filter((q) => q.text || q.answer), ...more] }));

  async function onSave() {
    if (!form.subjectId) return toast("Add a subject first.", true);
    if (!form.title.trim()) return toast("Give it a title.", true);
    if (!form.questions.length) return toast("Add at least one question.", true);
    if (form.questions.length > 200) return toast("Limit is 200 questions.", true);
    const bad = form.questions.findIndex((q) => questionProblem(q));
    if (bad >= 0) return toast(`Question ${bad + 1}: ${questionProblem(form.questions[bad])}`, true);
    const questions = form.questions.map((q) => ({ ...q, options: q.options.filter((o) => o.trim()) }));
    if (await run(() => save(uid, "quizzes", { ...form, title: form.title.trim(), questions }, quiz?.id), "Saved to your question bank")) {
      router.push("/quizzes");
    }
  }

  if (!subjects.length) return <Empty title="Add a subject first"><Link className="btn" href="/subjects">Go to subjects</Link></Empty>;

  return (
    <>
      <Header title={quiz ? "Edit quiz / exam" : "New quiz / exam"}><Link className="btn-soft" href="/quizzes">Back</Link></Header>
      <div className="stack">
        <Generator key={form.subjectId} subjectId={form.subjectId} onAdd={add} />
        <div className="card row">
          <FileButton label="Import questions" accept=".txt,.md,.json,.pdf" onFile={async (f) => {
            const found = parseQuestions(await readTextFile(f));
            if (!found.length) throw new Error("No questions found. See the format below.");
            add(found);
            toast(`${found.length} questions imported. Check them before saving.`);
          }} />
          <p className="muted">Text format: <code>Q: …</code>, <code>A) …</code>, <code>ANSWER: B</code>, <code>EXPLANATION: …</code>. A JSON array also works.</p>
        </div>
        <Form onSave={onSave} submit="Save">
          <div className="card stack">
            <Field label="Title"><input className="field" required maxLength={120} value={form.title} onChange={(e) => set({ title: e.target.value })} /></Field>
            <Field label="Description"><textarea className="field" maxLength={500} value={form.description} onChange={(e) => set({ description: e.target.value })} /></Field>
            <div className="grid gap-3 sm:grid-cols-4">
              <Field label="Subject"><select className="field" value={form.subjectId} onChange={(e) => set({ subjectId: e.target.value })}>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
              <Field label="Kind"><select className="field" value={form.kind} onChange={(e) => set({ kind: e.target.value as Quiz["kind"] })}><option value="quiz">Quiz</option><option value="exam">Exam</option></select></Field>
              <Field label="Difficulty"><select className="field" value={form.difficulty} onChange={(e) => set({ difficulty: e.target.value as Difficulty })}>{DIFFICULTIES.map((d) => <option key={d}>{d}</option>)}</select></Field>
              <Field label="Time limit (min, 0 = default)"><input type="number" className="field" min={0} max={300} value={form.timeLimit} onChange={(e) => set({ timeLimit: Math.max(0, Math.min(300, Number(e.target.value) || 0)) })} /></Field>
            </div>
          </div>
          {form.questions.map((q, i) => (
            <QuestionEditor key={q.id} q={q} number={i + 1}
              onChange={(next) => set({ questions: form.questions.map((x) => (x.id === q.id ? next : x)) })}
              onRemove={async () => { if (await confirm(`Delete question ${i + 1}?`)) setForm((f) => ({ ...f, questions: f.questions.filter((x) => x.id !== q.id) })); }} />
          ))}
          <button type="button" className="btn-soft self-start" onClick={() => set({ questions: [...form.questions, blankQuestion()] })}><Plus size={16} /> Add question</button>
        </Form>
      </div>
    </>
  );
}

function QuizEditorPage() {
  const { id } = useParams<{ id: string }>();
  const { quizzes } = useData();
  if (id === "new") return <Editor key="new" />;
  const quiz = quizzes.find((q) => q.id === id);
  return quiz ? <Editor key={id} quiz={quiz} /> : <Empty title="That quiz could not be found"><Link className="btn" href="/quizzes">Back</Link></Empty>;
}

export default function Page() {
  return <Suspense fallback={<Skeleton />}><QuizEditorPage /></Suspense>;
}
