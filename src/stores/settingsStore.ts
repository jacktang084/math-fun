import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Settings, Difficulty } from '../types';

interface SettingsState extends Settings {
  setVoiceEnabled: (enabled: boolean) => void;
  setVoiceRate: (rate: number) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setDifficulty: (difficulty: Difficulty) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      voiceEnabled: true,
      voiceRate: 0.9,
      soundEnabled: true,
      difficulty: 'easy',
      setVoiceEnabled: (enabled) => set({ voiceEnabled: enabled }),
      setVoiceRate: (rate) => set({ voiceRate: rate }),
      setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),
      setDifficulty: (difficulty) => set({ difficulty }),
    }),
    { name: 'math-fun-settings' }
  )
);
