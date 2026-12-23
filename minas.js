export function freshMines() {
  const size = 12, target = 25;
  return {mines: {
    // Con 2 × meta − 1 nunca se agotan las minas antes de que alguien gane.
    size, target, total: 2 * target - 1, bombs: null,
    cells: Array(size * size).fill(-1),
    flags: [], owners: Array(size * size).fill(null),
    scores: [0, 0], last: null
  }};
}

export function minesView(state) {
  const {size, total, cells, flags, owners, scores, last} = state.mines;
  return {mines: {
    size, total, ...(state.mines.target ? {target: state.mines.target} : {}), cells: [...cells], flags: [...flags],
    owners: [...owners], scores: [...scores], last: last && {...last}
  }};
}

function minesNeighbors(size, index) {
  const row = Math.floor(index / size), col = index % size;
  const neighbors = [];
  for (let r = Math.max(row - 1, 0); r <= Math.min(row + 1, size - 1); r++) {
    for (let c = Math.max(col - 1, 0); c <= Math.min(col + 1, size - 1); c++) {
      if (r !== row || c !== col) neighbors.push(r * size + c);
    }
  }
  return neighbors;
}

function minesPlace(board, index, drawIndex) {
  const safe = new Set([index, ...minesNeighbors(board.size, index)]);
  const pool = board.cells.map((_, i) => i).filter(i => !safe.has(i));
  return Array.from({length: board.total}, () => pool.splice(drawIndex(pool.length), 1)[0]);
}

function minesReveal(board, me, index) {
  const pending = new Set([index]);
  let gained = 0;
  // Set iteration includes newly queued neighbors, visiting each square once.
  for (const i of pending) {
    if (board.cells[i] !== -1 || board.flags.includes(i)) continue;
    const neighbors = minesNeighbors(board.size, i);
    const count = neighbors.filter(n => board.bombs.includes(n)).length;
    board.cells[i] = count;
    board.owners[i] = me;
    gained++;
    if (!count) for (const n of neighbors) pending.add(n);
  }
  return gained;
}

function minesError(status, message) {
  return Object.assign(new Error(message), {status});
}

export function playMines(state, me, action, input, drawIndex) {
  const board = state.mines;
  const index = input?.index;
  if (action !== 'openCell' && action !== 'flag') throw minesError(400, 'La acción no es válida.');
  if (!Number.isInteger(index) || index < 0 || index >= board.cells.length) {
    throw minesError(400, 'Elige una casilla del tablero.');
  }
  if (board.cells[index] !== -1) throw minesError(409, 'Esa casilla ya está abierta.');
  const flag = board.flags.indexOf(index);
  if (action === 'flag') {
    if (flag !== -1) board.flags.splice(flag, 1);
    else {
      if (board.flags.length >= board.total) throw minesError(409, 'Ya usaron todas las banderas.');
      board.flags.push(index);
    }
    return;
  }
  if (flag !== -1) throw minesError(409, 'Quita la bandera antes de abrir la casilla.');
  if (!board.bombs) board.bombs = minesPlace(board, index, drawIndex);
  const hit = board.bombs.includes(index);
  if (board.target) {
    if (hit) {
      board.cells[index] = 9;
      board.owners[index] = me;
      board.scores[me]++;
      if (board.scores[me] === board.target) {
        state.winner = me;
        state.phase = 'finished';
        board.flags = [];
        for (const i of board.bombs) board.cells[i] = 9;
      }
    } else {
      minesReveal(board, me, index);
      state.turn = 1 - me;
    }
    board.last = {player: me, index, hit, gained: hit ? 1 : 0};
    return;
  }

  // Las salas de 6 × 6 guardadas antes de la actualización terminan con sus reglas.
  const gained = hit ? 0 : minesReveal(board, me, index);
  board.scores[me] += gained;
  board.last = {player: me, index, hit, gained};

  const [a, b] = board.scores;
  if (hit || a + b === board.cells.length - board.total) {
    state.phase = 'finished';
    state.winner = hit ? 1 - me : a === b ? null : a > b ? 0 : 1;
    for (const i of board.bombs) board.cells[i] = 9;
    board.flags = [];
  } else {
    state.turn = 1 - me;
  }
}
