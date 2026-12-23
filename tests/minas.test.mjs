import test from 'node:test';
import assert from 'node:assert/strict';
import {freshMines, minesView, playMines} from '../minas.js';

// Formato real de las partidas creadas con la versión anterior.
function round(turn = 0) {
  const mines = {size:6, total:6, bombs:null, cells:Array(36).fill(-1),
    owners:Array(36).fill(null), flags:[], scores:[0,0], last:null};
  return {mines, turn, phase: 'playing', winner: null};
}

function move(state, index, action = 'openCell', draw = () => assert.fail('Sorteo inesperado')) {
  playMines(state, state.turn, action, {index}, draw);
}

// This layout has only one zero, in the upper left corner.
function openCorner(state) {
  const pool = Array.from({length: 36}, (_, i) => i).filter(i => ![0, 1, 6, 7].includes(i));
  const bombs = [2, 10, 12, 21, 25, 28];
  move(state, 0, 'openCell', n => {
    assert.equal(n, pool.length);
    const i = pool.indexOf(bombs.shift());
    pool.splice(i, 1);
    return i;
  });
}

test('la primera apertura es un cero en cada posición y las minas se mantienen privadas', () => {
  for (let index = 0; index < 36; index++) {
    const state = round(1);
    const before = minesView(state).mines;
    assert.deepEqual(before.cells, Array(36).fill(-1));
    assert.deepEqual(before.owners, Array(36).fill(null));
    assert.equal('bombs' in before, false);
    move(state, index, 'openCell', n => n - 1);
    const board = minesView(state).mines;
    assert.equal('bombs' in board, false);
    assert.equal(new Set(state.mines.bombs).size, 6);
    assert.equal(board.cells[index], 0);
    assert.equal(board.owners[index], 1);
    assert.equal(board.scores[1], board.cells.filter(n => n >= 0 && n < 9).length);
    assert.equal(board.cells.includes(9), state.phase === 'finished');
    assert.equal(before.cells[index], -1);
  }
});

test('el despeje recorre los ceros conectados, incluye su borde y puede cerrar la ronda', () => {
  const state = round(1);
  move(state, 0, 'openCell', n => n - 1);
  assert.deepEqual(state.mines.cells, [
    ...Array(24).fill(0), 2, 3, 3, 3, 3, 2, ...Array(6).fill(9)
  ]);
  assert.deepEqual(state.mines.scores, [0, 30]);
  assert.equal(state.mines.last.gained, 30);
  assert.equal(state.phase, 'finished');
  assert.equal(state.winner, 1);
});

test('los turnos alternan y se cuentan las minas vecinas sin cruzar filas', () => {
  const state = round();
  openCorner(state);
  const {mines} = state;
  assert.deepEqual(mines.last, {player: 0, index: 0, hit: false, gained: 4});
  assert.deepEqual([0, 1, 6, 7].map(i => mines.cells[i]), [0, 1, 1, 2]);
  assert.deepEqual(mines.scores, [4, 0]);
  assert.equal(state.turn, 1);
  move(state, 5);
  assert.equal(mines.cells[5], 1);
  assert.equal(mines.owners[5], 1);
  assert.deepEqual(mines.scores, [4, 1]);
  assert.equal(state.turn, 0);
  assert.deepEqual(minesView(state).mines.cells.filter(n => n === 9), []);
});

test('las banderas se comparten, protegen casillas del despeje y no cambian el turno', () => {
  const state = round();
  for (const i of [1, 2, 3, 4, 5, 6]) move(state, i, 'flag');
  assert.equal(state.turn, 0);
  assert.equal(state.mines.bombs, null);
  assert.throws(() => move(state, 7, 'flag'), {status: 409});
  assert.throws(() => move(state, 1), {status: 409});
  openCorner(state);
  assert.deepEqual(state.mines.scores, [2, 0]);
  assert.equal(state.mines.cells[1], -1);
  assert.equal(state.mines.owners[1], null);
  move(state, 1, 'flag');
  assert.equal(state.turn, 1);
  move(state, 1);
  assert.deepEqual(state.mines.scores, [2, 1]);
  assert.throws(() => move(state, 1, 'flag'), {status: 409});
  assert.throws(() => move(state, 1), {status: 409});
});

