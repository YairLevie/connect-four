import {alphaBeta, BLUE} from './engine.js';
self.onmessage = ({data: {board, id}}) => {
  try { self.postMessage({id, column: alphaBeta(board, 5, BLUE).column}); }
  catch { self.postMessage({id, error: true}); }
};
