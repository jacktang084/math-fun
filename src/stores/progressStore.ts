import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { MathModule, ModuleProgress } from '../types';

type ProgressMap = Record<MathModule, ModuleProgress>;

interface ProgressState {
  progress: ProgressMap;
  totalStars: number;
  addResult: (module: MathModule, correct: boolean) => void;
  addStar: (module: MathModule) => void;
}

const defaultProgress: ModuleProgress = {
  total: 0,
  correct: 0,
  stars: 0,
  lastPlayed: null,
};

const initial: ProgressMap = {
  numbers: { ...defaultProgress },
  compare: { ...defaultProgress },
  'odd-even': { ...defaultProgress },
  arithmetic: { ...defaultProgress },
  'clock-money': { ...defaultProgress },
  multiplication: { ...defaultProgress },
  sudoku: { ...defaultProgress },
};

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      progress: initial,
      totalStars: 0,
      addResult: (module, correct) => {
        const prev = get().progress[module];
        const updated = {
          ...prev,
          total: prev.total + 1,
          correct: prev.correct + (correct ? 1 : 0),
          lastPlayed: new Date().toISOString(),
        };
        set((state) => ({
          progress: { ...state.progress, [module]: updated },
        }));
      },
      addStar: (module) => {
        const prev = get().progress[module];
        set((state) => ({
          progress: {
            ...state.progress,
            [module]: { ...prev, stars: prev.stars + 1 },
          },
          totalStars: state.totalStars + 1,
        }));
      },
    }),
    { name: 'math-fun-progress' }
  )
);
