import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import NumberLine from '../components/NumberLine';
import NumberCard from '../components/NumberCard';
import VoiceButton from '../components/VoiceButton';
import RewardEffect from '../components/RewardEffect';
import ProgressBar from '../components/ProgressBar';
import { useSpeech } from '../hooks/useSpeech';
import { useProgressStore } from '../stores/progressStore';
import { useWrongAnswerStore } from '../stores/wrongAnswerStore';
import { randInt, numberChoices } from '../utils/math';

type Mode = 'explore' | 'find' | 'count' | 'big';

export default function Numbers() {
  const navigate = useNavigate();
  const { speak } = useSpeech();
  const addResult = useProgressStore((s) => s.addResult);
  const addStar = useProgressStore((s) => s.addStar);
  const addWrong = useWrongAnswerStore((s) => s.addWrongAnswer);

  const [mode, setMode] = useState<Mode>('explore');
  const [lineValue, setLineValue] = useState(5);
  const [target, setTarget] = useState(0);
  const [choices, setChoices] = useState<number[]>([]);
  const [countTarget, setCountTarget] = useState(0);
  const [countAnswer, setCountAnswer] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [score, setScore] = useState(0);
  const [total, setTotal] = useState(0);
  const [showReward, setShowReward] = useState(false);
  const [bigNumber, setBigNumber] = useState(100);

  // Generate a new "find number" question
  const newFindQuestion = useCallback(() => {
    const t = randInt(1, 100);
    setTarget(t);
    setChoices(numberChoices(t, 6, 15));
    setFeedback(null);
    speak(`请找到数字 ${t}`);
  }, [speak]);

  // Generate a new "count objects" question
  const newCountQuestion = useCallback(() => {
    const t = randInt(3, 20);
    setCountTarget(t);
    const opts = numberChoices(t, 4, 5);
    setChoices(opts);
    setCountAnswer(null);
    setFeedback(null);
    speak('数一数，这里有多少个水果？');
  }, [speak]);

  // Initialize based on mode
  useEffect(() => {
    if (mode === 'find') newFindQuestion();
    if (mode === 'count') newCountQuestion();
  }, [mode, newFindQuestion, newCountQuestion]);

  const handleFindAnswer = (num: number) => {
    if (feedback !== null) return;
    const correct = num === target;
    setFeedback(correct ? 'correct' : 'wrong');
    addResult('numbers', correct);
    setTotal((t) => t + 1);
    if (correct) {
      setScore((s) => s + 1);
      speak('太棒了！答对了！');
      if ((score + 1) % 5 === 0) {
        setShowReward(true);
        addStar('numbers');
      }
      setTimeout(() => newFindQuestion(), 1500);
    } else {
      speak(`不对哦，这是${num}，请找数字${target}`);
      setTimeout(() => setFeedback(null), 800);
    }
  };

  const skipFind = () => {
    addWrong({ module: 'numbers', question: `找数字 ${target}`, wrongAnswer: '跳过', correctAnswer: String(target) });
    addResult('numbers', false);
    setTotal((t) => t + 1);
    newFindQuestion();
  };

  const handleCountAnswer = (num: number) => {
    if (countAnswer !== null) return;
    const correct = num === countTarget;
    setCountAnswer(num);
    setFeedback(correct ? 'correct' : 'wrong');
    addResult('numbers', correct);
    setTotal((t) => t + 1);
    if (correct) {
      setScore((s) => s + 1);
      speak(`对的，就是${countTarget}个！`);
      if ((score + 1) % 5 === 0) {
        setShowReward(true);
        addStar('numbers');
      }
      setTimeout(() => newCountQuestion(), 2000);
    } else {
      speak(`再数一数，不是${num}个哦，再试一次`);
      setTimeout(() => setCountAnswer(null), 500);
    }
  };

  const skipCount = () => {
    addWrong({ module: 'numbers', question: `数水果: 共 ${countTarget} 个`, wrongAnswer: '跳过', correctAnswer: String(countTarget) });
    addResult('numbers', false);
    setTotal((t) => t + 1);
    newCountQuestion();
  };

  const handleLineChange = (val: number) => {
    setLineValue(val);
    speak(`${val}`);
  };

  return (
    <div className="pb-8">
      <RewardEffect show={showReward} onComplete={() => setShowReward(false)} />

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => navigate('/')}
          className="w-12 h-12 rounded-full bg-white shadow-md flex items-center justify-center text-xl cursor-pointer"
        >
          🏠
        </motion.button>
        <h2 className="text-2xl font-extrabold text-kid-text">识数认数</h2>
        <VoiceButton text="我们来认识数字吧" />
      </div>

      {/* Score */}
      <div className="flex items-center gap-3 mb-4">
        <span className="text-sm font-bold text-kid-subtle">
          {score}/{total} 题
        </span>
        <ProgressBar value={score} max={Math.max(total, 1)} color="bg-kid-primary" />
      </div>

      {/* Mode Selector */}
      <div className="flex gap-2 mb-6">
        {([
          ['explore', '🔍', '探索'],
          ['find', '🎯', '找数字'],
          ['count', '🧮', '数一数'],
          ['big', '🚀', '100+'],
        ] as const).map(([m, icon, label]) => (
          <motion.button
            key={m}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => { setMode(m as Mode); setFeedback(null); }}
            className={`flex-1 py-3 rounded-2xl font-bold text-sm flex flex-col items-center gap-1 cursor-pointer select-none min-h-[48px] transition-colors ${
              mode === m
                ? 'bg-kid-primary text-white shadow-lg'
                : 'bg-white text-kid-subtle shadow-sm'
            }`}
          >
            <span className="text-lg">{icon}</span>
            <span>{label}</span>
          </motion.button>
        ))}
      </div>

      {/* Mode Content */}
      <AnimatePresence mode="wait">
        {/* Explore Mode: Number Line + Cards */}
        {mode === 'explore' && (
          <motion.div
            key="explore"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <div className="bg-white rounded-3xl p-6 shadow-md mb-6">
              <p className="text-sm text-kid-subtle mb-4 text-center">
                拖动下面的滑块，探索不同的数字
              </p>
              <NumberLine min={1} max={100} value={lineValue} onChange={handleLineChange} />
            </div>

            {/* Current Number Display */}
            <motion.div
              key={lineValue}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-center mb-6"
            >
              <div className="text-8xl font-black text-transparent bg-clip-text bg-gradient-to-br from-kid-primary to-kid-orange">
                {lineValue}
              </div>
              <div className="flex items-center justify-center gap-2 mt-2">
                <span className="text-lg text-kid-subtle">
                  {lineValue % 2 === 0 ? '双数（偶数）' : '单数（奇数）'}
                </span>
                <VoiceButton text={`数字 ${lineValue}`} />
              </div>
              {/* Dots visualization */}
              <div className="flex flex-wrap justify-center gap-1 mt-4 max-w-xs mx-auto">
                {Array.from({ length: Math.min(lineValue, 40) }, (_, i) => (
                  <motion.span
                    key={i}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: i * 0.02 }}
                    className="text-lg"
                  >
                    {i % 2 === 0 ? '🔴' : '🔵'}
                  </motion.span>
                ))}
                {lineValue > 40 && (
                  <span className="text-sm text-kid-subtle">...还有 {lineValue - 40} 个</span>
                )}
              </div>
            </motion.div>

            {/* Number grid quick jump */}
            <div className="bg-white rounded-3xl p-4 shadow-md">
              <p className="text-sm text-kid-subtle mb-3 text-center">快速跳转</p>
              <div className="grid grid-cols-10 gap-1.5">
                {Array.from({ length: 50 }, (_, i) => i + 1).map((n) => (
                  <motion.button
                    key={n}
                    whileHover={{ scale: 1.3 }}
                    whileTap={{ scale: 0.8 }}
                    onClick={() => { setLineValue(n); speak(`${n}`); }}
                    className={`aspect-square rounded-lg text-xs font-bold cursor-pointer select-none min-w-[28px] min-h-[28px] transition-colors ${
                      lineValue === n
                        ? 'bg-kid-primary text-white shadow-md'
                        : n % 2 === 0
                          ? 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                          : 'bg-pink-50 text-pink-600 hover:bg-pink-100'
                    }`}
                  >
                    {n}
                  </motion.button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* Find Number Mode */}
        {mode === 'find' && (
          <motion.div
            key="find"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <div className="text-center mb-6">
              <motion.p
                key={target}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="text-2xl font-bold text-kid-text mb-2"
              >
                请找出数字
              </motion.p>
              <motion.div
                key={`big-${target}`}
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-kid-primary to-kid-orange inline-block"
              >
                {target}
              </motion.div>
              <div className="mt-2">
                <VoiceButton text={`请找到数字 ${target}`} />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {choices.map((n) => (
                <motion.div
                  key={n}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <NumberCard
                    number={n}
                    size="lg"
                    onClick={() => feedback === null && handleFindAnswer(n)}
                    selected={feedback === 'correct' && n === target}
                    disabled={feedback === 'correct'}
                    showDots
                  />
                </motion.div>
              ))}
            </div>

            <div className="flex justify-center mt-4">
              {feedback === 'correct' && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                  className="text-2xl font-bold text-kid-green">⭐ 太棒了！⭐</motion.div>
              )}
              {feedback === 'wrong' && (
                <div className="text-center">
                  <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                    className="text-lg font-bold text-kid-primary mb-3">再试一次！💪</motion.div>
                  <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                    onClick={skipFind}
                    className="px-6 py-2.5 bg-gray-100 text-kid-subtle rounded-2xl font-bold text-sm cursor-pointer hover:bg-gray-200">
                    跳过 ⏭
                  </motion.button>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Count Objects Mode */}
        {mode === 'count' && (
          <motion.div
            key="count"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <div className="bg-white rounded-3xl p-6 shadow-md mb-6">
              <p className="text-center text-lg font-bold text-kid-text mb-4">
                数一数，这里有多少个水果？
              </p>
              <div className="flex flex-wrap justify-center gap-2 min-h-[80px] p-4 bg-kid-bg rounded-2xl">
                {Array.from({ length: countTarget }, (_, i) => (
                  <motion.span
                    key={i}
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="text-3xl"
                  >
                    {['🍎', '🍊', '🍋', '🍇', '🍓', '🍑', '🍒', '🥝', '🍌', '🫐'][i % 10]}
                  </motion.span>
                ))}
              </div>
            </div>

            <p className="text-center text-kid-subtle mb-4">有几个？点一点</p>
            <div className="grid grid-cols-2 gap-3">
              {choices.map((n) => (
                <motion.button
                  key={n}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => countAnswer === null && handleCountAnswer(n)}
                  className={`py-5 rounded-3xl text-2xl font-extrabold shadow-md cursor-pointer select-none min-h-[48px] transition-colors ${
                    countAnswer === n
                      ? countAnswer === countTarget
                        ? 'bg-kid-green text-white'
                        : 'bg-kid-primary text-white'
                      : 'bg-white text-kid-text hover:bg-kid-accent'
                  }`}
                >
                  {n} 个
                </motion.button>
              ))}
            </div>

            {feedback === 'wrong' && countAnswer === null && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                className="text-center mt-4">
                <p className="text-lg font-bold text-kid-primary mb-3">再试一次！</p>
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                  onClick={skipCount}
                  className="px-6 py-2.5 bg-gray-100 text-kid-subtle rounded-2xl font-bold text-sm cursor-pointer hover:bg-gray-200">
                  跳过 ⏭
                </motion.button>
              </motion.div>
            )}
            {feedback === 'correct' && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center mt-6 text-2xl font-bold text-kid-green"
              >
                ⭐ 数对了！{countTarget}个！ ⭐
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Big Numbers Mode */}
        {mode === 'big' && (
          <motion.div
            key="big"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <div className="bg-white rounded-3xl p-6 shadow-md mb-6 text-center">
              <p className="text-lg font-bold text-kid-text mb-4">
                100以上的数字世界 🚀
              </p>
              <p className="text-sm text-kid-subtle mb-6">
                拖动滑块或者点击数字，看看100以外的世界有多大！
              </p>

              <NumberLine min={1} max={1000} value={bigNumber} onChange={(v) => { setBigNumber(v); speak(`${v}`); }} />

              <motion.div
                key={bigNumber}
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="mt-6"
              >
                <div className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-kid-purple to-kid-secondary">
                  {bigNumber}
                </div>
                <p className="text-kid-subtle mt-2">
                  {bigNumber <= 100
                    ? '还在100以内'
                    : bigNumber <= 200
                      ? '进入100以上的世界了！'
                      : bigNumber <= 500
                        ? '越来越大了！'
                        : bigNumber <= 999
                          ? '快要到1000了！'
                          : '这就是1000！'}
                </p>
                <VoiceButton text={`${bigNumber}`} className="mx-auto mt-2" />
              </motion.div>

              {/* Quick jump buttons */}
              <div className="flex flex-wrap gap-2 justify-center mt-6">
                {[100, 150, 200, 300, 500, 800, 1000].map((n) => (
                  <motion.button
                    key={n}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => { setBigNumber(n); speak(`${n}`); }}
                    className={`px-4 py-2 rounded-2xl font-bold text-sm cursor-pointer select-none min-h-[48px] ${
                      bigNumber === n
                        ? 'bg-kid-purple text-white shadow-md'
                        : 'bg-purple-50 text-kid-purple'
                    }`}
                  >
                    {n}
                  </motion.button>
                ))}
              </div>
            </div>

            <div className="bg-gradient-to-br from-kid-purple/20 to-kid-secondary/20 rounded-3xl p-6 text-center">
              <p className="text-5xl mb-2">🌍</p>
              <p className="text-lg font-bold text-kid-text">数字是无限的！</p>
              <p className="text-sm text-kid-subtle mt-1">
                100、1000、10000……数字可以一直数下去，永远不会结束哦！
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
