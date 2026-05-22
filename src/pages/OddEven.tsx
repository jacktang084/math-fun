import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import VoiceButton from '../components/VoiceButton';
import RewardEffect from '../components/RewardEffect';
import ProgressBar from '../components/ProgressBar';
import { useSpeech } from '../hooks/useSpeech';
import { useProgressStore } from '../stores/progressStore';
import { useWrongAnswerStore } from '../stores/wrongAnswerStore';
import { randInt, isOdd } from '../utils/math';

type Mode = 'learn' | 'quiz' | 'sort';

const items = ['🌟', '🎈', '🌸', '🍬', '🎀', '🦋', '🍭', '🎪'];

export default function OddEven() {
  const navigate = useNavigate();
  const { speak } = useSpeech();
  const addResult = useProgressStore((s) => s.addResult);
  const addStar = useProgressStore((s) => s.addStar);
  const addWrong = useWrongAnswerStore((s) => s.addWrongAnswer);

  const [mode, setMode] = useState<Mode>('learn');
  const [score, setScore] = useState(0);
  const [total, setTotal] = useState(0);
  const [showReward, setShowReward] = useState(false);

  // Learn mode
  const [learnNum, setLearnNum] = useState(6);
  const [learnInput, setLearnInput] = useState('');

  // Quiz mode
  const [quizNum, setQuizNum] = useState(0);
  const [quizAnswer, setQuizAnswer] = useState<boolean | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<'correct' | 'wrong' | null>(null);

  // Sort mode
  const [sortNums, setSortNums] = useState<number[]>([]);
  const [oddBasket, setOddBasket] = useState<number[]>([]);
  const [evenBasket, setEvenBasket] = useState<number[]>([]);
  const [draggedNum, setDraggedNum] = useState<number | null>(null);

  const newQuiz = useCallback(() => {
    const n = randInt(1, 100);
    setQuizNum(n);
    setQuizAnswer(null);
    setQuizFeedback(null);
    speak(`${n} 是单数还是双数？`);
  }, [speak]);

  const newSort = useCallback(() => {
    const nums: number[] = [];
    while (nums.length < 8) {
      const n = randInt(1, 50);
      if (!nums.includes(n)) nums.push(n);
    }
    setSortNums(nums);
    setOddBasket([]);
    setEvenBasket([]);
    speak('把数字拖到正确的篮子里');
  }, [speak]);

  useEffect(() => {
    if (mode === 'quiz') newQuiz();
    if (mode === 'sort') newSort();
  }, [mode]);

  const handleQuiz = (answer: boolean) => {
    if (quizFeedback !== null) return;
    const correct = answer === isOdd(quizNum);
    setQuizAnswer(answer);
    setQuizFeedback(correct ? 'correct' : 'wrong');
    setTotal((t) => t + 1);
    if (correct) {
      addResult('odd-even', true);
      setScore((s) => s + 1);
      speak(isOdd(quizNum) ? '对，是单数！' : '对，是双数！');
      if ((score + 1) % 5 === 0) { setShowReward(true); addStar('odd-even'); }
      setTimeout(() => newQuiz(), 1500);
    } else {
      addResult('odd-even', false);
      speak(isOdd(quizNum) ? '不对，它是单数，再试试' : '不对，它是双数，再试试');
      setTimeout(() => { setQuizAnswer(null); setQuizFeedback(null); }, 1000);
    }
  };

  const skipQuiz = () => {
    addWrong({ module: 'odd-even', question: `${quizNum} 是单数还是双数？`, wrongAnswer: '跳过', correctAnswer: isOdd(quizNum) ? '单数' : '双数' });
    addResult('odd-even', false);
    setTotal((t) => t + 1);
    newQuiz();
  };

  const handleDropInBasket = (basket: 'odd' | 'even') => {
    if (draggedNum === null) return;
    const correct = isOdd(draggedNum) ? basket === 'odd' : basket === 'even';
    if (correct) {
      if (basket === 'odd') setOddBasket((prev) => [...prev, draggedNum]);
      else setEvenBasket((prev) => [...prev, draggedNum]);
      setSortNums((prev) => prev.filter((n) => n !== draggedNum));
      speak('对了！');
    } else {
      speak('不对，再试试');
    }
    setDraggedNum(null);

    if (sortNums.length === 1 && correct) {
      setScore((s) => s + 1);
      setTotal((t) => t + 1);
      addResult('odd-even', true);
      speak('全部分对了！');
      if ((score + 1) % 3 === 0) { setShowReward(true); addStar('odd-even'); }
      setTimeout(() => newSort(), 2000);
    }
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
        <h2 className="text-2xl font-extrabold">单双数</h2>
        <VoiceButton text="我们来认识单数和双数" />
      </div>

      <div className="flex items-center gap-3 mb-4">
        <span className="text-sm font-bold text-kid-subtle">{score}/{total} 题</span>
        <ProgressBar value={score} max={Math.max(total, 1)} color="bg-kid-purple" />
      </div>

      {/* Mode select */}
      <div className="flex gap-2 mb-6">
        {(['learn', 'quiz', 'sort'] as const).map((m) => (
          <motion.button key={m} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={() => setMode(m)}
            className={`flex-1 py-3 rounded-2xl font-bold text-sm cursor-pointer select-none min-h-[48px] transition-colors ${
              mode === m ? 'bg-kid-purple text-white shadow-lg' : 'bg-white text-kid-subtle shadow-sm'
            }`}>
            {m === 'learn' ? '📖 学习' : m === 'quiz' ? '🎯 判断' : '📊 分类'}
          </motion.button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* Learn Mode */}
        {mode === 'learn' && (
          <motion.div key="learn" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="bg-white rounded-3xl p-6 shadow-md text-center mb-6">
              <p className="text-lg font-bold text-kid-text mb-4">拖动滑块，观察数字的配对</p>
              <div className="flex items-center justify-center gap-4 mb-4">
                <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                  onClick={() => { const n = Math.max(1, learnNum - 1); setLearnNum(n); speak(`${n}`); }}
                  className="w-12 h-12 rounded-full bg-kid-purple/20 text-xl font-bold">−</motion.button>
                <motion.div key={learnNum} initial={{ scale: 0.5 }} animate={{ scale: 1 }}
                  className="text-5xl font-black text-kid-purple min-w-[80px]">{learnNum}</motion.div>
                <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                  onClick={() => { const n = Math.min(100, learnNum + 1); setLearnNum(n); speak(`${n}`); }}
                  className="w-12 h-12 rounded-full bg-kid-purple/20 text-xl font-bold">+</motion.button>
              </div>

              {/* Number input buttons */}
              <p className="text-xs text-kid-subtle mb-2">或输入数字查看</p>
              <div className="grid grid-cols-5 gap-1.5 max-w-xs mx-auto mb-6">
                {[1,2,3,4,5,6,7,8,9,0].map((n) => (
                  <motion.button key={n} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.85 }}
                    onClick={() => {
                      const newStr = learnInput + String(n);
                      const val = Math.min(100, parseInt(newStr, 10));
                      setLearnInput(newStr);
                      if (!isNaN(val)) { setLearnNum(val); speak(`${val}`); }
                    }}
                    className="aspect-square bg-white rounded-xl shadow-sm text-lg font-bold cursor-pointer select-none min-h-[40px]">
                    {n}
                  </motion.button>
                ))}
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                  onClick={() => { setLearnInput(''); }}
                  className="col-span-5 py-2 bg-kid-purple/10 rounded-xl text-sm font-bold cursor-pointer text-kid-purple">
                  清除重新输入
                </motion.button>
              </div>

              {/* Pairing visualization */}
              <div className="flex flex-wrap justify-center gap-2 mb-6 max-w-sm mx-auto">
                {Array.from({ length: learnNum }, (_, i) => (
                  <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }}
                    transition={{ delay: Math.min(i * 0.03, 0.5) }}
                    className={`text-2xl ${i % 2 === 0 && i === learnNum - 1 ? 'ring-2 ring-kid-primary rounded-full' : ''}`}>
                    {items[i % items.length]}
                  </motion.span>
                ))}
              </div>

              {/* Pair analysis */}
              <div className="bg-kid-bg rounded-2xl p-4">
                <p className="text-xl font-bold text-kid-text">
                  {learnNum} 是
                  <span className={isOdd(learnNum) ? 'text-kid-primary' : 'text-kid-green'}>
                    {isOdd(learnNum) ? ' 单数（奇数）' : ' 双数（偶数）'}
                  </span>
                </p>
                <p className="text-sm text-kid-subtle mt-2">
                  {isOdd(learnNum)
                    ? `两两配对后，有 ${learnNum % 2} 个剩下来，所以是单数`
                    : `刚好 ${learnNum / 2} 对，全部配对成功，所以是双数`}
                </p>
              </div>

              <VoiceButton text={`${learnNum} 是${isOdd(learnNum) ? '单数' : '双数'}`} className="mx-auto mt-4" />
            </div>

            {/* Quick ref table */}
            <div className="bg-gradient-to-br from-kid-purple/10 to-kid-pink/10 rounded-3xl p-5">
              <p className="text-lg font-bold text-kid-text mb-3 text-center">📋 小规律</p>
              <p className="text-center text-kid-subtle">
                个位是 <span className="font-bold text-kid-green">0, 2, 4, 6, 8</span> → 双数
              </p>
              <p className="text-center text-kid-subtle">
                个位是 <span className="font-bold text-kid-primary">1, 3, 5, 7, 9</span> → 单数
              </p>
            </div>
          </motion.div>
        )}

        {/* Quiz Mode */}
        {mode === 'quiz' && (
          <motion.div key="quiz" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="bg-white rounded-3xl p-8 shadow-md text-center mb-6">
              <p className="text-lg text-kid-subtle mb-4">这个数是单数还是双数？</p>
              <motion.div key={quizNum} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }}
                className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-kid-purple to-kid-pink mb-6">
                {quizNum}
              </motion.div>

              <div className="flex gap-4 justify-center">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                  onClick={() => handleQuiz(true)}
                  disabled={quizFeedback === 'correct'}
                  className={`flex-1 py-5 rounded-3xl text-xl font-extrabold shadow-md cursor-pointer select-none min-h-[48px] transition-colors ${
                    quizAnswer === true
                      ? quizFeedback === 'correct' ? 'bg-kid-green text-white' : 'bg-kid-primary text-white'
                      : 'bg-white text-kid-text hover:bg-kid-purple/10'
                  }`}>
                  单数 ①③⑤⑦⑨
                </motion.button>
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                  onClick={() => handleQuiz(false)}
                  disabled={quizFeedback === 'correct'}
                  className={`flex-1 py-5 rounded-3xl text-xl font-extrabold shadow-md cursor-pointer select-none min-h-[48px] transition-colors ${
                    quizAnswer === false
                      ? quizFeedback === 'correct' ? 'bg-kid-green text-white' : 'bg-kid-primary text-white'
                      : 'bg-white text-kid-text hover:bg-kid-green/10'
                  }`}>
                  双数 ⓪②④⑥⑧
                </motion.button>
              </div>

              {quizFeedback === 'wrong' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
                  <p className="text-lg font-bold text-kid-primary mb-2">再试试！</p>
                  <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                    onClick={skipQuiz}
                    className="px-6 py-2.5 bg-gray-100 text-kid-subtle rounded-2xl font-bold text-sm cursor-pointer hover:bg-gray-200">
                    跳过 ⏭
                  </motion.button>
                </motion.div>
              )}
              {quizFeedback === 'correct' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className="mt-4 text-2xl font-bold text-kid-green">⭐ 答对了！⭐</motion.div>
              )}
            </div>
          </motion.div>
        )}

        {/* Sort Mode */}
        {mode === 'sort' && (
          <motion.div key="sort" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            {/* Number pool */}
            <div className="bg-white rounded-3xl p-4 shadow-md mb-4">
              <p className="text-sm text-kid-subtle mb-3 text-center">点击数字，再点篮子分类</p>
              <div className="flex flex-wrap gap-2 justify-center min-h-[48px]">
                {sortNums.map((n) => (
                  <motion.button key={n} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                    onClick={() => setDraggedNum(draggedNum === n ? null : n)}
                    className={`w-14 h-14 rounded-2xl text-lg font-extrabold shadow-sm cursor-pointer transition-colors ${
                      draggedNum === n ? 'bg-kid-accent border-2 border-kid-orange scale-110' : 'bg-white text-kid-text'
                    }`}>
                    {n}
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Baskets */}
            <div className="grid grid-cols-2 gap-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                onClick={() => handleDropInBasket('odd')}
                className="bg-gradient-to-b from-kid-pink/20 to-kid-pink/5 border-2 border-kid-pink/30 rounded-3xl p-4 min-h-[120px] cursor-pointer">
                <p className="text-center text-xl font-bold text-kid-primary mb-2">🧺 单数篮</p>
                <div className="flex flex-wrap gap-1 justify-center">
                  {oddBasket.map((n) => (
                    <span key={n} className="px-2 py-1 bg-kid-primary/20 rounded-lg text-sm font-bold text-kid-primary">{n}</span>
                  ))}
                </div>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                onClick={() => handleDropInBasket('even')}
                className="bg-gradient-to-b from-kid-green/20 to-kid-green/5 border-2 border-kid-green/30 rounded-3xl p-4 min-h-[120px] cursor-pointer">
                <p className="text-center text-xl font-bold text-kid-green mb-2">🧺 双数篮</p>
                <div className="flex flex-wrap gap-1 justify-center">
                  {evenBasket.map((n) => (
                    <span key={n} className="px-2 py-1 bg-kid-green/20 rounded-lg text-sm font-bold text-kid-green">{n}</span>
                  ))}
                </div>
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