test('una mina elimina incluso a quien lleva ventaja y muestra las seis minas', () => {
  const state = round(1);
  openCorner(state);
  move(state, 10, 'flag');
  move(state, 3);
  move(state, 2);
  assert.equal(state.phase, 'finished');
  assert.equal(state.winner, 0);
  const {mines} = minesView(state);
  assert.deepEqual(mines.last, {player: 1, index: 2, hit: true, gained: 0});
  assert.deepEqual(mines.scores, [1, 4]);
  assert.equal(mines.owners[2], null);
  assert.equal('bombs' in mines, false);
  assert.deepEqual(mines.cells.flatMap((n, i) => n === 9 ? [i] : []), [2, 10, 12, 21, 25, 28]);
  assert.deepEqual(mines.flags, []);
});

test('al abrir las 30 casillas seguras gana el puntaje mayor o se declara empate', () => {
  for (const [flags, scores, winner] of [[[1], [16, 14], 0], [[1, 6, 7], [15, 15], null]]) {
    const state = round();
    for (const i of flags) move(state, i, 'flag');
    openCorner(state);
    for (const i of flags) move(state, i, 'flag');
    const {mines} = state;
    for (let i = 0; i < 36; i++) {
      if (mines.cells[i] !== -1 || mines.bombs.includes(i)) continue;
      assert.equal(state.phase, 'playing');
      move(state, i);
    }
    assert.equal(state.phase, 'finished');
    assert.equal(state.winner, winner);
    assert.deepEqual(mines.scores, scores);
    assert.equal(mines.cells.includes(-1), false);
    assert.equal(mines.cells.filter(n => n === 9).length, 6);
  }
});

test('las acciones o índices inválidos se rechazan sin alterar la partida', () => {
  const state = round();
  for (const i of [null, undefined, '', '1', 3.5, -1, 36, NaN, Infinity]) {
    for (const action of ['openCell', 'flag']) assert.throws(() => move(state, i, action), {status: 400});
  }
  assert.throws(() => move(state, 0, 'invalid'), {status: 400});
  assert.deepEqual(state, round());
});

test('12 × 12, primer toque seguro y 49 minas privadas, incluso en bordes', () => {
  for (let i = 0; i < 144; i++) {
    const s = {...freshMines(),phase:'playing',turn:0,winner:null};
    move(s,i,'openCell',n => n-1);
    assert.equal(s.mines.size,12);
    assert.equal(s.mines.cells[i],0);
    assert.equal(new Set(s.mines.bombs).size,49);
    assert.deepEqual(s.mines.scores,[0,0]);
    assert.equal(minesView(s).mines.target,25);
    assert.equal(minesView(s).mines.bombs,undefined);
    assert.equal(s.turn,1);
    assert.equal(s.phase,'playing');
  }
});

test('24 a 24 gana la última mina, sin puntos por banderas ni casillas seguras', () => {
  const s = {...freshMines(),phase:'playing',turn:0,winner:null};
  move(s,0,'openCell',n => n-1);
  const {bombs,scores} = s.mines;
  move(s,bombs[0],'flag');
  assert.throws(() => move(s,bombs[0]),{status:409});
  move(s,bombs[0],'flag');
  for (const i of bombs.slice(0,24)) move(s,i);
  assert.deepEqual(scores,[0,24]);
  assert.equal(s.turn,1);
  assert.throws(() => move(s,bombs[0]),{status:409});
  assert.equal(s.mines.owners[bombs[0]],1);
  // Con una distribución compacta el despeje puede abrir todas las seguras.
  const other = {...freshMines(),phase:'playing',turn:0,winner:null};
  move(other,143,'flag');
  move(other,0,'openCell',() => 0);
  const list = other.mines.bombs;
  for (const i of list.slice(0,24)) move(other,i);
  move(other,143,'flag');
  move(other,143);
  for (const i of list.slice(24,48)) move(other,i);
  assert.equal(other.phase,'playing');
  assert.deepEqual(other.mines.scores,[24,24]);
  move(other,list[48]);
  assert.equal(other.phase,'finished');
  assert.equal(other.winner,0);
  assert.deepEqual(other.mines.scores,[25,24]);
});
