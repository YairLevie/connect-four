// The same five-ply alpha-beta strategy as the Python game, with no dependencies.
export const ROWS = 6, COLS = 7, RED = 1, BLUE = 2, WIN = 1_000_000;
export const ORDER = [3, 2, 4, 1, 5, 0, 6];
export const WINDOWS = [];
for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (r + 3 * dr >= 0 && r + 3 * dr < ROWS && c + 3 * dc >= 0 && c + 3 * dc < COLS)
      WINDOWS.push([0, 1, 2, 3].map(i => (r + i * dr) * COLS + c + i * dc));
  }
}
export const createBoard = () => Array(ROWS * COLS).fill(0);
export function openRow(board, col) {
  if (!Number.isInteger(col) || col < 0 || col >= COLS) return null;
  for (let row = 0; row < ROWS; row++) if (board[row * COLS + col] === 0) return row;
  return null;
}
export function drop(board, col, chip) {
  const row = openRow(board, col);
  if (row === null || ![RED, BLUE].includes(chip)) throw new Error('Illegal move');
  const next = board.slice();
  next[row * COLS + col] = chip;
  return next;
}
export function winningLine(board) {
  return WINDOWS.find(w => board[w[0]] !== 0 && w.every(i => board[i] === board[w[0]])) ?? null;
}
export function result(board) {
  const line = winningLine(board);
  return line ? board[line[0]] : board.every(Boolean) ? 0 : null;
}
function analyze(board) {
  const scores = [0, 0, 0], threats = [new Set(), new Set(), new Set()], winners = new Set();
  for (const window of WINDOWS) {
    let red = 0, blue = 0, empty = null;
    for (const i of window) {
      if (board[i] === RED) red++;
      else if (board[i] === BLUE) blue++;
      else empty = i;
    }
    if (red && blue) continue;
    const count = red || blue, chip = red ? RED : BLUE;
    if (count === 4) winners.add(chip);
    else if (count) {
      scores[chip] += [0, 1, 10, 50][count];
      if (count === 3) threats[chip].add(empty);
    }
  }
  const playable = [];
  for (const col of ORDER) {
    const row = openRow(board, col);
    if (row !== null) playable.push([col, row * COLS + col]);
  }
  for (let row = 0; row < ROWS; row++) scores[board[row * COLS + 3]] += 3;
  return {scores, threats, winners, playable};
}
function heuristic({scores, threats, playable}, ai, stacked, parity) {
  scores = scores.slice();
  const supported = new Set(playable.map(([, cell]) => cell));
  for (const chip of [RED, BLUE]) {
    const immediate = [...threats[chip]].filter(cell => supported.has(cell)).length;
    scores[chip] += immediate * 200 + (immediate >= 2 ? 2000 : 0);
    for (const cell of threats[chip]) {
      if (stacked && threats[chip].has(cell + COLS)) {
        scores[chip] += supported.has(cell) || supported.has(cell - COLS) ? 400 : 60;
      }
      if (parity && !supported.has(cell) && Math.floor(cell / COLS) % 2 === (chip === RED ? 0 : 1))
        scores[chip] += 12;
    }
  }
  return scores[ai] - scores[3 - ai];
}
export function evaluate(board, ai, {stacked = true, parity = false} = {}) {
  return heuristic(analyze(board), ai, stacked, parity);
}
export function alphaBeta(board, depth, ai, {maximizing = true, stacked = true, parity = false, ply = 0} = {}) {
  if (!Number.isInteger(depth) || depth < 0) throw new Error('Invalid depth');
  const terminal = (winner, distance) => winner === ai ? WIN - distance : -WIN + distance;
  function search(position, remaining, alpha, beta, isMax, distance) {
    const analysis = analyze(position);
    const {threats, winners, playable} = analysis;
    if (winners.has(ai)) return {score: terminal(ai, distance), column: null};
    if (winners.has(3 - ai)) return {score: terminal(3 - ai, distance), column: null};
    if (!playable.length) return {score: 0, column: null};
    const chip = isMax ? ai : 3 - ai;
    // An immediate win is exact even at the horizon, for the player to move.
    for (const [column, cell] of playable)
      if (threats[chip].has(cell)) return {score: terminal(chip, distance + 1), column};
    if (!remaining) return {score: heuristic(analysis, ai, stacked, parity), column: null};
    let value = isMax ? -Infinity : Infinity, best = null;
    for (const [column, cell] of playable) {
      const child = position.slice();
      child[cell] = chip;
      const {score} = search(child, remaining - 1, alpha, beta, !isMax, distance + 1);
      if (best === null || (isMax ? score > value : score < value)) { value = score; best = column; }
      if (isMax) alpha = Math.max(alpha, value); else beta = Math.min(beta, value);
      if (alpha >= beta) break;
    }
    return {score: value, column: best};
  }
  return search(board, depth, -Infinity, Infinity, maximizing, ply);
}
