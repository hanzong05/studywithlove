import { DIFFICULTIES, type Difficulty, type Question, type QuestionType, type Session } from "./types.ts";

const STOP = new Set(
  ("the and for with that this from are was were have has had its into their there which when than then them they " +
    "will would could should about also been being over under only more most some such each other these those while " +
    "where what your you our can may might one two").split(" "),
);

export type Sentence = { text: string; topic: string };

export function parseNotes(text: string, defaultTopic = "General"): Sentence[] {
  const sentences: Sentence[] = [];
  let topic = defaultTopic;
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#")) {
      topic = line.replace(/^#+\s*/, "") || defaultTopic;
      continue;
    }
    const plain = line.replace(/^(?:[-*+]|\d+\.)\s+/, "").replace(/\*\*|__|`/g, "");
    // Split only after punctuation followed by space, so "3.14" survives.
    for (const part of plain.split(/(?<=[.!?])\s+/)) {
      const s = part.trim();
      if (s.length >= 40 && s.length <= 220) sentences.push({ text: s, topic });
    }
  }
  return sentences;
}

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const newId = () => Math.random().toString(36).slice(2, 10);

export const blankQuestion = (): Question => ({
  id: newId(),
  type: "mcq",
  text: "",
  options: ["", "", "", ""],
  answer: "",
  explanation: "",
  difficulty: "medium",
  topic: "General",
});

const keyTerms = (sentence: string) => [
  ...new Set((sentence.match(/[A-Za-z][A-Za-z-]+/g) ?? []).filter((w) => w.length >= 5 && !STOP.has(w.toLowerCase()))),
];

/**
 * Non-AI generator: blanks one word of a sentence taken from the notes. The answer and the
 * explanation are the source sentence itself, so nothing is invented.
 */
export function clozeQuestions(sentences: Sentence[], count: number, random: () => number = Math.random): Question[] {
  const pool = sentences.map((s) => ({ ...s, terms: keyTerms(s.text) })).filter((s) => s.terms.length > 0);
  const allTerms = [...new Map(pool.flatMap((s) => s.terms).map((t) => [t.toLowerCase(), t])).values()];
  return shuffle(pool, random)
    .slice(0, count)
    .map((s, i) => {
      const term = shuffle(s.terms, random)[0];
      const own = new Set(s.terms.map((t) => t.toLowerCase()));
      const distractors = shuffle(allTerms.filter((t) => !own.has(t.toLowerCase())), random).slice(0, 3);
      const mcq = i % 2 === 0 && distractors.length === 3;
      return {
        id: newId(),
        type: mcq ? "mcq" : "blank",
        // Blank every occurrence so the answer is never visible elsewhere in the prompt.
        text: s.text.replace(new RegExp(`\\b${term}\\b`, "gi"), "_____"),
        options: mcq ? shuffle([term, ...distractors], random) : [],
        answer: term,
        explanation: `From your notes: "${s.text}"`,
        difficulty: "medium",
        topic: s.topic,
      };
    });
}

const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ").replace(/[.!?]+$/, "");

export function isCorrect(given: string, q: Question): boolean {
  const g = normalize(given);
  if (!g) return false;
  const accepted = q.type === "mcq" || q.type === "tf" ? [q.answer] : q.answer.split("|");
  return accepted.some((a) => normalize(a) === g);
}

/** Returns a message when a question cannot be saved, otherwise null. */
export function questionProblem(q: Question): string | null {
  if (!q.text.trim()) return "Question text is empty.";
  if (!q.answer.trim()) return "Correct answer is missing.";
  if (q.type === "mcq") {
    const options = q.options.map(normalize).filter(Boolean);
    if (options.length < 2) return "Add at least 2 options.";
    if (new Set(options).size !== options.length) return "Options must be different.";
    if (!options.includes(normalize(q.answer))) return "The correct answer must be one of the options.";
  }
  if (q.type === "tf" && !["true", "false"].includes(normalize(q.answer))) return "Answer must be True or False.";
  return null;
}

/**
 * Parses imported questions: a JSON array, or text blocks like
 *   Q: ...   A) ...   B) ...   ANSWER: B   EXPLANATION: ...   TOPIC: ...   DIFFICULTY: easy   TYPE: mcq
 */
export function parseQuestions(input: string): Question[] {
  const clean = (q: Partial<Question>): Question => {
    const options = (Array.isArray(q.options) ? q.options : []).map(String).map((o) => o.trim()).filter(Boolean);
    let answer = String(q.answer ?? "").trim();
    const letter = /^[A-Z]$/i.test(answer) ? options[answer.toUpperCase().charCodeAt(0) - 65] : undefined;
    if (letter) answer = letter;
    const types: QuestionType[] = ["mcq", "tf", "identification", "blank", "short"];
    const type =
      q.type && types.includes(q.type)
        ? q.type
        : options.length ? "mcq" : /^(true|false)$/i.test(answer) ? "tf" : /_{3,}/.test(q.text ?? "") ? "blank" : "identification";
    return {
      id: newId(),
      type,
      text: String(q.text ?? "").trim(),
      options: type === "mcq" ? options : [],
      answer,
      explanation: String(q.explanation ?? "").trim(),
      difficulty: DIFFICULTIES.includes(q.difficulty as Difficulty) ? (q.difficulty as Difficulty) : "medium",
      topic: String(q.topic ?? "").trim() || "General",
    };
  };

  if (input.trim().startsWith("[")) return (JSON.parse(input) as Partial<Question>[]).map(clean);

  const found: Partial<Question>[] = [];
  let current: Partial<Question> | null = null;
  for (const raw of input.split("\n")) {
    const line = raw.trim();
    const start = line.match(/^(?:Q\s*[:.)]|\d+[.)])\s*(.+)/i);
    const option = line.match(/^[A-H][.)]\s*(.+)/i);
    const field = line.match(/^(answer|explanation|topic|difficulty|type)\s*:\s*(.*)/i);
    if (start) {
      current = { text: start[1], options: [] };
      found.push(current);
    } else if (!current) continue;
    else if (field) {
      const key = field[1].toLowerCase() as "answer" | "explanation" | "topic" | "difficulty" | "type";
      const value = key === "difficulty" || key === "type" ? field[2].toLowerCase() : field[2];
      Object.assign(current, { [key]: value });
    } else if (option) current.options!.push(option[1]);
    else if (line && !current.options!.length && !current.answer) current.text += " " + line;
  }
  return found.map(clean);
}

/** Questions whose most recent attempt was wrong. Answering correctly later removes them. */
export function mistakes(sessions: Session[]) {
  const latest = new Map<string, { question: Session["answers"][number]["question"]; subjectId: string; correct: boolean }>();
  for (const s of [...sessions].sort((a, b) => a.createdAt - b.createdAt)) {
    for (const a of s.answers) latest.set(a.question.id, a);
  }
  return [...latest.values()].filter((a) => !a.correct);
}
