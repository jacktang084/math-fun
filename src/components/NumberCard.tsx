import { motion } from 'framer-motion';

interface NumberCardProps {
  number: number;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  selected?: boolean;
  disabled?: boolean;
  showDots?: boolean;
}

const fruits = ['🍎', '🍊', '🍋', '🍇', '🍓', '🍑', '🍒', '🥝', '🍌', '🫐'];

export default function NumberCard({
  number,
  size = 'md',
  onClick,
  selected = false,
  disabled = false,
  showDots = false,
}: NumberCardProps) {
  const sizeClasses = {
    sm: 'w-16 h-20 text-xl',
    md: 'w-20 h-28 text-2xl',
    lg: 'w-28 h-36 text-4xl',
  };

  const dotCount = showDots ? Math.min(number, 20) : 0;
  const dots = showDots
    ? Array.from({ length: dotCount }, (_, i) => fruits[i % fruits.length])
    : [];

  return (
    <motion.button
      whileHover={!disabled ? { scale: 1.1, y: -4 } : undefined}
      whileTap={!disabled ? { scale: 0.9 } : undefined}
      onClick={disabled ? undefined : onClick}
      animate={
        selected
          ? { scale: [1, 1.15, 1], transition: { repeat: Infinity, duration: 1.5 } }
          : { scale: 1 }
      }
      className={`
        ${sizeClasses[size]}
        rounded-2xl flex flex-col items-center justify-center
        font-extrabold shadow-lg border-2 cursor-pointer select-none
        transition-colors min-h-[48px] min-w-[48px]
        ${selected
          ? 'bg-kid-accent border-kid-orange text-kid-text shadow-kid-accent/50'
          : disabled
            ? 'bg-gray-100 border-gray-200 text-gray-300'
            : 'bg-white border-kid-blue/30 text-kid-text hover:border-kid-blue'
        }
      `}
    >
      <span>{number}</span>
      {showDots && dots.length > 0 && (
        <div className="flex flex-wrap justify-center gap-0.5 mt-1">
          {dots.map((f, i) => (
            <span key={i} className="text-xs leading-none">{f}</span>
          ))}
        </div>
      )}
    </motion.button>
  );
}
