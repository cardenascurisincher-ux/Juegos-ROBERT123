// a8 = 0, h1 = 63. Mayúsculas para blancas. El color es independiente del asiento.
const chessColor = p => !p ? -1 : p === p.toUpperCase() ? 0 : 1;
const chessFile = i => i % 8;
const chessRow = i => Math.floor(i / 8);
const chessOffsets = {
  n: [[1,2],[1,-2],[-1,2],[-1,-2],[2,1],[2,-1],[-2,1],[-2,-1]],
  b: [[1,1],[-1,1],[1,-1],[-1,-1]],
  r: [[1,0],[-1,0],[0,1],[0,-1]]
};
chessOffsets.k = chessOffsets.q = [...chessOffsets.r, ...chessOffsets.b];

export function newChess() {
  return {
    board: Array.from('rnbqkbnrpppppppp' + '.'.repeat(32) + 'PPPPPPPPRNBQKBNR', c => c === '.' ? '' : c),
    side: 0, white: 0, rights: 'KQkq', ep: -1, half: 0, check: false, last: null, end: ''
  };
}

function chessStep(from, dx, dy) {
  const x = chessFile(from) + dx, y = chessRow(from) + dy;
  return x >= 0 && x < 8 && y >= 0 && y < 8 ? y*8 + x : -1;
}

// Comprobar ataques directamente también cuenta las piezas clavadas y los peones.
function chessDanger(board, square, side) {
  for (const dx of [-1,1]) {
    if (board[chessStep(square,dx,side ? 1 : -1)] === (side ? 'P' : 'p')) return true;
  }
  for (const kind of ['n','b','r']) {
    for (const [dx,dy] of chessOffsets[kind]) {
      for (let at = square, distance = 1; ; distance++) {
        at = chessStep(at,dx,dy);
        if (at < 0) break;
        const p = board[at];
        if (chessColor(p) === 1-side) {
          const type = p.toLowerCase();
          if (type === kind || (kind !== 'n' && (type === 'q' || (type === 'k' && distance === 1)))) return true;
        }
        if (p || kind === 'n') break;
      }
    }
  }
  return false;
}

function chessCandidates(c, from) {
  const {board,side,ep,rights} = c, kind = board[from].toLowerCase();
  const moves = [];
  function add(to) {
    if (to < 0 || chessColor(board[to]) === side || board[to].toLowerCase() === 'k') return;
    if (kind === 'p' && (to < 8 || to >= 56)) {
      for (const promote of 'qrbn') moves.push({from,to,promote});
    } else moves.push({from,to});
  }
  if (kind === 'p') {
    const dy = side ? 1 : -1, one = chessStep(from,0,dy);
    if (one >= 0 && !board[one]) {
      add(one);
      const two = chessStep(one,0,dy);
      if (chessRow(from) === (side ? 1 : 6) && !board[two]) add(two);
    }
    for (const dx of [-1,1]) {
      const target = chessStep(from,dx,dy);
      if (target >= 0 && (board[target] || target === ep)) add(target);
    }
    return moves;
  }
  for (const [dx,dy] of chessOffsets[kind]) {
    let to = from;
    while ((to = chessStep(to,dx,dy)) >= 0) {
      add(to);
      if (board[to] || kind === 'n' || kind === 'k') break;
    }
  }
  if (kind === 'k' && from === (side ? 4 : 60) && !chessDanger(board,from,side)) {
    for (const step of [-1,1]) {
      const right = (side ? 'qk' : 'QK')[step === 1 ? 1 : 0];
      if (!rights.includes(right) || board[from+(step === 1 ? 3 : -4)] !== (side ? 'r' : 'R')) continue;
      if (board[from+step] || board[from+2*step] || (step === -1 && board[from-3])) continue;
      if (!chessDanger(board,from+step,side)) add(from+2*step);
    }
  }
  return moves;
}

function chessAfter(c, {from,to,promote}) {
  const b = c.board.slice(), piece = b[from];
  b[from] = '';
  b[to] = promote ? c.side ? promote : promote.toUpperCase() : piece;
  if (piece.toLowerCase() === 'p' && to === c.ep) b[to + (c.side ? -8 : 8)] = '';
  if (piece.toLowerCase() === 'k' && Math.abs(to-from) === 2) {
    const rook = from + (to > from ? 3 : -4);
    b[(to+from)/2] = b[rook];
    b[rook] = '';
  }
  return b;
}

export function chessLegal(c, source) {
  const moves = [];
  for (let i = 0; i < 64; i++) {
    if ((source !== undefined && i !== source) || chessColor(c.board[i]) !== c.side) continue;
    for (const move of chessCandidates(c,i)) {
      const board = chessAfter(c,move);
      if (!chessDanger(board,board.indexOf(c.side ? 'k' : 'K'),c.side)) moves.push(move);
    }
  }
  return moves;
}

function chessKey(c, legal) {
  const ep = c.ep >= 0 && legal.some(m => m.to === c.ep && c.board[m.from].toLowerCase() === 'p');
  return c.board.map(p => p || '.').join('') + ' ' + c.side + c.rights + ' ' + (ep ? c.ep : '-');
}

function chessBare(board) {
  const pieces = board.flatMap((p,i) => !p || p.toLowerCase() === 'k' ? [] : [i]);
  if (pieces.length <= 1) return !pieces.length || /[bn]/i.test(board[pieces[0]]);
  return pieces.every(i => board[i].toLowerCase() === 'b') &&
    new Set(pieces.map(i => (chessRow(i)+chessFile(i))%2)).size === 1;
}

export function playChess(state, input) {
  const c = state.duel, history = state.secret;
  const move = chessLegal(c,input.from).find(m => m.from === input.from && m.to === input.to && m.promote === input.promote);
  if (!move) throw Object.assign(new Error('Ese movimiento no es legal.'), {status:409});
  if (!history.length) history.push(chessKey(c,[]));
  const {from,to} = move;
  const pawn = c.board[from].toLowerCase() === 'p';
  c.half = pawn || c.board[to] ? 0 : c.half+1;
  if (!c.half) history.length = 0;
  for (const [sq,keys] of [[60,'KQ'],[4,'kq'],[0,'q'],[7,'k'],[56,'Q'],[63,'K']]) {
    if (sq === from || sq === to) for (const key of keys) c.rights = c.rights.replace(key,'');
  }
  c.board = chessAfter(c,move);
  c.ep = pawn && Math.abs(to-from) === 16 ? (from+to)/2 : -1;
  c.last = move;
  c.side = 1-c.side;
  c.check = chessDanger(c.board,c.board.indexOf(c.side ? 'k' : 'K'),c.side);
  const legal = chessLegal(c), key = chessKey(c,legal);
  history.push(key);
  if (!legal.length) {
    c.end = c.check ? 'Jaque mate.' : 'Tablas por rey ahogado.';
    if (c.check) state.winner = state.turn;
  } else if (chessBare(c.board)) c.end = 'Tablas por material insuficiente.';
  else if (c.half >= 100) c.end = 'Tablas por la regla de los 50 movimientos.';
  else if (history.filter(k => k === key).length >= 3) c.end = 'Tablas por triple repetición.';
  if (c.end) state.phase = 'finished';
  else state.turn = 1-state.turn;
}
