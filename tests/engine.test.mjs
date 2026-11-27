import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {WINDOWS, createBoard, drop, openRow, result, winningLine, alphaBeta, evaluate, WIN} from '../engine.js';
const oracle = JSON.parse(readFileSync(new URL('./python-oracle.json', import.meta.url)));
function replay(moves) {
  let board = createBoard(), chip = 1;
  for (const digit of moves) { assert.equal(result(board), null); board = drop(board, Number(digit) - 1, chip); chip = 3 - chip; }
  return {board, chip};
}
test('scores and moves match the Python engine', () => {
  for (const c of oracle) {
    const original = c.board.slice();
    const actual = alphaBeta(c.board, c.depth, c.ai, c);
    assert.deepEqual(actual, {score: c.score, column: c.column}, `moves=${c.moves}, depth=${c.depth}, ai=${c.ai}`);
    assert.equal(evaluate(c.board, c.ai, c), c.evaluation);
    assert.deepEqual(c.board, original, 'search must not modify the board');
  }
});
test('all 69 winning windows, both colors', () => {
  assert.equal(WINDOWS.length, 69);
  for (const window of WINDOWS) for (const chip of [1, 2]) {
    const board = createBoard(); window.forEach(i => board[i] = chip);
    assert.equal(result(board), chip); assert.deepEqual(winningLine(board), window);
    board[window[0]] = 0; assert.equal(result(board), null);
  }
});
test('gravity, full columns and invalid moves', () => {
  let board = createBoard();
  for (let r = 0; r < 6; r++) { assert.equal(openRow(board, 0), r); board = drop(board, 0, r % 2 + 1); }
  assert.equal(openRow(board, 0), null); assert.throws(() => drop(board, 0, 1));
  for (const col of [-1, 7, null, NaN, 1.5, '2']) { assert.equal(openRow(board, col), null); assert.throws(() => drop(board, col, 1)); }
});
test('draw, final-cell win and terminal search', () => {
  const {board} = replay('537127116567726421724476636142244315553533');
  assert.equal(result(board), 0); assert.deepEqual(alphaBeta(board, 5, 1), {score: 0, column: null});
  const end = replay('143277616563514176254317616743752445323225').board;
  assert.equal(result(end), 2); assert.equal(alphaBeta(end, 0, 1).score, -WIN);
});
test('create and prevent forks; take wins before blocks', () => {
  for (const moves of ['2737', '7273']) {
    const {board, chip} = replay(moves); assert.equal(alphaBeta(board, 3, chip).column, 3);
  }
  const {board} = replay('121212');
  assert.equal(alphaBeta(board, 0, 1).column, 0);
  assert.equal(alphaBeta(board, 0, 2).column, 1);
});
test('a deeper search avoids the saved horizon error', () => {
  const {board, chip} = replay('355644334343346');
  assert.equal(alphaBeta(board, 1, chip).column, 4);
  assert.equal(alphaBeta(board, 5, chip).column, 6);
});
