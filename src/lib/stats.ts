import type { Session, Subject } from "./types";

export const average = (values: number[]) =>
  values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;

export const day = (ms: number) => new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export const clock = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function summarize(sessions: Session[], subjects: Subject[]) {
  const ordered = [...sessions].sort((a, b) => a.createdAt - b.createdAt);
  const answers = ordered.flatMap((s) => s.answers);
  const bySubject = subjects
    .map((subject) => {
      const own = answers.filter((a) => a.subjectId === subject.id);
      return {
        id: subject.id,
        name: subject.name,
        answered: own.length,
        score: own.length ? Math.round((own.filter((a) => a.correct).length / own.length) * 100) : 0,
      };
    })
    .filter((s) => s.answered > 0)
    .sort((a, b) => b.score - a.score);

  const days = new Map<string, number[]>();
  for (const s of ordered) days.set(day(s.createdAt), [...(days.get(day(s.createdAt)) ?? []), s.score]);

  const correct = answers.filter((a) => a.correct).length;
  const unanswered = answers.filter((a) => !a.given).length;
  return {
    average: average(ordered.map((s) => s.score)),
    best: ordered.length ? Math.max(...ordered.map((s) => s.score)) : 0,
    bySubject,
    timeline: [...days].map(([date, scores]) => ({ date, score: average(scores), reviews: scores.length })),
    split: [
      { name: "Correct", value: correct },
      { name: "Incorrect", value: answers.length - correct - unanswered },
      { name: "Unanswered", value: unanswered },
    ],
  };
}
