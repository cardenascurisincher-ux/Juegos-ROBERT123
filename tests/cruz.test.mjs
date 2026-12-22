import test from 'node:test';
import assert from 'node:assert/strict';
import {freshCross, crossView, playCross} from '../cruz.js';

function round(index = 0, turn = 0) {
  return {turn, phase: 'playing', winner: null, ...freshCross(() => index)};
}
function guess(state, id, answer) {
  playCross(state, state.turn, 'guess', {id, answer});
}

let count;
freshCross(n => { count = n; return 0; });

test('cada tablero está conectado, numerado y sin secuencias ajenas a las pistas', () => {
  assert.ok(count >= 8);
  const signatures = new Set();
  for (let i = 0; i < count; i++) {
    const {cross: {words, answers, rows, cols}} = round(i);
    assert.ok(rows <= 9 && cols <= 9 && words.length >= 5 && words.length <= 7);
    assert.equal(new Set(answers).size, words.length);
    signatures.add(answers.slice().sort().join(','));
    const grid = Array.from({length: rows}, () => Array(cols).fill('.'));
    const starts = new Set();
    const cells = words.map(({id, number, row, col, dir, pattern, by, misses, clue}, index) => {
      assert.equal(id, index);
      starts.add(row * cols + col);
      assert.equal(number, starts.size);
      assert.ok(clue.trim() && ['H', 'V'].includes(dir));
      assert.equal(by, null);
      assert.equal(misses, 0);
      assert.equal(pattern, '_'.repeat(answers[id].length));
      return [...answers[id]].map((letter, offset) => {
        const r = row + (dir === 'V' ? offset : 0);
        const c = col + (dir === 'H' ? offset : 0);
        assert.ok(r >= 0 && r < rows && c >= 0 && c < cols);
        assert.ok(grid[r][c] === '.' || grid[r][c] === letter);
        grid[r][c] = letter;
        return r * cols + c;
      });
    });
    const columns = grid[0].map((_, c) => grid.map(row => row[c]));
    const runs = [...grid, ...columns].flatMap(line => line.join('').split('.')).filter(s => s.length > 1);
    assert.deepEqual(runs.sort(), answers.slice().sort());
    const connected = new Set([0]);
    for (const id of connected) {
      cells.forEach((other, j) => {
        if (other.some(cell => cells[id].includes(cell))) connected.add(j);
      });
    }
    assert.equal(connected.size, words.length);
  }
  assert.equal(signatures.size, count);
});

test('resolver cada tablero alterna turnos, suma un punto y determina victoria o empate', () => {
  const outcomes = new Set();
  for (let i = 0; i < count; i++) {
    for (const first of [0, 1]) {
      const state = round(i, first);
      const {words, answers, scores} = state.cross;
      for (const word of words) {
        const actor = state.turn;
        assert.equal(state.phase, 'playing');
        guess(state, word.id, answers[word.id].toLowerCase());
        assert.equal(word.by, actor);
        assert.equal(word.pattern, answers[word.id]);
        assert.equal(state.turn, 1 - actor);
        assert.equal(scores[0] + scores[1], word.id + 1);
        assert.deepEqual(state.cross.last, {player: actor, id: word.id, correct: true, passed: false});
      }
      assert.equal(state.phase, 'finished');
      assert.equal(state.winner, words.length % 2 ? first : null);
      outcomes.add(state.winner);
    }
  }
  assert.deepEqual(outcomes, new Set([0, 1, null]));
});

test('pasar y fallar ceden el turno sin filtrar el intento ni las soluciones', () => {
  const state = round();
  const {words} = state.cross;
  playCross(state, 0, 'skipWord', {id: 0});
  assert.equal(state.turn, 1);
  assert.equal(words[0].misses, 0);
  assert.deepEqual(state.cross.last, {player: 0, id: 0, correct: false, passed: true});
  guess(state, 0, 'LOBO');
  assert.equal(state.turn, 0);
  assert.equal(words[0].misses, 1);
  assert.equal(words[0].pattern, '____');
  const view = crossView(state);
  assert.deepEqual(Object.keys(view), ['cross']);
  assert.deepEqual(Object.keys(view.cross).sort(), ['cols', 'last', 'rows', 'scores', 'words']);
  assert.deepEqual(view.cross.last, {player: 1, id: 0, correct: false, passed: false});
  assert.doesNotMatch(JSON.stringify(view), /LOBO|BESO|answers/i);
  assert.deepEqual(view.cross.scores, [0, 0]);
});

test('cada fallo a partir del segundo desvela una letra, también en la palabra que cruza', () => {
  const state = round();
  const {words, scores} = state.cross;
  for (const pattern of ['____', 'B___', 'BE__', 'BES_', 'BESO']) {
    guess(state, 0, 'LOBO');
    assert.equal(words[0].pattern, pattern);
    assert.equal(words[1].pattern, '______' + pattern[1]);
    assert.deepEqual(scores, [0, 0]);
    assert.equal(words[0].by, null);
  }
  guess(state, 0, 'BESO');
  assert.deepEqual(scores, [0, 1]);
  guess(state, 1, 'ROMANCE');
  assert.equal(words[2].pattern, 'A_____');
  assert.deepEqual(scores, [1, 1]);
});

test('acepta tildes y caracteres descompuestos, pero conserva la diferencia entre N y Ñ', () => {
  const state = round();
  guess(state, 3, 'carino');
  assert.equal(state.cross.words[3].by, null);
  guess(state, 3, '  carin\u0303o  ');
  assert.equal(state.cross.words[3].by, 1);
  assert.equal(state.cross.words[4].pattern, 'C___');
  for (const answer of ['café', 'CAFE', 'Cafe\u0301']) {
    const coffee = round(3);
    guess(coffee, 2, answer);
    assert.equal(coffee.cross.words[2].by, 0);
  }
});

test('rechaza jugadas inválidas y palabras ya resueltas sin modificar la partida', () => {
  const state = round();
  const unchanged = (action, input, status) => {
    const before = structuredClone(state);
    assert.throws(() => playCross(state, state.turn, action, input), {status});
    assert.deepEqual(state, before);
  };
  for (const id of [-1, 1.5, '0', null, 100]) unchanged('skipWord', {id}, 400);
  for (const answer of ['', 'A', 'B E!', '1234', null, ['BESO']]) unchanged('guess', {id: 0, answer}, 400);
  unchanged('other', {id: 0}, 400);
  guess(state, 0, 'BESO');
  unchanged('guess', {id: 0, answer: 'BESO'}, 409);
  unchanged('skipWord', {id: 0}, 409);
});
