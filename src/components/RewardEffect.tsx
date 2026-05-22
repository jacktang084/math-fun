import { useEffect } from 'react';
import confetti from 'canvas-confetti';

interface RewardEffectProps {
  show: boolean;
  onComplete?: () => void;
}

export default function RewardEffect({ show, onComplete }: RewardEffectProps) {
  useEffect(() => {
    if (!show) return;
    const duration = 1500;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.7 },
        colors: ['#FF6B6B', '#4ECDC4', '#FFE66D', '#A78BFA', '#34D399'],
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.7 },
        colors: ['#FF6B6B', '#4ECDC4', '#FFE66D', '#A78BFA', '#34D399'],
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      } else {
        onComplete?.();
      }
    };

    frame();
  }, [show, onComplete]);

  return null;
}
