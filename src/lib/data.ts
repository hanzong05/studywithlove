import { Bytes, collection, deleteDoc, doc, getDoc, onSnapshot, setDoc, writeBatch } from "firebase/firestore";
import { db } from "./firebase";

// All user data lives under users/{uid}/..., and firestore.rules restricts it to that user.
export type CollectionName = "subjects" | "notes" | "quizzes" | "sessions" | "attachments" | "meta";

export const MAX_ATTACHMENT_BYTES = 700_000; // a Firestore document is capped at 1 MiB

function requireDb() {
  if (!db) throw new Error("Firebase is not configured.");
  return db;
}

const col = (uid: string, name: CollectionName) => collection(requireDb(), "users", uid, name);
const ref = (uid: string, name: CollectionName, id: string) => doc(requireDb(), "users", uid, name, id);

const millis = (v: unknown): number =>
  typeof v === "number" ? v : ((v as { toMillis?: () => number })?.toMillis?.() ?? 0);

export function watch<T>(uid: string, name: CollectionName, onData: (rows: T[]) => void, onError: (e: Error) => void) {
  return onSnapshot(
    col(uid, name),
    (snap) =>
      onData(
        snap.docs
          .map((d) => {
            const data = d.data();
            return { ...data, id: d.id, createdAt: millis(data.createdAt), updatedAt: millis(data.updatedAt) };
          })
          .sort((a, b) => b.createdAt - a.createdAt) as T[],
      ),
    onError,
  );
}

/** Creates (no id) or merges into (with id) a document, and returns its id. */
export async function save(uid: string, name: CollectionName, data: object, id?: string): Promise<string> {
  const target = id ? ref(uid, name, id) : doc(col(uid, name));
  const now = Date.now();
  await setDoc(target, { ...data, updatedAt: now, ...(id ? {} : { createdAt: now }) }, { merge: true });
  return target.id;
}

export const remove = (uid: string, name: CollectionName, id: string) => deleteDoc(ref(uid, name, id));

export async function removeMany(uid: string, items: [CollectionName, string][]) {
  // A batch holds at most 500 writes.
  for (let i = 0; i < items.length; i += 400) {
    const batch = writeBatch(requireDb());
    items.slice(i, i + 400).forEach(([name, id]) => batch.delete(ref(uid, name, id)));
    await batch.commit();
  }
}

export async function saveAttachment(uid: string, file: File): Promise<string> {
  const data = Bytes.fromUint8Array(new Uint8Array(await file.arrayBuffer()));
  return save(uid, "attachments", { name: file.name, type: file.type, data });
}

export async function loadAttachment(uid: string, id: string): Promise<Blob> {
  const snap = await getDoc(ref(uid, "attachments", id));
  if (!snap.exists()) throw new Error("The original file is no longer stored.");
  const { data, type } = snap.data() as { data: Bytes; type: string };
  return new Blob([data.toUint8Array() as BlobPart], { type });
}
