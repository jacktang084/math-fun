import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useProgressStore } from '../stores/progressStore';

const modules = [
  { path: '/numbers', label: '识数认数', icon: '🔢', color: 'from-kid-primary to-red-300', desc: '认识1-100的数字' },
  { path: '/compare', label: '比较大小', icon: '🐊', color: 'from-kid-orange to-yellow-400', desc: '比比谁更大' },
  { path: '/odd-even', label: '单双数', icon: '👫', color: 'from-kid-purple to-purple-300', desc: '认识单数和双数' },
  { path: '/arithmetic', label: '加减法', icon: '➕', color: 'from-kid-green to-green-300', desc: '凑十法、借十法' },
  { path: '/clock-money', label: '钟表与钱币', icon: '🕐', color: 'from-kid-blue to-blue-300', desc: '认识时间和人民币' },
  { path: '/multiplication', label: '乘除法', icon: '✖️', color: 'from-kid-pink to-pink-300', desc: '九九乘法表' },
  { path: '/sudoku', label: '数独', icon: '🧩', color: 'from-kid-secondary to-teal-300', desc: '6宫格·9宫格' },
  { path: '/exam', label: '模拟考试', icon: '📝', color: 'from-amber-500 to-amber-300', desc: '检验学习成果' },
  { path: '/wrong-answers', label: '错题本', icon: '📖', color: 'from-slate-500 to-slate-300', desc: '复习错题' },
];

const container = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.06 },
  },
};

const item = {
  hidden: { opacity: 0, y: 30, scale: 0.9 },
  show: { opacity: 1, y: 0, scale: 1 },
};

export default function Home() {
  const navigate = useNavigate();
  const totalStars = useProgressStore((s) => s.totalStars);

  return (
    <div className="pb-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8 pt-4"
      >
        <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-kid-primary via-kid-purple to-kid-secondary mb-2">
          数学乐园
        </h1>
        <p className="text-kid-subtle text-lg">
          幼小衔接 · 快乐学数学
        </p>
        <div className="flex items-center justify-center gap-2 mt-3">
          <span className="text-2xl">⭐</span>
          <span className="text-xl font-bold text-kid-orange">{totalStars}</span>
          <span className="text-kid-subtle text-sm">颗星星</span>
        </div>
      </motion.div>

      {/* Module Cards */}
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 gap-4"
      >
        {modules.map((mod) => (
          <motion.button
            key={mod.path}
            variants={item}
            whileHover={{ scale: 1.05, y: -6 }}
            whileTap={{ scale: 0.92 }}
            onClick={() => navigate(mod.path)}
            className={`bg-gradient-to-br ${mod.color} rounded-3xl p-5 shadow-lg cursor-pointer select-none text-left min-h-[48px] border-2 border-white/50`}
          >
            <div className="text-4xl mb-2">{mod.icon}</div>
            <div className="text-lg font-extrabold text-white drop-shadow-sm">{mod.label}</div>
            <div className="text-sm text-white/80 mt-1">{mod.desc}</div>
          </motion.button>
        ))}
      </motion.div>

      {/* Footer */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="text-center text-kid-subtle text-sm mt-8"
      >
        每天进步一点点 🌱
      </motion.p>
    </div>
  );
}
