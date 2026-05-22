import { useState, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import ProgressBar from '../components/ProgressBar';
import { useSpeech } from '../hooks/useSpeech';
import { useTimer } from '../hooks/useTimer';
import { useProgressStore } from '../stores/progressStore';
import { useWrongAnswerStore } from '../stores/wrongAnswerStore';
import { useExamHistoryStore } from '../stores/examHistoryStore';
import { randInt, genAddition, genSubtraction, genComparison, isOdd, genMakeTen, genBorrowTen } from '../utils/math';
import type { MathModule, ExamResult } from '../types';

type RangeKey = 20 | 50 | 100;

interface Question {
  id: number;
  type: string;
  module: MathModule;
  question: string;
  answer: number | string;
  options?: (number | string)[];
}

export default function Exam() {
  const navigate = useNavigate();
  const { speak } = useSpeech();
  const addResult = useProgressStore((s) => s.addResult);
  const addWrong = useWrongAnswerStore((s) => s.addWrongAnswer);
  const addExamResult = useExamHistoryStore((s) => s.addResult);
  const examHistory = useExamHistoryStore((s) => s.history);

  const [stage, setStage] = useState<'config' | 'exam' | 'result'>('config');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [examRange, setExamRange] = useState<RangeKey>(20);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Map<number, string>>(new Map());
  const [results, setResults] = useState<ExamResult | null>(null);
  const [skipCount, setSkipCount] = useState(0);
  const timer = useTimer();

  const genQuestions = useCallback((count: number, range: RangeKey): Question[] => {
    const max = range;
    const qs: Question[] = [];
    const types = ['add', 'sub', 'compare', 'odd-even', 'make-ten', 'borrow-ten'] as const;
    const modules: Record<string, MathModule> = {
      add: 'arithmetic', sub: 'arithmetic', compare: 'compare',
      'odd-even': 'odd-even', 'make-ten': 'arithmetic', 'borrow-ten': 'arithmetic',
    };

    for (let i = 0; i < count; i++) {
      const t = types[randInt(0, types.length - 1)];
      let q: Question = { id: i, type: t, module: modules[t], question: '', answer: 0 };

      switch (t) {
        case 'add': {
          const { a, b, answer } = genAddition(max);
          q.question = `${a} + ${b} = ?`;
          q.answer = answer;
          q.options = [answer, answer + randInt(1, 5), Math.max(0, answer - randInt(1, 5)), answer + randInt(1, 3)]
            .filter((x, idx, arr) => x >= 0 && arr.indexOf(x) === idx)
            .sort(() => Math.random() - 0.5).slice(0, 4);
          break;
        }
        case 'sub': {
          const { a, b, answer } = genSubtraction(max);
          q.question = `${a} - ${b} = ?`;
          q.answer = answer;
          q.options = [answer, answer + randInt(1, 5), Math.max(0, answer - randInt(1, 5)), answer + randInt(1, 3)]
            .filter((x, idx, arr) => x >= 0 && arr.indexOf(x) === idx)
            .sort(() => Math.random() - 0.5).slice(0, 4);
          break;
        }
        case 'compare': {
          const { a, b, answer } = genComparison();
          q.question = `${a} __ ${b}`;
          q.answer = answer;
          q.options = ['>', '<', '='];
          break;
        }
        case 'odd-even': {
          const n = randInt(1, Math.min(100, max * 2));
          q.question = `${n} 是单数还是双数？`;
          q.answer = isOdd(n) ? '单数' : '双数';
          q.options = ['单数', '双数'];
          break;
        }
        case 'make-ten': {
          const { a, b, answer } = genMakeTen();
          q.question = `${a} + ${b} = ?（凑十法）`;
          q.answer = answer;
          q.options = [answer, answer + 1, answer - 1, answer + 2].filter((x) => x >= 0)
            .filter((x, idx, arr) => arr.indexOf(x) === idx)
            .sort(() => Math.random() - 0.5).slice(0, 4);
          break;
        }
        case 'borrow-ten': {
          const { a, b, answer } = genBorrowTen();
          q.question = `${a} - ${b} = ?（借十法）`;
          q.answer = answer;
          q.options = [answer, answer + 1, answer - 1, answer + 2].filter((x) => x >= 0)
            .filter((x, idx, arr) => arr.indexOf(x) === idx)
            .sort(() => Math.random() - 0.5).slice(0, 4);
          break;
        }
      }
      qs.push(q);
    }
    return qs;
  }, []);

  const startExam = () => {
    const qs = genQuestions(questionCount, examRange);
    setQuestions(qs);
    setCurrentQ(0);
    setUserAnswers(new Map());
    setResults(null);
    setSkipCount(0);
    setStage('exam');
    timer.reset();
    timer.start();
    speak(`考试开始，共 ${questionCount} 题`);
  };

  const [answerFeedback, setAnswerFeedback] = useState<'correct' | 'wrong' | null>(null);
  const batchIdRef = useRef(`batch-${Date.now()}`);

  const handleAnswer = (ans: string) => {
    const q = questions[currentQ];
    const correct = String(ans) === String(q.answer);
    const newAnswers = new Map(userAnswers);
    newAnswers.set(currentQ, ans);
    setUserAnswers(newAnswers);

    if (correct) {
      setAnswerFeedback('correct');
      addResult(q.module, true);
      setTimeout(() => {
        setAnswerFeedback(null);
        if (currentQ < questions.length - 1) {
          setCurrentQ((prev) => prev + 1);
        } else {
          finishExam(newAnswers);
        }
      }, 600);
    } else {
      setAnswerFeedback('wrong');
      addWrong({ module: q.module, question: q.question, wrongAnswer: String(ans), correctAnswer: String(q.answer), batchId: batchIdRef.current });
      addResult(q.module, false);
      speak('回答错误');
      setTimeout(() => {
        setAnswerFeedback(null);
        if (currentQ < questions.length - 1) {
          setCurrentQ((prev) => prev + 1);
        } else {
          finishExam(newAnswers);
        }
      }, 1200);
    }
  };

  const handleSkip = () => {
    const q = questions[currentQ];
    addWrong({ module: q.module, question: q.question, wrongAnswer: '跳过', correctAnswer: String(q.answer), batchId: batchIdRef.current });
    addResult(q.module, false);
    setSkipCount((s) => s + 1);

    if (currentQ < questions.length - 1) {
      setCurrentQ((prev) => prev + 1);
    } else {
      finishExam(userAnswers);
    }
  };

  const finishExam = (answers: Map<number, string>) => {
    timer.stop();
    const correct = questions.filter((q) => {
      const ua = answers.get(q.id);
      return ua !== undefined && ua !== '跳过' && String(ua) === String(q.answer);
    }).length;
    const wrong = questions.filter((q) => {
      const ua = answers.get(q.id);
      return ua === undefined || (ua !== '跳过' && String(ua) !== String(q.answer));
    });

    // Record results
    const moduleBreakdown: Record<string, { correct: number; total: number }> = {};
    questions.forEach((q) => {
      const m = q.module;
      if (!moduleBreakdown[m]) moduleBreakdown[m] = { correct: 0, total: 0 };
      moduleBreakdown[m].total++;
      const ua = answers.get(q.id);
      if (ua !== undefined && ua !== '跳过' && String(ua) === String(q.answer)) {
        moduleBreakdown[m].correct++;
      }
    });

    // Record unanswered questions only (answered ones already recorded in handleAnswer)
    wrong.forEach((q) => {
      const ua = answers.get(q.id);
      if (ua === undefined) {
        addWrong({ module: q.module, question: q.question, wrongAnswer: '未答', correctAnswer: String(q.answer), batchId: batchIdRef.current });
        addResult(q.module, false);
      }
    });

    // Record correct
    questions.forEach((q) => {
      const ua = answers.get(q.id);
      if (ua !== undefined && ua !== '跳过' && String(ua) === String(q.answer)) {
        addResult(q.module, true);
      }
    });

    const examResult: ExamResult = {
      id: '',
      score: correct,
      total: questions.length,
      timeUsed: timer.elapsed,
      timestamp: Date.now(),
      wrongAnswers: wrong.map((q) => {
        const ua = answers.get(q.id) || '(未答)';
        return { id: `wa-${q.id}`, module: q.module, question: q.question, wrongAnswer: String(ua), correctAnswer: String(q.answer), timestamp: Date.now(), correctCount: 0 };
      }),
      moduleBreakdown: moduleBreakdown as ExamResult['moduleBreakdown'],
    };
    setResults(examResult);
    addExamResult(examResult);
    setStage('result');
    speak(`考试结束！答对了 ${correct} 题`);
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${String(sec).padStart(2, '0')}`;
  };

  return (
    <div className="pb-8">
      <div className="flex items-center justify-between mb-4">
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
          onClick={() => navigate('/')}
          className="w-12 h-12 rounded-full bg-white shadow-md flex items-center justify-center text-xl cursor-pointer">🏠</motion.button>
        <h2 className="text-xl font-extrabold">模拟考试</h2>
      </div>

      {/* Config Stage */}
      {stage === 'config' && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="bg-white rounded-3xl p-6 shadow-md mb-6">
            <p className="text-lg font-bold text-center mb-6">📝 考试设置</p>

            <div className="mb-6">
              <p className="text-sm text-kid-subtle mb-3">题目数量</p>
              <div className="flex gap-2">
                {[10, 20, 50].map((n) => (
                  <motion.button key={n} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                    onClick={() => setQuestionCount(n)}
                    className={`flex-1 py-3 rounded-2xl font-bold text-sm cursor-pointer transition-colors ${
                      questionCount === n ? 'bg-kid-primary text-white shadow-md' : 'bg-kid-bg text-kid-subtle'
                    }`}>{n} 题</motion.button>
                ))}
              </div>
            </div>

            <div className="mb-6">
              <p className="text-sm text-kid-subtle mb-3">运算范围</p>
              <div className="flex gap-2">
                {([20, 50, 100] as RangeKey[]).map((r) => (
                  <motion.button key={r} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                    onClick={() => setExamRange(r)}
                    className={`flex-1 py-3 rounded-2xl font-bold text-sm cursor-pointer transition-colors ${
                      examRange === r ? 'bg-kid-blue text-white shadow-md' : 'bg-kid-bg text-kid-subtle'
                    }`}>{r}以内</motion.button>
                ))}
              </div>
            </div>

            <div className="bg-kid-accent/30 rounded-2xl p-4 mb-6">
              <p className="text-sm font-bold">📋 考试范围</p>
              <p className="text-sm text-kid-subtle mt-1">加法、减法、比较大小、单双数、凑十法、借十法</p>
              <p className="text-sm text-kid-subtle">随机出题 · 不会可以跳过</p>
            </div>

            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
              onClick={startExam}
              className="w-full py-4 bg-kid-primary text-white rounded-3xl font-extrabold text-xl shadow-lg shadow-kid-primary/30 cursor-pointer">
              开始考试 🚀
            </motion.button>
          </div>

          {/* Exam history */}
          {examHistory.length > 0 && (
            <div className="bg-white rounded-3xl p-5 shadow-md">
              <p className="text-lg font-bold text-center mb-3">📊 历史成绩</p>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {examHistory.slice(0, 5).map((r, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-kid-bg rounded-xl">
                    <span className="text-xs text-kid-subtle">{new Date(r.timestamp).toLocaleDateString('zh-CN')}</span>
                    <span className="font-bold">{r.score}/{r.total}</span>
                    <span className="text-sm text-kid-subtle">{formatTime(r.timeUsed)}</span>
                    <span className="text-lg font-black text-kid-primary">{Math.round((r.score / r.total) * 100)}分</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Exam Stage */}
      {stage === 'exam' && questions.length > 0 && (
        <motion.div key={`q-${currentQ}`} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }}>
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-bold text-kid-subtle">{currentQ + 1}/{questions.length}</span>
            <span className="text-sm font-bold text-kid-orange">⏱ {formatTime(timer.elapsed)}</span>
          </div>
          <ProgressBar value={currentQ + 1} max={questions.length} color="bg-kid-primary" className="mb-6" />

          <div className="bg-white rounded-3xl p-8 shadow-md mb-6 text-center relative overflow-hidden">
            <p className="text-3xl font-extrabold text-kid-text mb-8">{questions[currentQ].question}</p>

            {answerFeedback && (
              <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                className={`absolute inset-0 flex items-center justify-center rounded-3xl z-10 pointer-events-none ${
                  answerFeedback === 'correct' ? 'bg-kid-green/20' : 'bg-kid-primary/20'
                }`}>
                <span className={`text-5xl font-black ${answerFeedback === 'correct' ? 'text-kid-green' : 'text-kid-primary'}`}>
                  {answerFeedback === 'correct' ? '✓' : '✗'}
                </span>
              </motion.div>
            )}

            {questions[currentQ].options ? (
              <div className="grid grid-cols-2 gap-3">
                {questions[currentQ].options!.map((opt, i) => (
                  <motion.button key={i} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                    onClick={() => !answerFeedback && handleAnswer(String(opt))}
                    className="py-5 bg-kid-bg rounded-2xl text-xl font-extrabold cursor-pointer select-none hover:bg-kid-accent transition-colors min-h-[48px]">
                    {opt}
                  </motion.button>
                ))}
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-2 gap-3">
                  {(() => {
                    const correct = questions[currentQ].answer as number;
                    const opts = [correct, correct + 1, correct - 1, correct + 2]
                      .filter((x) => x >= 0)
                      .filter((x, idx, arr) => arr.indexOf(x) === idx)
                      .sort(() => Math.random() - 0.5);
                    return opts.map((opt, i) => (
                      <motion.button key={i} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                        onClick={() => !answerFeedback && handleAnswer(String(opt))}
                        className="py-5 bg-kid-bg rounded-2xl text-xl font-extrabold cursor-pointer select-none hover:bg-kid-accent transition-colors min-h-[48px]">
                        {opt}
                      </motion.button>
                    ));
                  })()}
                </div>
              </div>
            )}

            <div className="flex gap-3 justify-center mt-6">
              {!answerFeedback && (
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                  onClick={handleSkip}
                  className="px-6 py-3 bg-gray-100 text-kid-subtle rounded-2xl font-bold text-sm cursor-pointer hover:bg-gray-200">
                  不会做，跳过 ⏭
                </motion.button>
              )}
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                onClick={() => finishExam(userAnswers)}
                className="px-6 py-3 bg-kid-orange/20 text-kid-orange rounded-2xl font-bold text-sm cursor-pointer hover:bg-kid-orange/30">
                交卷 📮
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Result Stage */}
      {stage === 'result' && results && (
        <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
          <div className="bg-white rounded-3xl p-8 shadow-md text-center mb-6">
            <p className="text-4xl mb-4">
              {results.score >= questions.length * 0.8 ? '🎉' : results.score >= questions.length * 0.6 ? '😊' : '💪'}
            </p>
            <p className="text-2xl font-extrabold text-kid-text mb-2">考试完成！</p>

            <div className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-kid-primary to-kid-orange my-6">
              {Math.round((results.score / results.total) * 100)}
            </div>
            <p className="text-lg text-kid-subtle">分</p>

            <div className="grid grid-cols-4 gap-3 mt-6 mb-6">
              <div className="bg-kid-green/10 rounded-2xl p-3">
                <p className="text-2xl font-black text-kid-green">{results.score}</p>
                <p className="text-xs text-kid-subtle">正确</p>
              </div>
              <div className="bg-kid-primary/10 rounded-2xl p-3">
                <p className="text-2xl font-black text-kid-primary">{results.wrongAnswers.length}</p>
                <p className="text-xs text-kid-subtle">错误</p>
              </div>
              <div className="bg-kid-orange/10 rounded-2xl p-3">
                <p className="text-2xl font-black text-kid-orange">{skipCount}</p>
                <p className="text-xs text-kid-subtle">跳过</p>
              </div>
              <div className="bg-kid-blue/10 rounded-2xl p-3">
                <p className="text-2xl font-black text-kid-blue">{formatTime(results.timeUsed)}</p>
                <p className="text-xs text-kid-subtle">用时</p>
              </div>
            </div>

            {(results.wrongAnswers.length > 0 || skipCount > 0) && (
              <p className="text-sm text-kid-subtle mb-6">
                错题和跳过的题已自动加入错题本 📖
              </p>
            )}

            <div className="flex gap-3">
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                onClick={() => setStage('config')}
                className="flex-1 py-4 bg-kid-bg rounded-2xl font-bold cursor-pointer">
                再来一次
              </motion.button>
              {(results.wrongAnswers.length > 0 || skipCount > 0) && (
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                  onClick={() => navigate('/wrong-answers')}
                  className="flex-1 py-4 bg-kid-orange text-white rounded-2xl font-bold cursor-pointer shadow-md">
                  查看错题本
                </motion.button>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
