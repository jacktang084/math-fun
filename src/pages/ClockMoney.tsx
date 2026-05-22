import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import VoiceButton from '../components/VoiceButton';
import RewardEffect from '../components/RewardEffect';
import ProgressBar from '../components/ProgressBar';
import { useSpeech } from '../hooks/useSpeech';
import { useProgressStore } from '../stores/progressStore';
import { useWrongAnswerStore } from '../stores/wrongAnswerStore';
import { randInt } from '../utils/math';

type Mode = 'clock-learn' | 'clock-quiz' | 'money-convert' | 'money-shop';

const rmbNotes = [
  { value: 100, label: '100元', color: '#DC2626', bg: '#FEE2E2', w: 140, h: 70, emoji: '💯' },
  { value: 50, label: '50元', color: '#16A34A', bg: '#DCFCE7', w: 135, h: 65, emoji: '💵' },
  { value: 20, label: '20元', color: '#92400E', bg: '#FEF3C7', w: 130, h: 60, emoji: '💵' },
  { value: 10, label: '10元', color: '#2563EB', bg: '#DBEAFE', w: 125, h: 55, emoji: '💵' },
  { value: 5, label: '5元', color: '#7C3AED', bg: '#EDE9FE', w: 120, h: 50, emoji: '🪙' },
  { value: 1, label: '1元', color: '#65A30D', bg: '#ECFCCB', w: 115, h: 45, emoji: '🪙' },
  { value: 0.5, label: '5角', color: '#D97706', bg: '#FEF3C7', w: 100, h: 40, emoji: '🪙' },
];

