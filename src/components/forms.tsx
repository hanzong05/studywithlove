"use client";

import { useRef, useState } from "react";
import { Bold, Check, Heading2, List, Upload } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { MAX_ATTACHMENT_BYTES, remove, removeMany, save, saveAttachment, type CollectionName } from "@/lib/data";
import { readTextFile } from "@/lib/files";
import { COLORS, type Note, type Subject } from "@/lib/types";
import { useData } from "./DataProvider";
import { MyFace } from "./MyFace";
import { Field, Form, Modal, errorText, useUi } from "./ui";

export function SubjectForm({ subject, onClose }: { subject?: Subject; onClose: () => void }) {
  const { uid, subjects } = useData();
  const { run, toast } = useUi();
  const [name, setName] = useState(subject?.name ?? "");
  const [description, setDescription] = useState(subject?.description ?? "");
  const [color, setColor] = useState(subject?.color ?? COLORS[0]);

  async function onSave() {
    const trimmed = name.trim();
    if (!trimmed) return toast("Give the subject a name.", true);
    if (subjects.some((s) => s.id !== subject?.id && s.name.toLowerCase() === trimmed.toLowerCase())) {
      return toast("You already have a subject with that name.", true);
    }
    if (await run(() => save(uid, "subjects", { name: trimmed, description: description.trim(), color }, subject?.id), "Subject saved")) onClose();
  }

  return (
    <Modal title={subject ? "Edit subject" : "Add new subject"} onClose={onClose}>
      <div className="flex gap-4">
        <div className="hidden sm:block"><MyFace winking /></div>
        <div className="flex-1">
          <Form onSave={onSave} submit={subject ? "Save" : "Add subject"}>
            <Field label="Subject name"><input className="field" value={name} maxLength={60} required placeholder="e.g. Mathematics" onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Description (optional)"><textarea className="field" value={description} maxLength={500} onChange={(e) => setDescription(e.target.value)} /></Field>
            <fieldset>
              <legend className="label">Color theme</legend>
              <div className="row">
                {COLORS.map((c, i) => (
                  <button key={c} type="button" onClick={() => setColor(c)} aria-label={`Color ${i + 1}`} aria-pressed={color === c} className="grid size-8 place-items-center rounded-full text-white" style={{ background: c }}>
                    {color === c && <Check size={16} />}
                  </button>
                ))}
              </div>
            </fieldset>
          </Form>
        </div>
      </div>
    </Modal>
  );
}

