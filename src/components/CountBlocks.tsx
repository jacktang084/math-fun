import { motion } from 'framer-motion';

interface CountBlocksProps {
  value: number;
  className?: string;
  animate?: boolean;
}

export default function CountBlocks({ value, className = '', animate = true }: CountBlocksProps) {
  const tens = Math.floor(value / 10);
  const ones = value % 10;

  return (
    <div className={`flex items-end gap-2 justify-center ${className}`}>
      {/* Tens (long bars) */}
      {tens > 0 && (
        <div className="flex flex-col gap-1">
          {Array.from({ length: tens }, (_, i) => (
            <motion.div
              key={`ten-${i}`}
              initial={animate ? { scaleX: 0, opacity: 0 } : undefined}
              animate={animate ? { scaleX: 1, opacity: 1 } : undefined}
              transition={{ delay: i * 0.1 }}
              className="w-24 h-5 bg-kid-blue rounded-md shadow-sm border border-kid-blue/30"
              title="10"
            />
          ))}
        </div>
      )}

      {/* Ones (small cubes) */}
      {ones > 0 && (
        <div className="flex flex-wrap gap-1 max-w-[80px]">
          {Array.from({ length: ones }, (_, i) => (
            <motion.div
              key={`one-${i}`}
              initial={animate ? { scale: 0 } : undefined}
              animate={animate ? { scale: 1 } : undefined}
              transition={{ delay: tens * 0.1 + i * 0.05 }}
              className="w-5 h-5 bg-kid-primary rounded-sm shadow-sm border border-kid-primary/30"
              title="1"
            />
          ))}
        </div>
      )}

      {value === 0 && (
        <span className="text-kid-subtle text-sm">空</span>
      )}
    </div>
  );
}
