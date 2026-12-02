"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { CuteHeart } from "@/components/Cute";
import { MyFace } from "./MyFace";

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

type Ui = {
  toast: (message: string, bad?: boolean) => void;
  confirm: (message: string) => Promise<boolean>;
  /** Runs a save/delete, showing a toast for success or failure. Resolves true on success. */
  run: (work: () => Promise<unknown>, success?: string) => Promise<boolean>;
};

const UiContext = createContext<Ui | null>(null);
export const useUi = () => useContext(UiContext)!;

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      aria-label={title}
      className="card m-auto max-h-[90vh] w-[min(40rem,94vw)] overflow-y-auto text-ink backdrop:bg-ink/40"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2>{title} <CuteHeart /></h2>
        <button type="button" className="rounded-full p-1" onClick={onClose} aria-label="Close"><X size={20} /></button>
      </div>
      {children}
    </dialog>
  );
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<{ id: number; message: string; bad: boolean }[]>([]);
  const [ask, setAsk] = useState<{ message: string; done: (ok: boolean) => void } | null>(null);
  const nextId = useRef(0);

  const toast = useCallback((message: string, bad = false) => {
    const id = ++nextId.current;
    setToasts((t) => [...t, { id, message, bad }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), bad ? 8000 : 3000);
  }, []);
  const confirm = useCallback((message: string) => new Promise<boolean>((done) => setAsk({ message, done })), []);
  const run = useCallback(
    async (work: () => Promise<unknown>, success?: string) => {
      try {
        await work();
        if (success) toast(success);
        return true;
      } catch (e) {
        toast(errorText(e), true);
        return false;
      }
    },
    [toast],
  );
  const answer = (ok: boolean) => { ask?.done(ok); setAsk(null); };

  return (
    <UiContext.Provider value={{ toast, confirm, run }}>
      {children}
      {ask && (
        <Modal title="Please confirm" onClose={() => answer(false)}>
          <p className="mb-4">{ask.message}</p>
          <div className="row justify-end">
            <button className="btn-soft" onClick={() => answer(false)}>Cancel</button>
            <button className="btn" onClick={() => answer(true)}>Yes, continue</button>
          </div>
        </Modal>
      )}
      <div className="fixed right-4 bottom-20 z-50 flex flex-col gap-2 lg:bottom-4" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role={t.bad ? "alert" : "status"} className={`rounded-2xl px-4 py-3 text-sm font-bold shadow-lg ${t.bad ? "bg-red-700 text-white" : "bg-ink text-white"}`}>
            {t.message}
          </div>
        ))}
      </div>
    </UiContext.Provider>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 text-center">
      <MyFace size={90} winking />
      <h2>{title} <CuteHeart /></h2>
      {children}
    </div>
  );
}

export function Skeleton() {
  return (
    <div className="stack animate-pulse motion-reduce:animate-none" aria-label="Loading" role="status">
      <div className="h-32 rounded-3xl bg-soft" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-20 rounded-3xl bg-soft" />)}
      </div>
      <div className="grid-cards">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="card">
            <div className="mb-3 h-5 w-2/3 rounded-full bg-soft" />
            <div className="mb-3 h-3 w-1/2 rounded-full bg-soft" />
            <div className="h-2 rounded-full bg-soft" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Header({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1>{title}</h1>
      <div className="row">{children}</div>
    </div>
  );
}

/** A form whose submit button is disabled while saving. */
export function Form({ onSave, submit, children }: { onSave: () => Promise<unknown>; submit: string; children: ReactNode }) {
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try { await onSave(); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={onSubmit} className="stack">
      {children}
      <button className="btn self-end" type="submit" disabled={busy}>{busy ? "Saving..." : submit}</button>
    </form>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="label">{label}</span>{children}</label>;
}
