import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { WrongAnswer, MathModule } from '../types';

interface WrongAnswerState {
  wrongAnswers: WrongAnswer[];
  addWrongAnswer: (item: Omit<WrongAnswer, 'id' | 'timestamp' | 'correctCount'>) => void;
  recordCorrect: (id: string) => void;
  removeWrongAnswer: (id: string) => void;
  clearByModule: (module: MathModule) => void;
}

let idCounter = 0;
const nextId = () => `wa-${Date.now()}-${++idCounter}`;

export const useWrongAnswerStore = create<WrongAnswerState>()(
  persist(
    (set, get) => ({
      wrongAnswers: [],
      addWrongAnswer: (item) => {
        const exists = get().wrongAnswers.find(
          (wa) => wa.question === item.question && wa.module === item.module
        );
        if (exists) return;
        set((state) => ({
          wrongAnswers: [
            ...state.wrongAnswers,
            { ...item, id: nextId(), timestamp: Date.now(), correctCount: 0 },
          ],
        }));
      },
      recordCorrect: (id) => {
        const item = get().wrongAnswers.find((wa) => wa.id === id);
        if (!item) return;
        const newCount = item.correctCount + 1;
        if (newCount >= 3) {
          set((state) => ({
            wrongAnswers: state.wrongAnswers.filter((wa) => wa.id !== id),
          }));
        } else {
          set((state) => ({
            wrongAnswers: state.wrongAnswers.map((wa) =>
              wa.id === id ? { ...wa, correctCount: newCount } : wa
            ),
          }));
        }
      },
      removeWrongAnswer: (id) => {
        set((state) => ({
          wrongAnswers: state.wrongAnswers.filter((wa) => wa.id !== id),
        }));
      },
      clearByModule: (module) => {
        set((state) => ({
          wrongAnswers: state.wrongAnswers.filter((wa) => wa.module !== module),
        }));
      },
    }),
    { name: 'math-fun-wrong-answers' }
  )
);
