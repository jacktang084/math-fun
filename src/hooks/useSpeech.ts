import { useCallback, useRef } from 'react';
import { useSettingsStore } from '../stores/settingsStore';

export function useSpeech() {
  const { voiceEnabled, voiceRate } = useSettingsStore();
  const lastTextRef = useRef('');

  const speak = useCallback(
    (text: string) => {
      if (!voiceEnabled || !('speechSynthesis' in window)) return;
      if (text === lastTextRef.current) return;
      lastTextRef.current = text;

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'zh-CN';
      utterance.rate = voiceRate;
      utterance.pitch = 1.1;
      utterance.volume = 0.9;

      const voices = window.speechSynthesis.getVoices();
      const zhVoice = voices.find(
        (v) => v.lang.startsWith('zh-CN') || v.lang.startsWith('zh-TW') || v.lang.startsWith('zh')
      );
      if (zhVoice) utterance.voice = zhVoice;

      window.speechSynthesis.speak(utterance);
    },
    [voiceEnabled, voiceRate]
  );

  const stop = useCallback(() => {
    window.speechSynthesis.cancel();
  }, []);

  return { speak, stop };
}
