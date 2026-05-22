import { motion } from 'framer-motion';
import type { ReactNode, ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

const variants = {
  primary: 'bg-kid-primary text-white shadow-lg shadow-kid-primary/30',
  secondary: 'bg-kid-secondary text-white shadow-lg shadow-kid-secondary/30',
  ghost: 'bg-white/80 text-kid-text shadow-sm',
};

const sizes = {
  sm: 'px-4 py-2 text-sm rounded-2xl',
  md: 'px-6 py-3 text-base rounded-2xl',
  lg: 'px-8 py-4 text-xl rounded-3xl',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: ButtonProps) {
  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.92 }}
      className={`${variants[variant]} ${sizes[size]} font-bold cursor-pointer select-none min-h-[48px] inline-flex items-center justify-center transition-colors ${className}`}
      {...(props as any)}
    >
      {children}
    </motion.button>
  );
}
