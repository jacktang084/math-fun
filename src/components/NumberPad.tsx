import { motion } from 'framer-motion';

interface NumberPadProps {
  onInput: (value: string) => void;
  onDelete: () => void;
  onConfirm: () => void;
  onSkip?: () => void;
  value: string;
  showSkip?: boolean;
}

export default function NumberPad({
  onInput,
  onDelete,
  onConfirm,
  onSkip,
  value,
  showSkip = true,
}: NumberPadProps) {
  const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

  return (
    <div>
      {/* Number grid */}
      <div className="grid grid-cols-5 gap-2">
        {nums.map((n) => (
          <motion.button
            key={n}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.85 }}
            onClick={() => onInput(String(n))}
            className="aspect-square bg-white rounded-2xl shadow-md flex items-center justify-center
              text-2xl font-extrabold cursor-pointer select-none min-h-[48px] hover:bg-kid-accent/50
              active:bg-kid-accent transition-colors"
          >
            {n}
          </motion.button>
        ))}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.85 }}
          onClick={onDelete}
          className="aspect-square bg-kid-primary/10 rounded-2xl flex items-center justify-center
            text-lg font-bold cursor-pointer select-none min-h-[48px] text-kid-primary"
        >
          ⌫
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.9 }}
          onClick={onConfirm}
          disabled={!value}
          className="col-span-2 py-4 bg-kid-green text-white rounded-2xl font-extrabold text-lg
            shadow-lg shadow-kid-green/30 cursor-pointer select-none min-h-[48px]
            disabled:opacity-40 disabled:cursor-not-allowed"
        >
          确认 ✓
        </motion.button>
        {showSkip && onSkip && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.9 }}
            onClick={onSkip}
            className="col-span-2 py-4 bg-gray-100 text-kid-subtle rounded-2xl font-bold text-base
              cursor-pointer select-none min-h-[48px] hover:bg-gray-200"
          >
            跳过 ⏭
          </motion.button>
        )}
      </div>
    </div>
  );
}
