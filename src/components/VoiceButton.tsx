import { motion } from 'framer-motion';
import { useSpeech } from '../hooks/useSpeech';

interface VoiceButtonProps {
  text: string;
  className?: string;
}

export default function VoiceButton({ text, className = '' }: VoiceButtonProps) {
  const { speak } = useSpeech();

  return (
    <motion.button
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      onClick={() => speak(text)}
      className={`w-12 h-12 rounded-full bg-kid-accent shadow-lg flex items-center justify-center text-2xl cursor-pointer select-none min-h-[48px] min-w-[48px] ${className}`}
      aria-label="朗读"
    >
      🔊
    </motion.button>
  );
}
