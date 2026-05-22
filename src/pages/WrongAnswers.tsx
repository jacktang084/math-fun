import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useSpeech } from '../hooks/useSpeech';
import { useWrongAnswerStore } from '../stores/wrongAnswerStore';
import type { MathModule } from '../types';

const moduleLabels: Record<string, { label: string; emoji: string; color: string }> = {
  numbers: { label: '识数', emoji: '🔢', color: 'bg-kid-primary/10 text-kid-primary' },
  compare: { label: '比较', emoji: '🐊', color: 'bg-kid-orange/10 text-kid-orange' },
  'odd-even': { label: '单双数', emoji: '👫', color: 'bg-kid-purple/10 text-kid-purple' },
  arithmetic: { label: '算术', emoji: '➕', color: 'bg-kid-green/10 text-kid-green' },
  'clock-money': { label: '钟表钱币', emoji: '🕐', color: 'bg-kid-blue/10 text-kid-blue' },
  multiplication: { label: '乘除法', emoji: '✖️', color: 'bg-kid-pink/10 text-kid-pink' },
  sudoku: { label: '数独', emoji: '🧩', color: 'bg-kid-secondary/10 text-kid-secondary' },
};

interface BatchGroup {
  batchId: string;
  label: string;
  items: typeof wrongAnswerSample;
  date: string;
}

const wrongAnswerSample: any[] = [];

export default function WrongAnswers() {
  const navigate = useNavigate();
  const { speak } = useSpeech();
  const { wrongAnswers, recordCorrect, removeWrongAnswer } = useWrongAnswerStore();
  const [filter, setFilter] = useState<MathModule | 'all'>('all');
  const [expandedBatch, setExpandedBatch] = useState<string | null>(null);

  // Group by batchId
  const batches = useMemo(() => {
    const groups = new Map<string, BatchGroup>();
    wrongAnswers.forEach((wa) => {
      const batchId = wa.batchId || 'practice';
      if (!groups.has(batchId)) {
        const isExam = batchId !== 'practice';
        const date = new Date(wa.timestamp).toLocaleDateString('zh-CN');
        groups.set(batchId, {
          batchId,
          label: isExam ? `📝 考试 ${date}` : `📖 练习 ${date}`,
          items: [],
          date,
        });
      }
      const group = groups.get(batchId)!;
      group.items.push(wa);
      if (wa.timestamp < new Date(group.date).getTime()) {
        group.date = new Date(wa.timestamp).toLocaleDateString('zh-CN');
      }
    });
    // Sort: newest first
    return Array.from(groups.values()).sort((a, b) => {
      const aExam = a.batchId !== 'practice' ? 1 : 0;
      const bExam = b.batchId !== 'practice' ? 1 : 0;
      if (aExam !== bExam) return bExam - aExam;
      return a.items[0]?.timestamp > b.items[0]?.timestamp ? -1 : 1;
    });
  }, [wrongAnswers]);

  const filteredBatches = batches.map((batch) => ({
    ...batch,
    items: filter === 'all' ? batch.items : batch.items.filter((wa) => wa.module === filter),
  })).filter((batch) => batch.items.length > 0);

  const modules = [...new Set(wrongAnswers.map((wa) => wa.module))];
  const totalWrong = wrongAnswers.length;

  return (
    <div className="pb-8">
      <div className="flex items-center justify-between mb-4">
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
          onClick={() => navigate('/')}
          className="w-12 h-12 rounded-full bg-white shadow-md flex items-center justify-center text-xl cursor-pointer">🏠</motion.button>
        <h2 className="text-xl font-extrabold">错题本</h2>
        <div className="w-12" />
      </div>

      {totalWrong === 0 ? (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="text-center py-16">
          <p className="text-6xl mb-4">🌟</p>
          <p className="text-2xl font-extrabold text-kid-green">没有错题！</p>
          <p className="text-kid-subtle mt-2">继续加油，保持好成绩</p>
        </motion.div>
      ) : (
        <>
          {/* Filter tabs */}
          <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1">
            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={() => setFilter('all')}
              className={`flex-shrink-0 px-4 py-2 rounded-2xl text-sm font-bold cursor-pointer transition-colors ${
                filter === 'all' ? 'bg-kid-text text-white' : 'bg-white text-kid-subtle'
              }`}>📚 全部 ({totalWrong})</motion.button>
            {modules.map((m) => {
              const info = moduleLabels[m] || { label: m, emoji: '📝', color: 'bg-gray-100' };
              const count = wrongAnswers.filter((wa) => wa.module === m).length;
              return (
                <motion.button key={m} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={() => setFilter(m)}
                  className={`flex-shrink-0 px-3 py-2 rounded-2xl text-sm font-bold cursor-pointer transition-colors ${
                    filter === m ? info.color : 'bg-white text-kid-subtle'
                  }`}>
                  {info.emoji} {info.label}({count})
                </motion.button>
              );
            })}
          </div>

          {/* Batch groups */}
          <div className="space-y-4">
            {filteredBatches.map((batch) => (
              <div key={batch.batchId} className="bg-white rounded-3xl shadow-sm overflow-hidden">
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => setExpandedBatch(expandedBatch === batch.batchId ? null : batch.batchId)}
                  className="w-full p-4 flex items-center justify-between cursor-pointer">
                  <div className="text-left">
                    <p className="font-extrabold text-kid-text">{batch.label}</p>
                    <p className="text-xs text-kid-subtle">{batch.items.length} 道错题</p>
                  </div>
                  <span className="text-xl">{expandedBatch === batch.batchId ? '▼' : '▶'}</span>
                </motion.button>

                {expandedBatch === batch.batchId && (
                  <div className="px-4 pb-4 space-y-2">
                    {batch.items.map((wa) => {
                      const info = moduleLabels[wa.module] || { label: wa.module, emoji: '📝', color: 'bg-gray-100' };
                      return (
                        <motion.div key={wa.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                          className="bg-kid-bg rounded-2xl p-3">
                          <div className="flex items-center gap-2 mb-2">
                            <span className={`text-xs px-2 py-0.5 rounded-lg font-bold ${info.color}`}>
                              {info.emoji} {info.label}
                            </span>
                          </div>
                          <p className="text-base font-bold text-kid-text mb-2">{wa.question}</p>
                          <div className="grid grid-cols-2 gap-2 mb-2">
                            <div className="bg-kid-primary/5 rounded-xl p-2 text-center">
                              <p className="text-xs text-kid-subtle">你的答案</p>
                              <p className="text-lg font-bold text-kid-primary line-through">{wa.wrongAnswer}</p>
                            </div>
                            <div className="bg-kid-green/5 rounded-xl p-2 text-center">
                              <p className="text-xs text-kid-subtle">正确答案</p>
                              <p className="text-lg font-bold text-kid-green">{wa.correctAnswer}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-kid-subtle">已复习 {wa.correctCount}/3 次</span>
                            <div className="flex-1" />
                            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                              onClick={() => { recordCorrect(wa.id); speak('复习完成'); }}
                              className="px-3 py-1.5 bg-kid-green text-white rounded-xl text-xs font-bold cursor-pointer">
                              ✅
                            </motion.button>
                            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                              onClick={() => removeWrongAnswer(wa.id)}
                              className="px-3 py-1.5 bg-gray-100 rounded-xl text-xs font-bold cursor-pointer">
                              🗑
                            </motion.button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
