import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import VoiceButton from '../components/VoiceButton';
import RewardEffect from '../components/RewardEffect';
import { useSpeech } from '../hooks/useSpeech';
import { useProgressStore } from '../stores/progressStore';
import { generateSudoku6, generateSudoku9 } from '../utils/math';
import type { SudokuSize } from '../types';

export default function Sudoku() {
  const navigate = useNavigate();
  const { speak } = useSpeech();
  const addResult = useProgressStore((s) => s.addResult);
  const addStar = useProgressStore((s) => s.addStar);

  const [size, setSize] = useState<SudokuSize>(6);
  const [puzzle, setPuzzle] = useState<number[][]>([]);
  const [solution, setSolution] = useState<number[][]>([]);
  const [userGrid, setUserGrid] = useState<number[][]>([]);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [conflicts, setConflicts] = useState<Set<string>>(new Set());
  const [completed, setCompleted] = useState(false);
  const [showReward, setShowReward] = useState(false);
  const [errorCells, setErrorCells] = useState<Set<string>>(new Set());

  const boxRows = size === 6 ? 2 : 3;
  const boxCols = size === 6 ? 3 : 3;

  const newGame = useCallback((s: SudokuSize) => {
    const { puzzle: p, solution: sol } = s === 6 ? generateSudoku6() : generateSudoku9();
    setPuzzle(p);
    setSolution(sol);
    setUserGrid(p.map((row) => [...row]));
    setSelected(null);
    setConflicts(new Set());
    setCompleted(false);
    setErrorCells(new Set());
    setSize(s);
  }, []);

  useEffect(() => { newGame(6); }, []);

  const isGiven = (r: number, c: number) => puzzle[r]?.[c] !== 0;

  const findConflicts = (grid: number[][], row: number, col: number, val: number): string[] => {
    if (val === 0) return [];
    const cfl: string[] = [];
    for (let i = 0; i < size; i++) {
      if (i !== col && grid[row][i] === val) cfl.push(`${row}-${i}`);
      if (i !== row && grid[i][col] === val) cfl.push(`${i}-${col}`);
    }
    const br = Math.floor(row / boxRows) * boxRows;
    const bc = Math.floor(col / boxCols) * boxCols;
    for (let r = br; r < br + boxRows; r++) {
      for (let c = bc; c < bc + boxCols; c++) {
        if (r !== row && c !== col && grid[r][c] === val) cfl.push(`${r}-${c}`);
      }
    }
    return cfl;
  };

  const recalcConflicts = (grid: number[][]) => {
    const cf = new Set<string>();
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] === 0) continue;
        const cfls = findConflicts(grid, r, c, grid[r][c]);
        if (cfls.length > 0) {
          cf.add(`${r}-${c}`);
          cfls.forEach((key) => cf.add(key));
        }
      }
    }
    setConflicts(cf);
  };

  const handleCellClick = (r: number, c: number) => {
    if (isGiven(r, c)) return;
    setSelected([r, c]);
  };

  const handleNumberInput = (num: number) => {
    if (!selected) return;
    const [r, c] = selected;
    if (isGiven(r, c)) return;

    const newGrid = userGrid.map((row) => [...row]);
    if (newGrid[r][c] === num) {
      newGrid[r][c] = 0;
    } else {
      newGrid[r][c] = num;
    }
    setUserGrid(newGrid);
    recalcConflicts(newGrid);

    // Check error
    if (num !== 0 && num !== solution[r][c]) {
      const err = new Set(errorCells);
      err.add(`${r}-${c}`);
      setErrorCells(err);
    } else {
      const err = new Set(errorCells);
      err.delete(`${r}-${c}`);
      setErrorCells(err);
    }

    // Check completion
    const isFull = newGrid.every((row) => row.every((cell) => cell !== 0));
    if (isFull) {
      const isCorrect = newGrid.every((row, ri) =>
        row.every((cell, ci) => cell === solution[ri]?.[ci])
      );
      if (isCorrect) {
        setCompleted(true);
        setShowReward(true);
        addResult('sudoku', true);
        addStar('sudoku');
        speak('恭喜完成数独！');
      }
    }
  };

  const handleHint = () => {
    if (!selected) return;
    const [r, c] = selected;
    if (isGiven(r, c)) return;
    const newGrid = userGrid.map((row) => [...row]);
    newGrid[r][c] = solution[r][c];
    setUserGrid(newGrid);
    recalcConflicts(newGrid);
    setErrorCells((prev) => { const n = new Set(prev); n.delete(`${r}-${c}`); return n; });
    speak('这里填 ' + solution[r][c]);
  };

  const isConflicted = (r: number, c: number) => conflicts.has(`${r}-${c}`);
  const isError = (r: number, c: number) => errorCells.has(`${r}-${c}`);

  return (
    <div className="pb-8">
      <RewardEffect show={showReward} onComplete={() => setShowReward(false)} />

      <div className="flex items-center justify-between mb-4">
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
          onClick={() => navigate('/')}
          className="w-12 h-12 rounded-full bg-white shadow-md flex items-center justify-center text-xl cursor-pointer">🏠</motion.button>
        <h2 className="text-xl font-extrabold">数独</h2>
        <VoiceButton text="我们来玩数独" />
      </div>

      {/* Size selector */}
      <div className="flex gap-2 mb-4">
        {([6, 9] as const).map((s) => (
          <motion.button key={s} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={() => newGame(s)}
            className={`flex-1 py-3 rounded-2xl font-bold cursor-pointer select-none min-h-[48px] transition-colors ${
              size === s ? 'bg-kid-secondary text-white shadow-md' : 'bg-white text-kid-subtle shadow-sm'
            }`}>{s}×{s} 宫格</motion.button>
        ))}
        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
          onClick={() => newGame(size)}
          className="px-4 py-3 bg-white rounded-2xl font-bold cursor-pointer shadow-sm">🔄</motion.button>
      </div>

      {/* Board */}
      <div className="bg-white rounded-3xl p-4 shadow-md mb-4 overflow-x-auto">
        <div
          className="grid gap-px mx-auto bg-kid-subtle/30 rounded-xl overflow-hidden"
          style={{
            gridTemplateColumns: `repeat(${size}, minmax(36px, 1fr))`,
            maxWidth: size === 6 ? '320px' : '400px',
          }}>
          {Array.from({ length: size }, (_, r) =>
            Array.from({ length: size }, (_, c) => {
              const val = userGrid[r]?.[c] || 0;
              const given = isGiven(r, c);
              const sel = selected?.[0] === r && selected?.[1] === c;
              const conflict = isConflicted(r, c);
              const err = isError(r, c);
              const isBoxEdge = c % boxCols === boxCols - 1 && c < size - 1;
              const isRowEdge = r % boxRows === boxRows - 1 && r < size - 1;

              let bg = 'bg-white';
              if (sel) bg = 'bg-kid-accent';
              else if (err) bg = 'bg-kid-primary/20';
              else if (conflict) bg = 'bg-kid-primary/10';
              else if (given) bg = 'bg-kid-bg';

              return (
                <motion.button
                  key={`${r}-${c}`}
                  whileTap={!given ? { scale: 0.9 } : undefined}
                  onClick={() => handleCellClick(r, c)}
                  className={`
                    aspect-square flex items-center justify-center text-lg font-extrabold cursor-pointer select-none
                    ${bg}
                    ${isBoxEdge ? 'border-r-2 border-r-kid-subtle/30' : ''}
                    ${isRowEdge ? 'border-b-2 border-b-kid-subtle/30' : ''}
                    ${given ? 'text-kid-text' : err ? 'text-kid-primary' : conflict ? 'text-kid-orange' : 'text-kid-blue'}
                    ${sel ? 'ring-2 ring-kid-orange z-10' : ''}
                  `}>
                  {val || ''}
                </motion.button>
              );
            })
          )}
        </div>
      </div>

      {/* Number pad */}
      <div className="grid grid-cols-5 gap-2 mb-4">
        {Array.from({ length: size }, (_, i) => i + 1).map((n) => (
          <motion.button key={n} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.85 }}
            onClick={() => handleNumberInput(n)}
            className="aspect-square bg-white rounded-2xl shadow-md flex items-center justify-center text-2xl font-extrabold cursor-pointer select-none hover:bg-kid-accent transition-colors">
            {n}
          </motion.button>
        ))}
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.85 }}
          onClick={() => handleNumberInput(0)}
          className="aspect-square bg-kid-primary/10 rounded-2xl flex items-center justify-center text-sm font-bold cursor-pointer text-kid-primary">
          擦除
        </motion.button>
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.85 }}
          onClick={handleHint}
          className="aspect-square bg-kid-accent rounded-2xl flex items-center justify-center text-sm font-bold cursor-pointer shadow-md">
          💡提示
        </motion.button>
      </div>

      {/* Completion */}
      <AnimatePresence>
        {completed && (
          <motion.div initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }}
            className="bg-gradient-to-br from-kid-accent to-kid-orange/30 rounded-3xl p-6 text-center">
            <p className="text-4xl mb-2">🎉</p>
            <p className="text-xl font-extrabold text-kid-text">太棒了！数独完成！</p>
            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
              onClick={() => newGame(size)}
              className="mt-4 px-6 py-3 bg-white rounded-2xl font-bold shadow-md cursor-pointer">
              再来一局
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
