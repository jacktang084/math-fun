import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ExamResult } from '../types';

interface ExamHistoryState {
  history: ExamResult[];
  addResult: (result: ExamResult) => void;
  clearHistory: () => void;
}

let idCounter = 0;
const nextId = () => `exam-${Date.now()}-${++idCounter}`;

export const useExamHistoryStore = create<ExamHistoryState>()(
  persist(
    (set) => ({
      history: [],
      addResult: (result) => {
        set((state) => ({
          history: [{ ...result, id: nextId() }, ...state.history].slice(0, 50),
        }));
      },
      clearHistory: () => set({ history: [] }),
    }),
    { name: 'math-fun-exam-history' }
  )
);