export default function ClockMoney() {
  const navigate = useNavigate();
  const { speak } = useSpeech();
  const addResult = useProgressStore((s) => s.addResult);
  const addStar = useProgressStore((s) => s.addStar);
  const addWrong = useWrongAnswerStore((s) => s.addWrongAnswer);

  const [mode, setMode] = useState<Mode>('clock-learn');
  const [score, setScore] = useState(0);
  const [total, setTotal] = useState(0);
  const [showReward, setShowReward] = useState(false);

  // Clock state
  const [hour, setHour] = useState(3);
  const [minute, setMinute] = useState(0);
  const [targetHour, setTargetHour] = useState(0);
  const [targetMinute, setTargetMinute] = useState(0);
  const [clockFeedback, setClockFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [draggingHand, setDraggingHand] = useState<'hour' | 'minute' | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Money state
  const [price, setPrice] = useState(0);
  const [paid, setPaid] = useState<{ value: number; label: string }[]>([]);
  const [shopItems] = useState([
    { name: '🍎 苹果', price: 2.5 },
    { name: '📒 笔记本', price: 5 },
    { name: '✏️ 铅笔', price: 1.5 },
    { name: '🍰 蛋糕', price: 12 },
    { name: '🎒 书包', price: 45 },
    { name: '🧸 玩具熊', price: 28 },
  ]);

  // Convert mode
  const [convertAmount, setConvertAmount] = useState(10);

  // Clock calculation
  const hourAngle = ((hour % 12) / 12) * 360 - 90;
  const minuteAngle = (minute / 60) * 360 - 90;

  const getTimeFromSvg = useCallback((clientX: number, clientY: number, isMinute: boolean) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    let angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
    if (angle < 0) angle += 360;
    if (isMinute) {
      const m = Math.round(angle / 6) % 60;
      setMinute(m);
      const h = hour % 12;
      setHour(h);
    } else {
      // Hour: snap to nearest hour marker (30 deg per hour), but minute influences fine position
      const h = Math.round(angle / 30) % 12;
      setHour(h === 0 ? 12 : h);
    }
  }, [hour]);

  const handleClockPointer = (e: React.PointerEvent) => {
    e.preventDefault();
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    // scale dist to SVG units (viewBox 240)
    const svgDist = dist / (rect.width / 240);
    // Closer to center = hour hand (shorter), farther = minute hand (longer)
    const isMinute = svgDist > 60;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    setDraggingHand(isMinute ? 'minute' : 'hour');
    getTimeFromSvg(e.clientX, e.clientY, isMinute);
  };

  const handleClockMove = (e: React.PointerEvent) => {
    if (!draggingHand) return;
    getTimeFromSvg(e.clientX, e.clientY, draggingHand === 'minute');
  };

  const handleClockUp = () => setDraggingHand(null);

  const newClockQuiz = useCallback(() => {
    const h = randInt(1, 12);
    const m = randInt(0, 11) * 5;
    setTargetHour(h);
    setTargetMinute(m);
    setClockFeedback(null);
    setHour(randInt(1, 12));
    setMinute(0);
    speak(m === 0 ? `请把时钟调到 ${h} 点整` : `请把时钟调到 ${h} 点 ${m} 分`);
  }, [speak]);

  const newShopItem = useCallback(() => {
    const item = shopItems[randInt(0, shopItems.length - 1)];
    setPrice(item.price);
    setPaid([]);
    speak(`${item.name}，价格 ${item.price} 元，请付款`);
  }, [speak, shopItems]);

  const checkClock = () => {
    const correct = hour === targetHour && Math.abs(minute - targetMinute) <= 2;
    setClockFeedback(correct ? 'correct' : 'wrong');
    setTotal((t) => t + 1);
    if (correct) {
      addResult('clock-money', true);
      setScore((s) => s + 1);
      speak('时间调对了！');
      if ((score + 1) % 5 === 0) { setShowReward(true); addStar('clock-money'); }
      setTimeout(() => newClockQuiz(), 2000);
    } else {
      addResult('clock-money', false);
      speak('再试试');
      setTimeout(() => { setClockFeedback(null); }, 1500);
    }
  };

  const skipClock = () => {
    addWrong({ module: 'clock-money', question: `调到 ${targetHour}:${String(targetMinute).padStart(2, '0')}`, wrongAnswer: '跳过', correctAnswer: `${targetHour}:${String(targetMinute).padStart(2, '0')}` });
    addResult('clock-money', false);
    setTotal((t) => t + 1);
    newClockQuiz();
  };

  const addMoney = (value: number, label: string) => {
    setPaid((prev) => [...prev, { value, label }]);
  };

  const totalPaid = paid.reduce((sum, p) => sum + p.value, 0);
  const change = Math.round((totalPaid - price) * 10) / 10;

  return (
    <div className="pb-8">
      <RewardEffect show={showReward} onComplete={() => setShowReward(false)} />

      <div className="flex items-center justify-between mb-4">
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
          onClick={() => navigate('/')}
          className="w-12 h-12 rounded-full bg-white shadow-md flex items-center justify-center text-xl cursor-pointer">🏠</motion.button>
        <h2 className="text-xl font-extrabold">钟表与人民币</h2>
        <VoiceButton text="我们来认识时间和钱币" />
      </div>

      <div className="flex items-center gap-3 mb-4">
        <span className="text-sm font-bold text-kid-subtle">{score}/{total} 题</span>
        <ProgressBar value={score} max={Math.max(total, 1)} color="bg-kid-blue" />
      </div>

      <div className="grid grid-cols-2 gap-2 mb-6">
        {([
          ['clock-learn', '🕐 认识钟表'],
          ['clock-quiz', '🎯 调时间'],
          ['money-convert', '🔄 换算'],
          ['money-shop', '🛒 购物'],
        ] as const).map(([m, label]) => (
          <motion.button key={m} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.95 }}
            onClick={() => {
              setMode(m as Mode);
              if (m === 'clock-quiz') newClockQuiz();
              if (m === 'money-shop') newShopItem();
            }}
            className={`py-3 rounded-2xl font-bold text-sm cursor-pointer select-none min-h-[48px] transition-colors ${
              mode === m ? 'bg-kid-blue text-white shadow-md' : 'bg-white text-kid-subtle shadow-sm'
            }`}>{label}</motion.button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* Clock Learn */}
        {mode === 'clock-learn' && (
          <motion.div key="clock-learn" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="bg-white rounded-3xl p-6 shadow-md">
              <p className="text-center text-sm text-kid-subtle mb-4">拖动指针来认识时间</p>
              <svg ref={svgRef} viewBox="0 0 240 240" className="w-60 h-60 mx-auto mb-4"
                onPointerDown={(e) => handleClockPointer(e)}
                onPointerMove={handleClockMove} onPointerUp={handleClockUp} onPointerLeave={handleClockUp}>
                {/* Clock face */}
                <circle cx="120" cy="120" r="110" fill="#FFF8F0" stroke="#60A5FA" strokeWidth="4" />
                {/* Hour markers */}
                {Array.from({ length: 12 }, (_, i) => {
                  const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
                  const outerR = 100, innerR = 92;
                  return (
                    <line key={i}
                      x1={120 + Math.cos(angle) * innerR} y1={120 + Math.sin(angle) * innerR}
                      x2={120 + Math.cos(angle) * outerR} y2={120 + Math.sin(angle) * outerR}
                      stroke="#2D3436" strokeWidth="3" strokeLinecap="round" />
                  );
                })}
                {/* Numbers */}
                {Array.from({ length: 12 }, (_, i) => {
                  const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
                  const r = 82;
                  const label = i === 0 ? '12' : String(i);
                  return (
                    <text key={i} x={120 + Math.cos(angle) * r} y={120 + Math.sin(angle) * r + 8}
                      textAnchor="middle" fontSize="16" fontWeight="bold" fill="#2D3436">{label}</text>
                  );
                })}
                {/* Hour hand */}
                <line x1="120" y1="120"
                  x2={120 + Math.cos(hourAngle * Math.PI / 180) * 55}
                  y2={120 + Math.sin(hourAngle * Math.PI / 180) * 55}
                  stroke="#2D3436" strokeWidth="5" strokeLinecap="round" />
                {/* Minute hand */}
                <line x1="120" y1="120"
                  x2={120 + Math.cos(minuteAngle * Math.PI / 180) * 85}
                  y2={120 + Math.sin(minuteAngle * Math.PI / 180) * 85}
                  stroke="#FF6B6B" strokeWidth="3" strokeLinecap="round" />
                {/* Center dot */}
                <circle cx="120" cy="120" r="5" fill="#2D3436" />
                {/* Invisible large hit area for dragging */}
                <circle cx="120" cy="120" r="95" fill="transparent" style={{ cursor: 'pointer' }} />
              </svg>
              <p className="text-center text-3xl font-black">
                {hour}:{String(minute).padStart(2, '0')}
              </p>
              <VoiceButton text={minute === 0 ? `现在是 ${hour} 点整` : `现在是 ${hour} 点 ${minute} 分`} className="mx-auto mt-3" />
            </div>
          </motion.div>
        )}

        {/* Clock Quiz */}
        {mode === 'clock-quiz' && (
          <motion.div key="clock-quiz" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="bg-white rounded-3xl p-6 shadow-md">
              <p className="text-center text-lg text-kid-subtle mb-2">请调到这个时间</p>
              <motion.p key={`${targetHour}-${targetMinute}`} initial={{ scale: 0 }} animate={{ scale: 1 }}
                className="text-center text-4xl font-black text-kid-blue mb-4">
                {targetHour}:{String(targetMinute).padStart(2, '0')}
              </motion.p>

              <svg ref={svgRef} viewBox="0 0 240 240" className="w-60 h-60 mx-auto mb-4"
                onPointerDown={(e) => handleClockPointer(e)}
                onPointerMove={handleClockMove} onPointerUp={handleClockUp} onPointerLeave={handleClockUp}>
                <circle cx="120" cy="120" r="110" fill="#FFF8F0" stroke="#60A5FA" strokeWidth="4" />
                {Array.from({ length: 12 }, (_, i) => {
                  const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
                  return (
                    <line key={i}
                      x1={120 + Math.cos(angle) * 92} y1={120 + Math.sin(angle) * 92}
                      x2={120 + Math.cos(angle) * 100} y2={120 + Math.sin(angle) * 100}
                      stroke="#2D3436" strokeWidth="3" strokeLinecap="round" />
                  );
                })}
                {Array.from({ length: 12 }, (_, i) => {
                  const angle = (i / 12) * Math.PI * 2 - Math.PI / 2;
                  const label = i === 0 ? '12' : String(i);
                  return (
                    <text key={i} x={120 + Math.cos(angle) * 82} y={120 + Math.sin(angle) * 82 + 8}
                      textAnchor="middle" fontSize="16" fontWeight="bold" fill="#2D3436">{label}</text>
                  );
                })}
                <line x1="120" y1="120"
                  x2={120 + Math.cos(hourAngle * Math.PI / 180) * 55}
                  y2={120 + Math.sin(hourAngle * Math.PI / 180) * 55}
                  stroke="#2D3436" strokeWidth="5" strokeLinecap="round" style={{ cursor: 'pointer' }} />
                <line x1="120" y1="120"
                  x2={120 + Math.cos(minuteAngle * Math.PI / 180) * 85}
                  y2={120 + Math.sin(minuteAngle * Math.PI / 180) * 85}
                  stroke="#FF6B6B" strokeWidth="3" strokeLinecap="round" style={{ cursor: 'pointer' }} />
                <circle cx="120" cy="120" r="5" fill="#2D3436" />
                <circle cx="120" cy="120" r="95" fill="transparent" style={{ cursor: 'pointer' }} />
              </svg>

              <p className="text-center text-2xl font-bold mb-4">
                {hour}:{String(minute).padStart(2, '0')}
              </p>

              <div className="flex gap-2">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                  onClick={checkClock}
                  className="flex-1 py-3 bg-kid-green text-white rounded-2xl font-extrabold text-lg cursor-pointer shadow-md">
                  确认 ✓
                </motion.button>
                {clockFeedback !== 'correct' && (
                  <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                    onClick={skipClock}
                    className="px-6 py-3 bg-gray-100 text-kid-subtle rounded-2xl font-bold cursor-pointer">
                    跳过
                  </motion.button>
                )}
              </div>

              {clockFeedback && (
                <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className={`text-center mt-4 text-xl font-bold ${clockFeedback === 'correct' ? 'text-kid-green' : 'text-kid-primary'}`}>
                  {clockFeedback === 'correct' ? '⭐ 答对了！⭐' : '再试试'}
                </motion.p>
              )}
            </div>
          </motion.div>
        )}

        {/* Money Convert */}
        {mode === 'money-convert' && (
          <motion.div key="money-convert" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="bg-white rounded-3xl p-6 shadow-md">
              <p className="text-center text-lg font-bold mb-4">面值换算</p>

              {/* Source selection */}
              <p className="text-sm text-kid-subtle mb-2 text-center">选择要换算的面值</p>
              <div className="flex flex-wrap justify-center gap-2 mb-6">
                {[100, 50, 20, 10, 5, 1].map((v) => (
                  <motion.button key={v} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                    onClick={() => setConvertAmount(v)}
                    className={`px-4 py-3 rounded-2xl font-bold text-sm cursor-pointer transition-colors min-h-[48px] ${
                      convertAmount === v ? 'bg-kid-blue text-white shadow-md' : 'bg-kid-bg text-kid-subtle'
                    }`}>{v}元</motion.button>
                ))}
              </div>

              {/* Source note display */}
              <div className="flex justify-center mb-4">
                <svg width="130" height="55" viewBox="0 0 130 55" className="rounded-lg shadow-sm"
                  style={{ background: rmbNotes.find((n) => n.value === convertAmount)?.bg || '#FEE2E2' }}>
                  <rect width="130" height="55" rx="8" fill={rmbNotes.find((n) => n.value === convertAmount)?.color || '#DC2626'} />
                  <rect x="2" y="2" width="126" height="51" rx="6" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1" />
                  <text x="65" y="38" textAnchor="middle" fill="white" fontSize="24" fontWeight="bold">{convertAmount}元</text>
                </svg>
              </div>

              <p className="text-center text-3xl mb-4">⬇️ 可以换成 ⬇️</p>

              {/* Conversion results */}
              <div className="space-y-2">
                {convertAmount === 100 && (
                  <>
                    <ConversionRow amount={100} target={50} count={2} notes={rmbNotes} />
                    <ConversionRow amount={100} target={20} count={5} notes={rmbNotes} />
                    <ConversionRow amount={100} target={10} count={10} notes={rmbNotes} />
                    <ConversionRow amount={100} target={1} count={100} notes={rmbNotes} />
                  </>
                )}
                {convertAmount === 50 && (
                  <>
                    <ComboRow label="2张20元 + 1张10元" notes={rmbNotes} targets={[20, 20, 10]} />
                    <ConversionRow amount={50} target={10} count={5} notes={rmbNotes} />
                    <ConversionRow amount={50} target={1} count={50} notes={rmbNotes} />
                  </>
                )}
                {convertAmount === 20 && (
                  <>
                    <ConversionRow amount={20} target={10} count={2} notes={rmbNotes} />
                    <ConversionRow amount={20} target={1} count={20} notes={rmbNotes} />
                  </>
                )}
                {convertAmount === 10 && (
                  <ConversionRow amount={10} target={1} count={10} notes={rmbNotes} />
                )}
                {convertAmount === 5 && (
                  <ConversionRow amount={5} target={1} count={5} notes={rmbNotes} />
                )}
                {convertAmount === 1 && (
                  <div className="bg-kid-bg rounded-2xl p-4">
                    <p className="text-center text-lg font-bold mb-2">1元 = 2张 <span className="text-amber-700">5角</span></p>
                    <div className="flex justify-center gap-2">
                      {[1, 2].map((i) => (
                        <motion.div key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.1 }}
                          className="w-16 h-10 bg-amber-100 rounded-lg flex items-center justify-center text-sm font-bold text-amber-700 shadow-sm border border-amber-300">
                          5角
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* Money Shop */}
        {mode === 'money-shop' && (
          <motion.div key="money-shop" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="bg-white rounded-3xl p-6 shadow-md">
              <p className="text-center text-lg font-bold mb-4">
                🛒 价格 <span className="text-kid-primary text-2xl">{price} 元</span>
              </p>

              <div className="grid grid-cols-3 gap-2 mb-4">
                {rmbNotes.map((note) => (
                  <motion.button key={note.value} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                    onClick={() => addMoney(note.value, note.label)}
                    className="py-2 rounded-xl text-center font-bold text-sm cursor-pointer select-none min-h-[48px]"
                    style={{ backgroundColor: note.bg }}>
                    <div className="text-lg">{note.emoji}</div>
                    <div className="text-xs">{note.label}</div>
                  </motion.button>
                ))}
              </div>

              <div className="bg-kid-bg rounded-2xl p-4 min-h-[60px]">
                <p className="text-sm text-kid-subtle mb-2">已付：</p>
                <div className="flex flex-wrap gap-1">
                  {paid.map((p, i) => (
                    <span key={i} className="px-2 py-1 bg-white rounded-lg text-xs font-bold shadow-sm">{p.label}</span>
                  ))}
                </div>
                <p className="text-right text-xl font-black mt-2">合计：{totalPaid} 元</p>
              </div>

              {totalPaid >= price && (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                  className="bg-kid-green/10 rounded-2xl p-4 mt-4 text-center">
                  {change === 0 ? (
                    <p className="text-xl font-bold text-kid-green">正好！不用找零 ⭐</p>
                  ) : (
                    <p className="text-xl font-bold text-kid-green">找零：{change} 元</p>
                  )}
                </motion.div>
              )}

              <div className="flex gap-2 mt-4">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                  onClick={() => setPaid([])}
                  className="flex-1 py-3 bg-gray-100 rounded-2xl font-bold cursor-pointer">重新付</motion.button>
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                  onClick={() => { addResult('clock-money', true); setScore((s) => s + 1); setTotal((t) => t + 1); newShopItem(); }}
                  className="flex-1 py-3 bg-kid-green text-white rounded-2xl font-bold cursor-pointer">下一题</motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Helper components for Money Convert

interface NoteInfo {
  value: number;
  label: string;
  color: string;
  bg: string;
  w: number;
  h: number;
  emoji: string;
}

function ConversionRow({ amount, target, count, notes }: { amount: number; target: number; count: number; notes: NoteInfo[] }) {
  const targetNote = notes.find((n) => n.value === target);
  if (!targetNote) return null;
  return (
    <div className="bg-kid-bg rounded-2xl p-3">
      <p className="text-center font-bold mb-2">
        1张{amount}元 = <span className="text-kid-blue text-lg">{count}张</span>
      </p>
      <div className="flex flex-wrap justify-center gap-1">
        {Array.from({ length: Math.min(count, 20) }, (_, i) => (
          <motion.div key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.03 }}>
            <svg width={Math.max(30, targetNote.w / 2.5)} height={Math.max(15, targetNote.h / 2.5)}
              viewBox={`0 0 ${targetNote.w} ${targetNote.h}`} className="rounded shadow-sm">
              <rect width={targetNote.w} height={targetNote.h} rx="6" fill={targetNote.color} />
              <text x={targetNote.w / 2} y={targetNote.h / 2 + 5} textAnchor="middle" fill="white"
                fontSize={targetNote.h > 50 ? '16' : '12'} fontWeight="bold">{targetNote.label}</text>
            </svg>
          </motion.div>
        ))}
        {count > 20 && <span className="text-sm text-kid-subtle self-end">...×{count}</span>}
      </div>
    </div>
  );
}

function ComboRow({ label, notes, targets }: { label: string; notes: NoteInfo[]; targets: number[] }) {
  return (
    <div className="bg-kid-bg rounded-2xl p-3">
      <p className="text-center font-bold mb-2">{label}</p>
      <div className="flex justify-center gap-2 flex-wrap">
        {targets.map((t, i) => {
          const note = notes.find((n) => n.value === t);
          if (!note) return null;
          return (
            <motion.div key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.1 }}>
              <svg width={Math.max(30, note.w / 2.5)} height={Math.max(15, note.h / 2.5)}
                viewBox={`0 0 ${note.w} ${note.h}`} className="rounded shadow-sm">
                <rect width={note.w} height={note.h} rx="6" fill={note.color} />
                <text x={note.w / 2} y={note.h / 2 + 5} textAnchor="middle" fill="white"
                  fontSize={note.h > 50 ? '16' : '12'} fontWeight="bold">{note.label}</text>
              </svg>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
