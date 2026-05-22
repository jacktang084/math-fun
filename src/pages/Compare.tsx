import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import VoiceButton from '../components/VoiceButton';
import RewardEffect from '../components/RewardEffect';
import ProgressBar from '../components/ProgressBar';
import { useSpeech } from '../hooks/useSpeech';
import { useProgressStore } from '../stores/progressStore';
import { useWrongAnswerStore } from '../stores/wrongAnswerStore';
import { genComparison, randInt } from '../utils/math';

type Mode = 'choose' | 'sort';

export default function Compare() {
  const navigate = useNavigate();
  const { speak } = useSpeech();
  const addResult = useProgressStore((s) => s.addResult);
  const addStar = useProgressStore((s) => s.addStar);
  const addWrong = useWrongAnswerStore((s) => s.addWrongAnswer);

  const [mode, setMode] = useState<Mode>('choose');
  const [qa, setQa] = useState({ a: 5, b: 3, answer: '>' as '>' | '<' | '=' });
  const [selected, setSelected] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [score, setScore] = useState(0);
  const [total, setTotal] = useState(0);
  const [showReward, setShowReward] = useState(false);

  // Sort mode
  const [sortNums, setSortNums] = useState<number[]>([]);
  const [sortedNums, setSortedNums] = useState<number[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const newChooseQ = useCallback(() => {
    const q = genComparison();
    setQa(q);
    setSelected(null);
    setFeedback(null);
    speak(`${q.a} 和 ${q.b} 比大小`);
  }, [speak]);

  const newSortQ = useCallback(() => {
    const count = randInt(3, 5);
    const nums: number[] = [];
    while (nums.length < count) {
      const n = randInt(1, 100);
      if (!nums.includes(n)) nums.push(n);
    }
    setSortNums(nums);
    setSortedNums([...nums].sort((a, b) => a - b));
    setSelectedIdx(null);
    setFeedback(null);
    speak('把数字从小到大排好队吧');
  }, [speak]);

  useEffect(() => {
    if (mode === 'choose') newChooseQ();
    else newSortQ();
  }, [mode]);

  const handleChoose = (sym: string) => {
    if (feedback !== null) return;
    const correct = sym === qa.answer;
    setSelected(sym);
    setFeedback(correct ? 'correct' : 'wrong');
    setTotal((t) => t + 1);
    if (correct) {
      addResult('compare', true);
      setScore((s) => s + 1);
      speak(sym === '>' ? `${qa.a} 大于 ${qa.b}` : sym === '<' ? `${qa.a} 小于 ${qa.b}` : `${qa.a} 等于 ${qa.b}`);
      if ((score + 1) % 5 === 0) { setShowReward(true); addStar('compare'); }
      setTimeout(() => newChooseQ(), 1500);
    } else {
      addResult('compare', false);
      speak('再试试吧');
      setTimeout(() => { setSelected(null); setFeedback(null); }, 800);
    }
  };

  const skipChoose = () => {
    addWrong({ module: 'compare', question: `${qa.a} __ ${qa.b}`, wrongAnswer: '跳过', correctAnswer: qa.answer });
    addResult('compare', false);
    setTotal((t) => t + 1);
    newChooseQ();
  };

  // Sort: tap-to-swap
  const handleSortTap = (idx: number) => {
    if (feedback === 'correct') return;
    if (selectedIdx === null) {
      setSelectedIdx(idx);
    } else if (selectedIdx === idx) {
      setSelectedIdx(null);
    } else {
      // Swap
      const newNums = [...sortNums];
      [newNums[selectedIdx], newNums[idx]] = [newNums[idx], newNums[selectedIdx]];
      setSortNums(newNums);
      setSelectedIdx(null);

      const isSorted = newNums.every((n, i) => n === sortedNums[i]);
      if (isSorted) {
        setFeedback('correct');
        addResult('compare', true);
        setScore((s) => s + 1);
        setTotal((t) => t + 1);
        speak('排对了，真棒！');
        if ((score + 1) % 3 === 0) { setShowReward(true); addStar('compare'); }
        setTimeout(() => newSortQ(), 2000);
      }
    }
  };

  const skipSort = () => {
    addWrong({ module: 'compare', question: `排序: ${sortNums.join(', ')}`, wrongAnswer: '跳过', correctAnswer: sortedNums.join(', ') });
    addResult('compare', false);
    setTotal((t) => t + 1);
    newSortQ();
  };

  return (
    <div className="pb-8">
      <RewardEffect show={showReward} onComplete={() => setShowReward(false)} />

      <div className="flex items-center justify-between mb-4">
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
          onClick={() => navigate('/')}
          className="w-12 h-12 rounded-full bg-white shadow-md flex items-center justify-center text-xl cursor-pointer">
          🏠
        </motion.button>
        <h2 className="text-2xl font-extrabold">比较大小</h2>
        <VoiceButton text="我们来比较数字的大小" />
      </div>

      <div className="flex items-center gap-3 mb-4">
        <span className="text-sm font-bold text-kid-subtle">{score}/{total} 题</span>
        <ProgressBar value={score} max={Math.max(total, 1)} color="bg-kid-orange" />
      </div>

      <div className="flex gap-2 mb-6">
        {(['choose', 'sort'] as const).map((m) => (
          <motion.button key={m} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={() => { setMode(m); setFeedback(null); }}
            className={`flex-1 py-3 rounded-2xl font-bold text-sm cursor-pointer select-none min-h-[48px] transition-colors ${
              mode === m ? 'bg-kid-orange text-white shadow-lg' : 'bg-white text-kid-subtle shadow-sm'
            }`}>
            {m === 'choose' ? '🐊 选符号' : '📊 排排队'}
          </motion.button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {mode === 'choose' && (
          <motion.div key="choose" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="flex items-center justify-center gap-4 mb-8">
              <motion.div key={`a-${qa.a}`} initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }}
                className="w-28 h-36 bg-white rounded-3xl shadow-xl flex items-center justify-center border-4 border-kid-blue/30">
                <span className="text-5xl font-black text-kid-blue">{qa.a}</span>
              </motion.div>

              <motion.div key={`sym-${selected || '?'}`} initial={{ scale: 0 }} animate={{ scale: 1 }}
                className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl font-black ${
                  feedback === 'correct' ? 'bg-kid-green text-white' :
                  feedback === 'wrong' ? 'bg-kid-primary text-white' :
                  'bg-kid-accent text-kid-text'
                }`}>
                {selected || '?'}
              </motion.div>

              <motion.div key={`b-${qa.b}`} initial={{ scale: 0, rotate: 20 }} animate={{ scale: 1, rotate: 0 }}
                className="w-28 h-36 bg-white rounded-3xl shadow-xl flex items-center justify-center border-4 border-kid-primary/30">
                <span className="text-5xl font-black text-kid-primary">{qa.b}</span>
              </motion.div>
            </div>

            <motion.div className="text-center mb-6" key={qa.answer} initial={{ scale: 0 }} animate={{ scale: 1 }}>
              <span className="text-7xl">{qa.answer === '>' ? '🐊' : qa.answer === '<' ? '🐊' : '🤝'}</span>
              <p className="text-sm text-kid-subtle mt-1">
                {qa.answer === '>' ? '鳄鱼要吃大的那边！' : qa.answer === '<' ? '鳄鱼要吃大的那边！' : '两个数一样大！'}
              </p>
            </motion.div>

            <div className="flex gap-4 justify-center">
              {(['>', '=', '<'] as const).map((sym) => (
                <motion.button key={sym} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.85 }}
                  onClick={() => handleChoose(sym)}
                  disabled={feedback === 'correct'}
                  className={`w-20 h-20 rounded-3xl text-4xl font-black shadow-lg cursor-pointer select-none transition-colors ${
                    selected === sym
                      ? feedback === 'correct' ? 'bg-kid-green text-white' : 'bg-kid-primary text-white'
                      : 'bg-white text-kid-text hover:bg-kid-accent'
                  }`}>
                  {sym}
                </motion.button>
              ))}
            </div>

            <div className="flex justify-center mt-4">
              {feedback === 'correct' ? (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                  className="text-2xl font-bold text-kid-green">⭐ 答对了！⭐</motion.div>
              ) : feedback === 'wrong' ? (
                <div className="text-center">
                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                    className="text-lg font-bold text-kid-primary mb-3">再选一次 💪</motion.div>
                  <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                    onClick={skipChoose}
                    className="px-6 py-2.5 bg-gray-100 text-kid-subtle rounded-2xl font-bold text-sm cursor-pointer hover:bg-gray-200">
                    跳过 ⏭
                  </motion.button>
                </div>
              ) : null}
            </div>
          </motion.div>
        )}

        {mode === 'sort' && (
          <motion.div key="sort" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <p className="text-center text-sm text-kid-subtle mb-4">
              点击两张卡片交换位置，排好队
            </p>

            <div className="flex flex-wrap gap-3 justify-center mb-6">
              {sortNums.map((n, idx) => (
                <motion.button
                  key={`${n}-${idx}`}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleSortTap(idx)}
                  className={`w-16 h-20 rounded-2xl flex items-center justify-center text-xl font-extrabold shadow-md cursor-pointer select-none transition-colors min-h-[48px] ${
                    selectedIdx === idx
                      ? 'bg-kid-accent border-2 border-kid-orange scale-110'
                      : 'bg-white text-kid-text'
                  }`}>
                  {n}
                </motion.button>
              ))}
            </div>

            <div className="flex justify-center gap-2 flex-wrap">
              {sortedNums.map((_n, i) => (
                <div key={i} className="w-10 h-10 rounded-xl bg-kid-green/10 flex items-center justify-center text-xs font-bold text-kid-green">
                  {i + 1}
                </div>
              ))}
            </div>
            <p className="text-center text-xs text-kid-subtle mt-2">↑ 目标：从小到大 ↑</p>

            {feedback === 'correct' ? (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                className="text-center mt-6 text-2xl font-bold text-kid-green">⭐ 排对了！⭐</motion.div>
            ) : (
              <div className="flex justify-center mt-4">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                  onClick={skipSort}
                  className="px-6 py-2.5 bg-gray-100 text-kid-subtle rounded-2xl font-bold text-sm cursor-pointer hover:bg-gray-200">
                  跳过 ⏭
                </motion.button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
