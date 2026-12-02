export const COLORS = ["#F58BB8", "#B79BF0", "#7CC4F0", "#7FCDAE", "#F5C26B", "#F59B83"];

export const QUESTION_TYPES = {
  mcq: "Multiple choice",
  tf: "True or false",
  identification: "Identification",
  blank: "Fill in the blank",
  short: "Short answer",
} as const;
export type QuestionType = keyof typeof QUESTION_TYPES;

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export type Mode = "practice" | "exam" | "random" | "mistakes";
export const MODES: Record<Mode, string> = {
  practice: "Practice",
  exam: "Examination",
  random: "Random",
  mistakes: "Mistake review",
};

export type Question = {
  id: string;
  type: QuestionType;
  text: string;
  options: string[];
  /** Correct answer. Alternatives for typed answers are separated by "|". */
  answer: string;
  explanation: string;
  difficulty: Difficulty;
  topic: string;
};

type Base = { id: string; createdAt: number; updatedAt: number };

export type Subject = Base & {
  name: string;
  description: string;
  color: string;
  /** Notes text saved by the earlier version of the app. */
  notes?: string;
};

export type Note = Base & {
  subjectId: string;
  title: string;
  topic: string;
  content: string;
  attachmentId?: string;
  attachmentName?: string;
};

export type Quiz = Base & {
  subjectId: string;
  title: string;
  description: string;
  kind: "quiz" | "exam";
  difficulty: Difficulty;
  timeLimit: number; // minutes, 0 = use default
  questions: Question[];
};

export type Answer = {
  question: Question;
  subjectId: string;
  given: string;
  correct: boolean;
  flagged: boolean;
};

export type Session = Base & {
  title: string;
  subjectId: string; // "" when several subjects are mixed
  mode: Mode;
  total: number;
  correct: number;
  unanswered: number;
  score: number;
  seconds: number;
  answers: Answer[];
};

export type Settings = {
  theme: "pink" | "lavender" | "mint";
  questionCount: number;
  examMinutes: number;
  showTimer: boolean;
  weeklyGoal: number;
};

export const DEFAULT_SETTINGS: Settings = {
  theme: "pink",
  questionCount: 10,
  examMinutes: 20,
  showTimer: true,
  weeklyGoal: 5,
};
