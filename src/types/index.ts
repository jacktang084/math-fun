export type Difficulty = 'easy' | 'medium' | 'hard';

export type MathModule =
  | 'numbers'
  | 'compare'
  | 'odd-even'
  | 'arithmetic'
  | 'clock-money'
  | 'multiplication'
  | 'sudoku';

export interface ModuleProgress {
  total: number;
  correct: number;
  stars: number;
  lastPlayed: string | null;
}

export interface WrongAnswer {
  id: string;
  module: MathModule;
  question: string;
  wrongAnswer: string;
  correctAnswer: string;
  timestamp: number;
  correctCount: number; // consecutive correct re-answers
  batchId?: string; // exam batch ID or undefined for practice
}

export interface ExamConfig {
  questionCount: 10 | 20 | 50;
  timeLimit: number | null; // seconds, null = no limit
  modules: MathModule[];
}

export interface ExamResult {
  id: string;
  score: number;
  total: number;
  timeUsed: number;
  timestamp: number;
  wrongAnswers: WrongAnswer[];
  moduleBreakdown: Record<MathModule, { correct: number; total: number }>;
}

export type ArithmeticType = 'basic' | 'make-ten' | 'borrow-ten' | 'chain' | 'mixed';

export type SudokuSize = 6 | 9;

export interface Settings {
  voiceEnabled: boolean;
  voiceRate: number;
  soundEnabled: boolean;
  difficulty: Difficulty;
}
