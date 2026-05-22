import { useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';

interface NumberLineProps {
  min?: number;
  max?: number;
  value?: number;
  onChange?: (value: number) => void;
  className?: string;
}

export default function NumberLine({
  min = 0,
  max = 100,
  value = 0,
  onChange,
  className = '',
}: NumberLineProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const getValueFromPosition = useCallback(
    (clientX: number) => {
      if (!trackRef.current) return value;
      const rect = trackRef.current.getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      return Math.round(min + pct * (max - min));
    },
    [min, max, value]
  );

  const handlePointerDown = (e: React.PointerEvent) => {
    setDragging(true);
    const newVal = getValueFromPosition(e.clientX);
    onChange?.(newVal);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const newVal = getValueFromPosition(e.clientX);
    onChange?.(newVal);
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const pct = ((value - min) / (max - min)) * 100;

  // Generate tick marks
  const tickInterval = max <= 20 ? 1 : max <= 50 ? 5 : 10;
  const ticks: number[] = [];
  for (let i = min; i <= max; i += tickInterval) {
    ticks.push(i);
  }

  return (
    <div
      className={`relative select-none touch-none ${className}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      {/* Track */}
      <div
        ref={trackRef}
        className="relative h-8 bg-gradient-to-r from-kid-blue/20 via-kid-green/20 to-kid-primary/20 rounded-full cursor-pointer border-2 border-kid-blue/30"
      >
        {/* Filled portion */}
        <div
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-kid-blue to-kid-secondary rounded-full opacity-40 transition-all"
          style={{ width: `${pct}%` }}
        />
        {/* Tick marks */}
        {ticks.map((t) => {
          const tickPct = ((t - min) / (max - min)) * 100;
          return (
            <div
              key={t}
              className="absolute top-full mt-1 w-0.5 h-2 bg-kid-subtle/30 rounded"
              style={{ left: `${tickPct}%`, transform: 'translateX(-50%)' }}
            />
          );
        })}
      </div>

      {/* Thumb */}
      <motion.div
        className="absolute top-1/2 -translate-y-1/2 w-12 h-12 bg-kid-primary rounded-full shadow-xl border-4 border-white cursor-grab flex items-center justify-center text-white font-extrabold text-sm"
        style={{ left: `calc(${pct}% - 24px)` }}
        animate={{ scale: dragging ? 1.2 : 1 }}
        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      >
        {value}
      </motion.div>

      {/* Labels */}
      <div className="flex justify-between mt-4 text-xs text-kid-subtle font-medium">
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}
