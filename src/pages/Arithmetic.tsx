import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import VoiceButton from '../components/VoiceButton';
import RewardEffect from '../components/RewardEffect';
import ProgressBar from '../components/ProgressBar';
import CountBlocks from '../components/CountBlocks';
import NumberPad from '../components/NumberPad';
import { useSpeech } from '../hooks/useSpeech';
import { useProgressStore } from '../stores/progressStore';
import { useWrongAnswerStore } from '../stores/wrongAnswerStore';
import { genAddition, genSubtraction, genMakeTen, genBorrowTen, randInt } from '../utils/math';
import type { ArithmeticType } from '../types';

type RangeKey = 20 | 50 | 100;

interface MakeTenStep {
  a: number;
  b: number;
  need: number;
  remaining: number;
  result: number;
}

interface BorrowTenStep {
  a: number;
  b: number;
  tens: number;
  ones: number;
  afterBorrow: number;
  result: number;
}

export default function Arithmetic() {
  const navigate = useNavigate();
  const { speak } = useSpeech();
  const addResult = useProgressStore((s) => s.addResult);
  const addStar = useProgressStore((s) => s.addStar);
  const addWrong = useWrongAnswerStore((s) => s.addWrongAnswer);

  const [atype, setAtype] = useState<ArithmeticType>('basic');
  const [range, setRange] = useState<RangeKey>(20);
  const [score, setScore] = useState(0);
  const [total, setTotal] = useState(0);
  const [showReward, setShowReward] = useState(false);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);

  // Problem state
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  const [op, setOp] = useState<'+' | '-'>('+');
  const [answer, setAnswer] = useState(0);
  const [userInput, setUserInput] = useState('');

  // Method steps
  const [mtSteps, setMtSteps] = useState<MakeTenStep | null>(null);
  const [btSteps, setBtSteps] = useState<BorrowTenStep | null>(null);
  const [showSteps, setShowSteps] = useState(false);

  // Chain ops
  const [chainNums, setChainNums] = useState<number[]>([]);
  const [chainOps, setChainOps] = useState<('+' | '-')[]>([]);
  const [chainAnswer, setChainAnswer] = useState(0);

  const isMakeTen = atype === 'make-ten' && op === '+';
  const isBorrowTen = atype === 'borrow-ten' && op === '-';

  const genMakeTenSteps = useCallback((aVal: number, bVal: number): MakeTenStep => {
    const need = 10 - aVal;
    const remaining = bVal - need;
    return { a: aVal, b: bVal, need, remaining, result: aVal + bVal };
  }, []);

  const genBorrowTenSteps = useCallback((aVal: number, bVal: number): BorrowTenStep => {
    const tens = Math.floor(aVal / 10);
    const ones = aVal % 10;
    const afterBorrow = ones + 10;
    return { a: aVal, b: bVal, tens, ones, afterBorrow, result: aVal - bVal };
  }, []);

  const getRangeMax = (r: RangeKey) => r;

  const genProblem = useCallback(() => {
    setUserInput('');
    setFeedback(null);
    setShowSteps(false);
    const max = getRangeMax(range);

    switch (atype) {
      case 'basic': {
        const isAdd = Math.random() > 0.5;
        if (isAdd) {
          const q = genAddition(max);
          setA(q.a); setB(q.b); setOp('+'); setAnswer(q.answer);
          speak(`${q.a} 加 ${q.b}`);
        } else {
          const q = genSubtraction(max);
          setA(q.a); setB(q.b); setOp('-'); setAnswer(q.answer);
          speak(`${q.a} 减 ${q.b}`);
        }
        setMtSteps(null); setBtSteps(null);
        break;
      }
      case 'make-ten': {
        const q = genMakeTen();
        setA(q.a); setB(q.b); setOp('+'); setAnswer(q.answer);
        setMtSteps(genMakeTenSteps(q.a, q.b));
        setBtSteps(null);
        speak(`用凑十法算 ${q.a} 加 ${q.b}`);
        break;
      }
      case 'borrow-ten': {
        const q = genBorrowTen();
        setA(q.a); setB(q.b); setOp('-'); setAnswer(q.answer);
        setBtSteps(genBorrowTenSteps(q.a, q.b));
        setMtSteps(null);
        speak(`用借十法算 ${q.a} 减 ${q.b}`);
        break;
      }
      case 'chain': {
        const count = randInt(1, 2); // 2-3 numbers, 1-2 operations
        const nums: number[] = [randInt(1, Math.min(20, max))];
        const ops: ('+' | '-')[] = [];
        for (let i = 0; i < count; i++) {
          ops.push(Math.random() > 0.5 ? '+' : '-');
          nums.push(randInt(1, 10));
        }
        let result = nums[0];
        for (let i = 0; i < ops.length; i++) {
          result = ops[i] === '+' ? result + nums[i + 1] : result - nums[i + 1];
        }
        if (result < 0 || result > max) { genProblem(); return; }
        setChainNums(nums); setChainOps(ops); setChainAnswer(result);
        const exprParts = nums.map((n, i) => i === 0 ? `${n}` : ` ${ops[i - 1] === '+' ? '加' : '减'} ${n}`);
        const expr = exprParts.join('');
        speak(`${expr} 等于多少？`);
        setMtSteps(null); setBtSteps(null);
        break;
      }
      case 'mixed': {
        const t = randInt(1, 3);
        let localA = 0, localB = 0, localOp: '+' | '-' = '+';
        if (t === 1) { const q = genAddition(max); localA = q.a; localB = q.b; localOp = '+'; setA(q.a); setB(q.b); setOp('+'); setAnswer(q.answer); }
        else if (t === 2) { const q = genSubtraction(max); localA = q.a; localB = q.b; localOp = '-'; setA(q.a); setB(q.b); setOp('-'); setAnswer(q.answer); }
        else { const q = genMakeTen(); localA = q.a; localB = q.b; localOp = '+'; setA(q.a); setB(q.b); setOp('+'); setAnswer(q.answer); setMtSteps(genMakeTenSteps(q.a, q.b)); }
        setBtSteps(null);
        speak(`${localA} ${localOp === '+' ? '加' : '减'} ${localB}`);
        break;
      }
    }
  }, [atype, range, speak, genMakeTenSteps, genBorrowTenSteps]);

  useEffect(() => { genProblem(); }, [atype, range]);

  const handleSubmit = () => {
    const inputNum = parseInt(userInput, 10);
    if (isNaN(inputNum)) return;
    const correctAnswer = isChain ? chainAnswer : answer;
    const correct = inputNum === correctAnswer;
    setFeedback(correct ? 'correct' : 'wrong');
    setTotal((t) => t + 1);
    if (correct) {
      addResult('arithmetic', true);
      setScore((s) => s + 1);
      speak('答对了！太棒了！');
      if ((score + 1) % 5 === 0) { setShowReward(true); addStar('arithmetic'); }
      setTimeout(() => genProblem(), 1500);
    } else {
      addResult('arithmetic', false);
      speak('不对哦，再试一次');
      setTimeout(() => { setFeedback(null); setUserInput(''); }, 1500);
    }
  };

  const handleSkip = () => {
    const qText = isChain
      ? chainNums.map((n, i) => i === 0 ? `${n}` : ` ${chainOps[i - 1]} ${n}`).join('') + ' = ?'
      : `${a} ${op} ${b} = ?`;
    addWrong({ module: 'arithmetic', question: qText, wrongAnswer: '跳过', correctAnswer: String(isChain ? chainAnswer : answer) });
    addResult('arithmetic', false);
    setTotal((t) => t + 1);
    genProblem();
  };

  const isChain = atype === 'chain';

  return (
    <div className="pb-8">
      <RewardEffect show={showReward} onComplete={() => setShowReward(false)} />

      <div className="flex items-center justify-between mb-4">
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
          onClick={() => navigate('/')}
          className="w-12 h-12 rounded-full bg-white shadow-md flex items-center justify-center text-xl cursor-pointer">🏠</motion.button>
        <h2 className="text-xl font-extrabold">算术练习</h2>
        <VoiceButton text="我们来做算术题吧" />
      </div>

      <div className="flex items-center gap-3 mb-2">
        <span className="text-sm font-bold text-kid-subtle">{score}/{total} 题</span>
        <ProgressBar value={score} max={Math.max(total, 1)} color="bg-kid-green" />
      </div>

      {/* Range selector */}
      <div className="flex gap-1.5 mb-2">
        {([20, 50, 100] as RangeKey[]).map((r) => (
          <motion.button key={r} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={() => setRange(r)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer select-none transition-colors ${
              range === r ? 'bg-kid-blue text-white shadow-sm' : 'bg-white text-kid-subtle'
            }`}>{r}以内</motion.button>
        ))}
      </div>

      {/* Type selector */}
      <div className="flex gap-1 mb-6 overflow-x-auto pb-1">
        {([
          ['basic', '基础'],
          ['make-ten', '凑十法'],
          ['borrow-ten', '借十法'],
          ['chain', '连加连减'],
          ['mixed', '混合'],
        ] as const).map(([t, label]) => (
          <motion.button key={t} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={() => setAtype(t as ArithmeticType)}
            className={`flex-shrink-0 px-4 py-2.5 rounded-2xl font-bold text-sm cursor-pointer select-none min-h-[48px] transition-colors ${
              atype === t ? 'bg-kid-green text-white shadow-md' : 'bg-white text-kid-subtle shadow-sm'
            }`}>{label}</motion.button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={`${atype}-${range}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>

          {/* Chain mode */}
          {isChain ? (
            <>
              <div className="bg-white rounded-3xl p-6 shadow-md mb-4 text-center">
                <div className="flex items-center justify-center gap-3 mb-4 flex-wrap">
                  {chainNums.map((n, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="w-14 h-14 rounded-2xl bg-kid-blue/10 flex items-center justify-center text-3xl font-black text-kid-blue">{n}</span>
                      {i < chainOps.length && <span className="text-2xl font-black text-kid-primary">{chainOps[i]}</span>}
                    </div>
                  ))}
                  <span className="text-2xl font-black text-kid-subtle">=</span>
                  <span className="inline-block min-w-[60px] h-14 bg-kid-bg rounded-2xl border-2 border-kid-accent text-3xl font-black flex items-center justify-center text-kid-text">{userInput || '?'}</span>
                </div>

                <NumberPad
                  value={userInput}
                  onInput={(v) => setUserInput((prev) => prev + v)}
                  onDelete={() => setUserInput((prev) => prev.slice(0, -1))}
                  onConfirm={handleSubmit}
                  onSkip={handleSkip}
                  showSkip={feedback !== 'correct'}
                />
              </div>

              {feedback === 'correct' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className="text-center text-2xl font-bold text-kid-green">⭐ {chainAnswer} 答对了！⭐</motion.div>
              )}
              {feedback === 'wrong' && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className="text-center text-lg font-bold text-kid-primary">
                  再试一次 💪
                </motion.div>
              )}
            </>
          ) : (
            <>
              {/* Visual blocks + method steps */}
              {(isMakeTen || isBorrowTen) && (
                <div className="bg-white rounded-3xl p-4 shadow-md mb-4">
                  <div className="flex items-center justify-center gap-6 mb-3">
                    <div className="text-center">
                      <CountBlocks value={a} />
                      <p className="text-xl font-black text-kid-blue mt-1">{a}</p>
                    </div>
                    <span className="text-2xl font-black">{op}</span>
                    <div className="text-center">
                      <CountBlocks value={b} />
                      <p className="text-xl font-black text-kid-primary mt-1">{b}</p>
                    </div>
                  </div>

                  <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                    onClick={() => setShowSteps(!showSteps)}
                    className={`w-full py-2.5 rounded-2xl font-bold text-sm cursor-pointer transition-colors ${
                      showSteps ? 'bg-kid-accent text-kid-text' : 'bg-kid-bg text-kid-subtle'
                    }`}>
                    {showSteps ? '隐藏步骤' : `💡 查看${isMakeTen ? '凑十' : '借十'}法步骤`}
                  </motion.button>

                  <AnimatePresence>
                    {showSteps && isMakeTen && mtSteps && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                        className="mt-4 space-y-2 overflow-hidden">
                        {/* Step 1: Show the problem */}
                        <div className="p-3 bg-kid-bg rounded-2xl text-center">
                          <p className="text-2xl font-black">{mtSteps.a} + {mtSteps.b} = ?</p>
                          <p className="text-xs text-kid-subtle mt-1">{mtSteps.a} 想凑成 10</p>
                        </div>
                        {/* Step 2: Split b */}
                        <div className="p-3 bg-kid-accent/30 rounded-2xl text-center">
                          <p className="text-xl font-bold">
                            把 {mtSteps.b} 拆成 <span className="text-kid-orange">{mtSteps.need}</span> + <span className="text-kid-green">{mtSteps.remaining}</span>
                          </p>
                          <p className="text-xs text-kid-subtle mt-1">因为 {mtSteps.a} + {mtSteps.need} = 10</p>
                        </div>
                        {/* Step 3: Make ten */}
                        <div className="p-3 bg-kid-secondary/20 rounded-2xl text-center">
                          <p className="text-xl font-bold">
                            = ({mtSteps.a} + <span className="text-kid-orange">{mtSteps.need}</span>) + <span className="text-kid-green">{mtSteps.remaining}</span>
                          </p>
                          <p className="text-xs text-kid-subtle mt-1">先算括号里的</p>
                        </div>
                        {/* Step 4: Result */}
                        <div className="p-3 bg-kid-green/20 rounded-2xl text-center">
                          <p className="text-xl font-bold">= 10 + {mtSteps.remaining}</p>
                          <p className="text-2xl font-black text-kid-green mt-1">= {mtSteps.result}</p>
                        </div>
                      </motion.div>
                    )}

                    {showSteps && isBorrowTen && btSteps && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                        className="mt-4 space-y-2 overflow-hidden">
                        {/* Step 1: Show the problem */}
                        <div className="p-3 bg-kid-bg rounded-2xl text-center">
                          <p className="text-2xl font-black">{btSteps.a} - {btSteps.b} = ?</p>
                          <p className="text-xs text-kid-subtle mt-1">个位 {btSteps.ones} 不够减 {btSteps.b}</p>
                        </div>
                        {/* Step 2: Decompose */}
                        <div className="p-3 bg-kid-accent/30 rounded-2xl text-center">
                          <p className="text-xl font-bold">
                            把 {btSteps.a} 拆成 <span className="text-kid-orange">10</span> + <span className="text-kid-green">{btSteps.ones}</span>
                          </p>
                          <p className="text-xs text-kid-subtle mt-1">= {btSteps.tens}0 + {btSteps.ones}，从十位借1</p>
                        </div>
                        {/* Step 3: Subtract */}
                        <div className="p-3 bg-kid-secondary/20 rounded-2xl text-center">
                          <p className="text-xl font-bold">
                            = (<span className="text-kid-orange">10</span> - {btSteps.b}) + <span className="text-kid-green">{btSteps.ones}</span>
                          </p>
                          <p className="text-xs text-kid-subtle mt-1">10 减 {btSteps.b} 更容易算</p>
                        </div>
                        {/* Step 4: Result */}
                        <div className="p-3 bg-kid-green/20 rounded-2xl text-center">
                          <p className="text-xl font-bold">= {10 - btSteps.b} + {btSteps.ones}</p>
                          <p className="text-2xl font-black text-kid-green mt-1">= {btSteps.result}</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              {/* Equation + answer inline */}
              <div className="bg-white rounded-3xl p-6 shadow-md text-center">
                <div className="flex items-center justify-center gap-3 mb-5 flex-wrap">
                  <span className="w-16 h-16 bg-kid-blue/10 rounded-2xl flex items-center justify-center text-4xl font-black text-kid-blue border-2 border-kid-blue/20">{a}</span>
                  <span className="text-3xl font-black text-kid-subtle">{op}</span>
                  <span className="w-16 h-16 bg-kid-primary/10 rounded-2xl flex items-center justify-center text-4xl font-black text-kid-primary border-2 border-kid-primary/20">{b}</span>
                  <span className="text-3xl font-black text-kid-subtle">=</span>
                  <span className={`inline-block min-w-[70px] h-16 rounded-2xl border-2 flex items-center justify-center text-3xl font-black ${
                    feedback === 'correct' ? 'border-kid-green bg-kid-green/10 text-kid-green' :
                    feedback === 'wrong' ? 'border-kid-primary bg-kid-primary/10 text-kid-primary' :
                    'border-kid-accent bg-kid-bg text-kid-text'
                  }`}>
                    {feedback === 'correct' ? answer : userInput || '?'}
                  </span>
                </div>

                {/* NumberPad for input (only when not correct) */}
                {feedback !== 'correct' && (
                  <NumberPad
                    value={userInput}
                    onInput={(v) => { if (feedback !== 'wrong') setUserInput((prev) => prev + v); }}
                    onDelete={() => setUserInput((prev) => prev.slice(0, -1))}
                    onConfirm={handleSubmit}
                    onSkip={handleSkip}
                    showSkip={true}
                  />
                )}

                {feedback === 'correct' && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className="mt-4 text-2xl font-bold text-kid-green">⭐ 答对了！⭐</motion.div>
                )}
                {feedback === 'wrong' && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className="mt-3 text-lg font-bold text-kid-primary">
                    再试一次！
                  </motion.div>
                )}
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
