import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import VoiceButton from '../components/VoiceButton';
import RewardEffect from '../components/RewardEffect';
import ProgressBar from '../components/ProgressBar';
import NumberPad from '../components/NumberPad';
import { useSpeech } from '../hooks/useSpeech';
import { useProgressStore } from '../stores/progressStore';
import { useWrongAnswerStore } from '../stores/wrongAnswerStore';
import { randInt } from '../utils/math';

type Mode = 'table' | 'visual' | 'quiz' | 'division';

export default function Multiplication() {
  const navigate = useNavigate();
  const { speak } = useSpeech();
  const addResult = useProgressStore((s) => s.addResult);
  const addStar = useProgressStore((s) => s.addStar);
  const addWrong = useWrongAnswerStore((s) => s.addWrongAnswer);

  const [mode, setMode] = useState<Mode>('table');
  const [score, setScore] = useState(0);
  const [total, setTotal] = useState(0);
  const [showReward, setShowReward] = useState(false);

  // Table mode
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);

  // Visual mode
  const [visA, setVisA] = useState(3);
  const [visB, setVisB] = useState(4);

  // Quiz mode
  const [qa, setQa] = useState(0);
  const [qb, setQb] = useState(0);
  const [qAnswer, setQAnswer] = useState(0);
  const [quizInput, setQuizInput] = useState('');
  const [quizFeedback, setQuizFeedback] = useState<'correct' | 'wrong' | null>(null);

  // Division mode
  const [divA, setDivA] = useState(0);
  const [divB, setDivB] = useState(0);
  const [divAnswer, setDivAnswer] = useState(0);
  const [divInput, setDivInput] = useState('');
  const [divFeedback, setDivFeedback] = useState<'correct' | 'wrong' | null>(null);

  const newQuiz = useCallback(() => {
    const a = randInt(1, 9);
    const b = randInt(1, 9);
    setQa(a); setQb(b); setQAnswer(a * b);
    setQuizInput(''); setQuizFeedback(null);
    speak(`${a} 乘 ${b}`);
  }, [speak]);

  const newDivision = useCallback(() => {
    const b = randInt(1, 9);
    const answer = randInt(1, 9);
    const a = b * answer;
    setDivA(a); setDivB(b); setDivAnswer(answer);
    setDivInput(''); setDivFeedback(null);
    speak(`${a} 除以 ${b}`);
  }, [speak]);

  useEffect(() => {
    if (mode === 'quiz') newQuiz();
    if (mode === 'division') newDivision();
  }, [mode]);

  const handleQuizSubmit = () => {
    const n = parseInt(quizInput, 10);
    if (isNaN(n)) return;
    const correct = n === qAnswer;
    setQuizFeedback(correct ? 'correct' : 'wrong');
    setTotal((t) => t + 1);
    if (correct) {
      addResult('multiplication', true);
      setScore((s) => s + 1);
      speak('答对了！');
      if ((score + 1) % 5 === 0) { setShowReward(true); addStar('multiplication'); }
      setTimeout(() => newQuiz(), 1500);
    } else {
      addResult('multiplication', false);
      speak('再试一次');
      setTimeout(() => { setQuizFeedback(null); setQuizInput(''); }, 1500);
    }
  };

  const skipQuiz = () => {
    addWrong({ module: 'multiplication', question: `${qa} × ${qb} = ?`, wrongAnswer: '跳过', correctAnswer: String(qAnswer) });
    addResult('multiplication', false);
    setTotal((t) => t + 1);
    newQuiz();
  };

  const handleDivSubmit = () => {
    const n = parseInt(divInput, 10);
    if (isNaN(n)) return;
    const correct = n === divAnswer;
    setDivFeedback(correct ? 'correct' : 'wrong');
    setTotal((t) => t + 1);
    if (correct) {
      addResult('multiplication', true);
      setScore((s) => s + 1);
      speak('答对了！');
      if ((score + 1) % 5 === 0) { setShowReward(true); addStar('multiplication'); }
      setTimeout(() => newDivision(), 1500);
    } else {
      addResult('multiplication', false);
      speak('再试一次');
      setTimeout(() => { setDivFeedback(null); setDivInput(''); }, 1500);
    }
  };

  const skipDiv = () => {
    addWrong({ module: 'multiplication', question: `${divA} ÷ ${divB} = ?`, wrongAnswer: '跳过', correctAnswer: String(divAnswer) });
    addResult('multiplication', false);
    setTotal((t) => t + 1);
    newDivision();
  };

  return (
    <div className="pb-8">
      <RewardEffect show={showReward} onComplete={() => setShowReward(false)} />

      <div className="flex items-center justify-between mb-4">
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
          onClick={() => navigate('/')}
          className="w-12 h-12 rounded-full bg-white shadow-md flex items-center justify-center text-xl cursor-pointer">🏠</motion.button>
        <h2 className="text-xl font-extrabold">乘除法</h2>
        <VoiceButton text="我们来学乘法" />
      </div>

      <div className="flex items-center gap-3 mb-4">
        <span className="text-sm font-bold text-kid-subtle">{score}/{total} 题</span>
        <ProgressBar value={score} max={Math.max(total, 1)} color="bg-kid-pink" />
      </div>

      <div className="grid grid-cols-2 gap-2 mb-6">
        {([
          ['table', '📊 九九乘法表'],
          ['visual', '🔵 视觉阵列'],
          ['quiz', '🎯 乘法练习'],
          ['division', '🍕 除法练习'],
        ] as const).map(([m, label]) => (
          <motion.button key={m} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.95 }}
            onClick={() => setMode(m as Mode)}
            className={`py-3 rounded-2xl font-bold text-sm cursor-pointer select-none min-h-[48px] transition-colors ${
              mode === m ? 'bg-kid-pink text-white shadow-md' : 'bg-white text-kid-subtle shadow-sm'
            }`}>{label}</motion.button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* Times Table */}
        {mode === 'table' && (
          <motion.div key="table" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <p className="text-center text-sm text-kid-subtle mb-4">点击格子放大查看</p>
            <div className="bg-white rounded-3xl p-4 shadow-md overflow-x-auto">
              <div className="grid grid-cols-10 gap-1 min-w-[320px]">
                <div className="w-10 h-10" />
                {Array.from({ length: 9 }, (_, i) => (
                  <div key={`h-${i}`} className="w-10 h-10 flex items-center justify-center font-extrabold text-sm text-kid-pink">{i + 1}</div>
                ))}
                {Array.from({ length: 9 }, (_, row) => (
                  <div key={`row-${row}`} className="contents">
                    <div className="w-10 h-10 flex items-center justify-center font-extrabold text-sm text-kid-blue">{row + 1}</div>
                    {Array.from({ length: 9 }, (_, col) => {
                      const val = (row + 1) * (col + 1);
                      const isSelected = selectedCell?.[0] === row + 1 && selectedCell?.[1] === col + 1;
                      return (
                        <motion.button key={`${row}-${col}`} whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }}
                          onClick={() => { setSelectedCell([row + 1, col + 1]); speak(`${row + 1} 乘 ${col + 1} 等于 ${val}`); }}
                          className={`w-10 h-10 rounded-lg text-xs font-bold cursor-pointer select-none transition-colors ${
                            isSelected ? 'bg-kid-pink text-white scale-125 shadow-lg'
                            : row === col ? 'bg-pink-50 text-kid-pink'
                            : val <= 20 ? 'bg-green-50 text-kid-green'
                            : val <= 50 ? 'bg-yellow-50 text-kid-orange'
                            : 'bg-purple-50 text-kid-purple'}`}>
                          {val}
                        </motion.button>
                      );
                    })}
                  </div>
                ))}
              </div>
              <AnimatePresence>
                {selectedCell && (
                  <motion.div key={`detail-${selectedCell[0]}-${selectedCell[1]}`}
                    initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    className="mt-4 p-4 bg-gradient-to-br from-kid-pink/20 to-kid-purple/20 rounded-2xl text-center">
                    <p className="text-3xl font-black text-kid-pink">
                      {selectedCell[0]} × {selectedCell[1]} = {selectedCell[0] * selectedCell[1]}
                    </p>
                    <div className="mt-3 inline-grid gap-0.5" style={{ gridTemplateColumns: `repeat(${selectedCell[1]}, 1fr)` }}>
                      {Array.from({ length: selectedCell[0] * selectedCell[1] }, (_, i) => (
                        <motion.div key={i} initial={{ scale: 0 }} animate={{ scale: 1 }}
                          transition={{ delay: i * 0.02 }} className="w-5 h-5 rounded-full bg-kid-pink/60" />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}

        {/* Visual Array */}
        {mode === 'visual' && (
          <motion.div key="visual" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="bg-white rounded-3xl p-6 shadow-md text-center">
              <p className="text-lg text-kid-subtle mb-4">调整行和列，观察乘法的含义</p>
              <div className="flex items-center justify-center gap-6 mb-6">
                <div className="text-center">
                  <p className="text-sm text-kid-subtle">行数</p>
                  <div className="flex items-center gap-2 mt-1">
                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                      onClick={() => setVisA(Math.max(1, visA - 1))}
                      className="w-10 h-10 rounded-full bg-kid-purple/20 font-bold">−</motion.button>
                    <span className="text-2xl font-black text-kid-purple w-8">{visA}</span>
                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                      onClick={() => setVisA(Math.min(9, visA + 1))}
                      className="w-10 h-10 rounded-full bg-kid-purple/20 font-bold">+</motion.button>
                  </div>
                </div>
                <span className="text-2xl font-black text-kid-subtle">×</span>
                <div className="text-center">
                  <p className="text-sm text-kid-subtle">列数</p>
                  <div className="flex items-center gap-2 mt-1">
                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                      onClick={() => setVisB(Math.max(1, visB - 1))}
                      className="w-10 h-10 rounded-full bg-kid-pink/20 font-bold">−</motion.button>
                    <span className="text-2xl font-black text-kid-pink w-8">{visB}</span>
                    <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                      onClick={() => setVisB(Math.min(9, visB + 1))}
                      className="w-10 h-10 rounded-full bg-kid-pink/20 font-bold">+</motion.button>
                  </div>
                </div>
              </div>
              <motion.div key={`${visA}-${visB}`} className="inline-grid gap-1.5 mx-auto mb-4"
                style={{ gridTemplateColumns: `repeat(${visB}, 1fr)` }}>
                {Array.from({ length: visA * visB }, (_, i) => (
                  <motion.div key={i} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: Math.min(i * 0.03, 0.6) }}
                    className="w-7 h-7 rounded-full bg-gradient-to-br from-kid-pink to-kid-purple shadow-sm" />
                ))}
              </motion.div>
              <p className="text-2xl font-black text-kid-pink">{visA} × {visB} = {visA * visB}</p>
              <VoiceButton text={`${visA} 乘 ${visB} 等于 ${visA * visB}`} className="mx-auto mt-3" />
            </div>
          </motion.div>
        )}

        {/* Quiz */}
        {mode === 'quiz' && (
          <motion.div key="quiz" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="bg-white rounded-3xl p-6 shadow-md text-center">
              <div className="flex items-center justify-center gap-3 mb-5 flex-wrap">
                <span className="w-16 h-16 bg-kid-blue/10 rounded-2xl flex items-center justify-center text-4xl font-black text-kid-blue">{qa}</span>
                <span className="text-3xl font-black text-kid-subtle">×</span>
                <span className="w-16 h-16 bg-kid-pink/10 rounded-2xl flex items-center justify-center text-4xl font-black text-kid-pink">{qb}</span>
                <span className="text-3xl font-black text-kid-subtle">=</span>
                <span className={`inline-block min-w-[70px] h-16 rounded-2xl border-2 flex items-center justify-center text-3xl font-black ${
                  quizFeedback === 'correct' ? 'border-kid-green bg-kid-green/10 text-kid-green' :
                  quizFeedback === 'wrong' ? 'border-kid-primary bg-kid-primary/10 text-kid-primary' :
                  'border-kid-accent bg-kid-bg text-kid-text'}`}>
                  {quizFeedback === 'correct' ? qAnswer : quizInput || '?'}
                </span>
              </div>

              {quizFeedback !== 'correct' && (
                <NumberPad
                  value={quizInput}
                  onInput={(v) => { if (quizFeedback !== 'wrong') setQuizInput((prev) => prev + v); }}
                  onDelete={() => setQuizInput((prev) => prev.slice(0, -1))}
                  onConfirm={handleQuizSubmit}
                  onSkip={skipQuiz}
                  showSkip={true}
                />
              )}

              {quizFeedback && (
                <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className={`mt-3 text-xl font-bold ${quizFeedback === 'correct' ? 'text-kid-green' : 'text-kid-primary'}`}>
                  {quizFeedback === 'correct' ? '⭐ 答对了！⭐' : '再试一次！'}
                </motion.p>
              )}
            </div>
          </motion.div>
        )}

        {/* Division */}
        {mode === 'division' && (
          <motion.div key="division" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="bg-white rounded-3xl p-6 shadow-md text-center">
              <p className="text-sm text-kid-subtle mb-4">把 {divA} 个物品平均分成 {divB} 份</p>

              <div className="mb-4 flex flex-wrap justify-center gap-1 max-w-xs mx-auto">
                {Array.from({ length: divA }, (_, i) => (
                  <span key={i} className="text-lg">{i % divB < Math.floor(divA / divB) ? '🍬' : '🍬'}</span>
                ))}
              </div>

              <div className="flex items-center justify-center gap-3 mb-5 flex-wrap">
                <span className="w-16 h-16 bg-kid-green/10 rounded-2xl flex items-center justify-center text-4xl font-black text-kid-green">{divA}</span>
                <span className="text-3xl font-black text-kid-subtle">÷</span>
                <span className="w-16 h-16 bg-kid-blue/10 rounded-2xl flex items-center justify-center text-4xl font-black text-kid-blue">{divB}</span>
                <span className="text-3xl font-black text-kid-subtle">=</span>
                <span className={`inline-block min-w-[70px] h-16 rounded-2xl border-2 flex items-center justify-center text-3xl font-black ${
                  divFeedback === 'correct' ? 'border-kid-green bg-kid-green/10 text-kid-green' :
                  divFeedback === 'wrong' ? 'border-kid-primary bg-kid-primary/10 text-kid-primary' :
                  'border-kid-accent bg-kid-bg text-kid-text'}`}>
                  {divFeedback === 'correct' ? divAnswer : divInput || '?'}
                </span>
              </div>

              {divFeedback !== 'correct' && (
                <NumberPad
                  value={divInput}
                  onInput={(v) => { if (divFeedback !== 'wrong') setDivInput((prev) => prev + v); }}
                  onDelete={() => setDivInput((prev) => prev.slice(0, -1))}
                  onConfirm={handleDivSubmit}
                  onSkip={skipDiv}
                  showSkip={true}
                />
              )}

              {divFeedback && (
                <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className={`mt-3 text-xl font-bold ${divFeedback === 'correct' ? 'text-kid-green' : 'text-kid-primary'}`}>
                  {divFeedback === 'correct' ? '⭐ 答对了！⭐' : '再试一次！'}
                </motion.p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
