/** Generate a random integer between min and max (inclusive) */
export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Generate a shuffled array of numbers */
export function shuffledNumbers(count: number, max: number = 100): number[] {
  const nums = new Set<number>();
  while (nums.size < count) {
    nums.add(randInt(1, max));
  }
  return Array.from(nums).sort(() => Math.random() - 0.5);
}

/** Generate a set of number choices including the correct answer */
export function numberChoices(correct: number, count: number = 4, range: number = 10): number[] {
  const choices = new Set<number>([correct]);
  while (choices.size < count) {
    const offset = randInt(-range, range);
    const candidate = correct + offset;
    if (candidate > 0 && candidate <= 100) {
      choices.add(candidate);
    }
  }
  return Array.from(choices).sort(() => Math.random() - 0.5);
}

/** Generate addition problem (sum <= max) */
export function genAddition(max: number = 100): { a: number; b: number; answer: number } {
  const a = randInt(1, max - 1);
  const b = randInt(1, max - a);
  return { a, b, answer: a + b };
}

/** Generate subtraction problem (result >= 0) */
export function genSubtraction(max: number = 100): { a: number; b: number; answer: number } {
  const a = randInt(2, max);
  const b = randInt(1, a);
  return { a, b, answer: a - b };
}

/** Make-ten addition (sum is between 11 and 18, suited for 凑十法) */
export function genMakeTen(): { a: number; b: number; answer: number } {
  const a = randInt(7, 9);
  const b = randInt(2, 9);
  return { a, b, answer: a + b };
}

/** Borrow-ten subtraction (minuend 11-18, subtrahend 2-9) */
export function genBorrowTen(): { a: number; b: number; answer: number } {
  const a = randInt(11, 18);
  const b = randInt(2, 9);
  if (a - b < 0) return genBorrowTen();
  return { a, b, answer: a - b };
}

/** Generate comparison question */
export function genComparison(): { a: number; b: number; answer: '>' | '<' | '=' } {
  const a = randInt(1, 100);
  const b = randInt(1, 100);
  if (a > b) return { a, b, answer: '>' };
  if (a < b) return { a, b, answer: '<' };
  return { a, b, answer: '=' };
}

/** Check if number is odd */
export function isOdd(n: number): boolean {
  return n % 2 !== 0;
}

/** Generate a simple 6x6 sudoku puzzle */
export function generateSudoku6(): { puzzle: number[][]; solution: number[][] } {
  const size = 6;
  const boxRows = 2;
  const boxCols = 3;
  // Create solved grid first
  const solution = createSolvedSudoku(size, boxRows, boxCols);
  // Remove cells to create puzzle
  const puzzle = solution.map((row) => [...row]);
  const cellsToRemove = 24; // ~67% empty
  const positions = shuffledPositions(size, cellsToRemove);
  for (const [r, c] of positions) {
    puzzle[r][c] = 0;
  }
  return { puzzle, solution };
}

/** Generate a simple 9x9 sudoku puzzle */
export function generateSudoku9(): { puzzle: number[][]; solution: number[][] } {
  const size = 9;
  const boxRows = 3;
  const boxCols = 3;
  const solution = createSolvedSudoku(size, boxRows, boxCols);
  const puzzle = solution.map((row) => [...row]);
  const cellsToRemove = 45; // ~55% empty
  const positions = shuffledPositions(size, cellsToRemove);
  for (const [r, c] of positions) {
    puzzle[r][c] = 0;
  }
  return { puzzle, solution };
}

function createSolvedSudoku(size: number, boxRows: number, boxCols: number): number[][] {
  const grid: number[][] = Array.from({ length: size }, () => Array(size).fill(0));
  solveSudoku(grid, size, boxRows, boxCols);
  return grid;
}

function solveSudoku(grid: number[][], size: number, br: number, bc: number): boolean {
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === 0) {
        const nums = Array.from({ length: size }, (_, i) => i + 1).sort(() => Math.random() - 0.5);
        for (const n of nums) {
          if (isValidSudoku(grid, r, c, n, size, br, bc)) {
            grid[r][c] = n;
            if (solveSudoku(grid, size, br, bc)) return true;
            grid[r][c] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

function isValidSudoku(
  grid: number[][],
  row: number,
  col: number,
  num: number,
  size: number,
  br: number,
  bc: number
): boolean {
  for (let i = 0; i < size; i++) {
    if (grid[row][i] === num || grid[i][col] === num) return false;
  }
  const boxStartRow = Math.floor(row / br) * br;
  const boxStartCol = Math.floor(col / bc) * bc;
  for (let r = 0; r < br; r++) {
    for (let c = 0; c < bc; c++) {
      if (grid[boxStartRow + r][boxStartCol + c] === num) return false;
    }
  }
  return true;
}

function shuffledPositions(size: number, count: number): [number, number][] {
  const all: [number, number][] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      all.push([r, c]);
    }
  }
  return all.sort(() => Math.random() - 0.5).slice(0, count);
}