export function FileButton({ label, accept, onFile }: { label: string; accept: string; onFile: (file: File) => Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  const { toast } = useUi();
  return (
    <label className="btn-soft cursor-pointer focus-within:outline-2">
      <Upload size={16} aria-hidden="true" /> {busy ? "Reading..." : label}
      <input
        type="file" accept={accept} className="sr-only" disabled={busy}
        onChange={async (e) => {
          const input = e.currentTarget;
          const file = input.files?.[0];
          if (!file) return;
          setBusy(true);
          try { await onFile(file); } catch (err) { toast(errorText(err), true); } finally { setBusy(false); input.value = ""; }
        }}
      />
    </label>
  );
}

export function NoteForm({ note, subjectId, onClose }: { note?: Note; subjectId?: string; onClose: () => void }) {
  const { uid, subjects } = useData();
  const { run, toast, confirm } = useUi();
  const [title, setTitle] = useState(note?.title ?? "");
  const [subject, setSubject] = useState(note?.subjectId ?? subjectId ?? subjects[0]?.id ?? "");
  const [topic, setTopic] = useState(note?.topic ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const dirty = title !== (note?.title ?? "") || content !== (note?.content ?? "");

  async function close() {
    if (!dirty || (await confirm("Discard your unsaved changes?"))) onClose();
  }

  function insert(before: string, after = "") {
    const el = area.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b } = el;
    setContent(content.slice(0, a) + before + content.slice(a, b) + after + content.slice(b));
    el.focus();
  }

  async function onSave() {
    if (!subject) return toast("Add a subject first.", true);
    if (!title.trim() || !content.trim()) return toast("A note needs a title and content.", true);
    if (content.length > 100_000) return toast("This note is over 100,000 characters. Split it into two notes.", true);
    const ok = await run(async () => {
      const attachment = file && file.size <= MAX_ATTACHMENT_BYTES
        ? { attachmentId: await saveAttachment(uid, file), attachmentName: file.name }
        : {};
      await save(uid, "notes", { subjectId: subject, title: title.trim().slice(0, 120), topic: topic.trim() || "General", content, ...attachment }, note?.id);
      if (attachment.attachmentId && note?.attachmentId) await remove(uid, "attachments", note.attachmentId);
    }, "Note saved");
    if (ok) onClose();
  }

  return (
    <Modal title={note ? "Edit note" : "Add note"} onClose={close}>
      <Form onSave={onSave} submit="Save note">
        <Field label="Title"><input className="field" value={title} maxLength={120} required onChange={(e) => setTitle(e.target.value)} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Subject">
            <select className="field" value={subject} required onChange={(e) => setSubject(e.target.value)}>
              {!subjects.length && <option value="">Add a subject first</option>}
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Topic"><input className="field" value={topic} maxLength={60} placeholder="General" onChange={(e) => setTopic(e.target.value)} /></Field>
        </div>
        <div>
          <div className="row mb-2">
            <button type="button" className="btn-soft" onClick={() => insert("## ")} aria-label="Heading"><Heading2 size={16} /></button>
            <button type="button" className="btn-soft" onClick={() => insert("**", "**")} aria-label="Bold"><Bold size={16} /></button>
            <button type="button" className="btn-soft" onClick={() => insert("\n- ")} aria-label="Bullet list"><List size={16} /></button>
            <button type="button" className="btn-soft" onClick={() => setPreview(!preview)}>{preview ? "Edit" : "Preview"}</button>
            <FileButton
              label="Import file" accept=".txt,.md,.markdown,.pdf"
              onFile={async (f) => {
                const text = await readTextFile(f);
                setContent((c) => (c ? `${c}\n\n${text}` : text));
                setTitle((t) => t || f.name.replace(/\.[^.]+$/, "").slice(0, 120));
                setFile(f);
                if (f.size > MAX_ATTACHMENT_BYTES) toast("Text imported. The original file is over 700 KB, so it will not be kept.");
              }}
            />
          </div>
          {preview ? (
            <div className="markdown field min-h-56"><ReactMarkdown>{content || "Nothing to preview."}</ReactMarkdown></div>
          ) : (
            <textarea ref={area} className="field min-h-56" aria-label="Note content" placeholder="Markdown is supported." value={content} onChange={(e) => setContent(e.target.value)} />
          )}
          {(file?.name ?? note?.attachmentName) && <p className="muted mt-1">File: {file?.name ?? note?.attachmentName}</p>}
        </div>
      </Form>
    </Modal>
  );
}

/** Confirmed deletion of subjects (with everything inside them), notes, quizzes or sessions. */
export function useDelete() {
  const { uid, notes, quizzes, sessions } = useData();
  const { confirm, run } = useUi();
  return async function destroy(name: CollectionName, id: string, label: string): Promise<boolean> {
    const extra = name === "subjects" ? " Its notes, quizzes and review history are deleted too." : "";
    if (!(await confirm(`Delete "${label}"?${extra} This cannot be undone.`))) return false;
    const items: [CollectionName, string][] = [];
    const addAttachment = (n: Note) => { if (n.attachmentId) items.push(["attachments", n.attachmentId]); };
    if (name === "subjects") {
      notes.filter((n) => n.subjectId === id).forEach((n) => { items.push(["notes", n.id]); addAttachment(n); });
      quizzes.filter((q) => q.subjectId === id).forEach((q) => items.push(["quizzes", q.id]));
      sessions.filter((s) => s.subjectId === id).forEach((s) => items.push(["sessions", s.id]));
    }
    if (name === "notes") notes.filter((n) => n.id === id).forEach(addAttachment);
    items.push([name, id]);
    return run(() => removeMany(uid, items), "Deleted");
  };
}
