import {createBoard, openRow, drop, result, winningLine, RED, BLUE, COLS, ROWS} from './engine.js';
const grid = document.querySelector('#board');
const title = document.querySelector('#status');
const hint = document.querySelector('#hint');
const lastMove = document.querySelector('#last-move');
let board = createBoard(), thinking = false, latest = null, worker = null, generation = 0, finished = false;
const scores = {you: 0, ai: 0, draw: 0};
const columns = Array.from({length: COLS}, (_, col) => {
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'column';
  const slots = Array.from({length: ROWS}, (_, i) => {
    const slot = document.createElement('span');
    slot.className = 'slot'; slot.setAttribute('aria-hidden', 'true');
    button.append(slot); return {element: slot, row: ROWS - 1 - i};
  });
  button.addEventListener('click', () => play(col));
  grid.append(button);
  return {button, slots};
});
function render() {
  const winning = new Set(winningLine(board) ?? []);
  for (let col = 0; col < COLS; col++) {
    const {button, slots} = columns[col], row = openRow(board, col);
    button.disabled = thinking || finished || row === null;
    const contents = slots.map(({row}) => ['empty', 'red', 'blue'][board[row * COLS + col]]).join(', ');
    button.setAttribute('aria-label', `Column ${col + 1}${row === null ? ', full' : ', drop a red disc'}. Top to bottom: ${contents}.`);
    for (const {element, row: r} of slots) {
      const index = r * COLS + col, chip = board[index];
      element.className = ['slot', chip === RED ? 'red' : chip === BLUE ? 'blue' : '',
        winning.has(index) ? 'winning' : '', index === latest ? 'latest' : '',
        !thinking && !finished && r === row ? 'preview' : ''].filter(Boolean).join(' ');
    }
  }
  grid.setAttribute('aria-busy', String(thinking));
}
function finishIfNeeded() {
  const outcome = result(board);
  if (outcome === null) return false;
  finished = true; thinking = false;
  const winner = outcome === RED ? 'you' : outcome === BLUE ? 'ai' : 'draw';
  scores[winner]++;
  document.querySelector(`#${winner}-score`).textContent = scores[winner];
  title.textContent = outcome === RED ? 'Nicely played.' : outcome === BLUE ? 'The AI takes it.' : 'Evenly matched.';
  hint.textContent = outcome === RED ? 'Four in a row. This one is yours.' : outcome === BLUE ? 'Four blue discs. Fancy a rematch?' : 'A full board. Call it a draw and go again.';
  render(); return true;
}
function showError() {
  thinking = false; finished = true;
  title.textContent = 'Let’s try again.';
  hint.textContent = 'The AI couldn’t finish that turn. Start a new game.';
  render();
}
function play(col) {
  if (thinking || finished || openRow(board, col) === null) return;
  latest = openRow(board, col) * COLS + col;
  board = drop(board, col, RED);
  lastMove.textContent = `You played column ${col + 1}.`;
  if (finishIfNeeded()) return;
  thinking = true; title.textContent = 'Thinking…'; hint.textContent = 'Your opponent is making its move.'; render();
  try {
    if (!worker) worker = new Worker(new URL('./ai-worker.js', import.meta.url), {type: 'module'});
    const id = generation;
    worker.onmessage = ({data}) => {
      if (data.id !== generation || id !== generation || !thinking) return;
      if (data.error || openRow(board, data.column) === null) { showError(); return; }
      latest = openRow(board, data.column) * COLS + data.column;
      board = drop(board, data.column, BLUE); thinking = false;
      lastMove.textContent = `Computer played column ${data.column + 1}.`;
      if (!finishIfNeeded()) {
        title.textContent = 'Your move.'; hint.textContent = 'Pick a column. Connect four before the AI does.'; render();
      }
    };
    worker.onerror = () => { if (id === generation) showError(); };
    worker.postMessage({board, id});
  } catch { showError(); }
}
function reset() {
  generation++; worker?.terminate(); worker = null;
  board = createBoard(); thinking = false; finished = false; latest = null;
  title.textContent = 'Your move.'; hint.textContent = 'Pick a column. Connect four before the AI does.';
  lastMove.textContent = 'You’re red. Make the first move.';
  render();
}
document.querySelector('#restart').addEventListener('click', reset);
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
  if (/^[1-7]$/.test(event.key)) { event.preventDefault(); play(Number(event.key) - 1); }
});
render();
