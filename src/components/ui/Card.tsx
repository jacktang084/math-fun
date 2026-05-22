import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  color?: string;
}

const colorMap: Record<string, string> = {
  red: 'from-red-100 to-red-50 border-red-200',
  blue: 'from-blue-100 to-blue-50 border-blue-200',
  green: 'from-green-100 to-green-50 border-green-200',
  yellow: 'from-yellow-100 to-yellow-50 border-yellow-200',
  purple: 'from-purple-100 to-purple-50 border-purple-200',
  pink: 'from-pink-100 to-pink-50 border-pink-200',
  orange: 'from-orange-100 to-orange-50 border-orange-200',
  teal: 'from-teal-100 to-teal-50 border-teal-200',
};

export default function Card({ children, className = '', onClick, color = 'blue' }: CardProps) {
  const Component = onClick ? motion.button : motion.div;
  const bg = colorMap[color] || colorMap.blue;

  return (
    <Component
      whileHover={onClick ? { scale: 1.03, y: -4 } : undefined}
      whileTap={onClick ? { scale: 0.95 } : undefined}
      onClick={onClick}
      className={`bg-gradient-to-br ${bg} border-2 rounded-3xl p-6 shadow-md min-h-[48px] cursor-pointer select-none ${className}`}
    >
      {children}
    </Component>
  );
}
