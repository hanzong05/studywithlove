export const MAX_FILE_BYTES = 5_000_000;

/** Reads a TXT, Markdown, JSON or PDF file into plain text, in the browser. */
export async function readTextFile(file: File): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!["txt", "md", "markdown", "json", "pdf"].includes(ext)) throw new Error("Use a TXT, Markdown, JSON or PDF file.");
  if (file.size > MAX_FILE_BYTES) throw new Error("That file is larger than 5 MB.");
  if (ext !== "pdf") return file.text();

  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
  const { text } = await extractText(pdf, { mergePages: true });
  if (!text.trim()) throw new Error("No readable text in this PDF. Scanned images are not supported.");
  return text;
}

export function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
