import {newChess, playChess} from './ajedrez.js';
import {pairQuestions, wordPairs, quizBank} from './barajas.js';

export const duelIds = ['chess','tictac','connect','memory','wheel','questions','naval','hangman','rps','quiz'];
export const wheelSpinMs = 5000;
const originalSectors = ['SÍ','NO','SÍ','NO','SÍ','NO','SÍ','NO'];
export const wheelSectors = ['SÍ','NO','SÍ','NO','AMBOS','SÍ','NO','SÍ','NO','REPITE'];
// Las salas de ocho casillas ya tienen guardados los índices de sus giros.
export function wheelLayout(duel) {
  return duel.sectorCount === wheelSectors.length ? wheelSectors : originalSectors;
}
export const alphabet = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';

function duelRequire(ok, message = 'Esa jugada no está disponible.', status = 409) {
  if (!ok) throw Object.assign(new Error(message), {status});
}

function duelIndex(i, limit) {
  duelRequire(Number.isInteger(i) && i >= 0 && i < limit, 'Elige una opción válida.', 400);
  return i;
}

function shuffled(values, draw) {
  const pool = values.slice();
  return values.map(() => pool.splice(draw(pool.length), 1)[0]);
}

function makeFleet(draw) {
  const fleet = [], used = new Set();
  for (const size of [4,3,3,2]) {
    const placements = [];
    for (let i = 0; i < 64; i++) {
      for (const stride of [1,8]) {
        if ((stride === 1 ? i%8 : Math.floor(i/8)) + size > 8) continue;
        const ship = Array.from({length:size}, (_,k) => i+k*stride);
        if (ship.every(cell => !used.has(cell))) placements.push(ship);
      }
    }
    const ship = placements[draw(placements.length)];
    fleet.push(ship);
    for (const cell of ship) used.add(cell);
  }
  return fleet;
}

// "secret" queda en D1 o en la memoria del modo local. La interfaz solo recibe
// los datos descubiertos y, en batalla naval en línea, su propia flota.
export function freshDuel(game, draw) {
  const duel = {scores:[0,0], last:null};
  let secret = [];
  switch (game) {
    case 'chess': return {duel:newChess(), secret};
    case 'tictac':
    case 'connect':
      duel.cells = Array(game === 'tictac' ? 9 : 42).fill(null);
      duel.line = [];
      break;
    case 'memory':
      secret = shuffled(Array.from({length:16},(_,i) => i%8),draw);
      duel.tiles = Array(16).fill(null);
      duel.open = [];
      break;
    case 'wheel':
      // Sorteos independientes. El cliente nunca elige el sector ni el tiempo.
      secret = Array.from({length:8}, () => draw(wheelSectors.length));
      Object.assign(duel,{yesNo:true, sectorCount:wheelSectors.length, count:0, total:secret.length, task:null, sector:null, revealAt:0});
      break;
    case 'questions':
      secret = shuffled(pairQuestions,draw).slice(0,10);
      Object.assign(duel,{count:0, total:10, question:secret.shift()});
      break;
    case 'naval':
      secret = [makeFleet(draw),makeFleet(draw)];
      duel.shots = [Array(64).fill(null),Array(64).fill(null)];
      duel.sunk = [[],[]];
      break;
    case 'hangman': {
      const [category,...words] = wordPairs[draw(wordPairs.length)];
      secret = shuffled(words,draw);
      duel.category = category;
      duel.tracks = words.map(w => ({mask:'_'.repeat(w.length), used:'', errors:0, done:false}));
      break;
    }
    case 'rps': duel.count = 0; duel.pending = false; break;
    case 'quiz':
      secret = shuffled(quizBank,draw).slice(0,10).map(([title,answer,...rest]) => {
        const options = shuffled([answer,...rest],draw);
        return {title,options,key:options.indexOf(answer)};
      });
      duel.total = secret.length;
      duel.count = 0;
      showQuiz(duel,secret);
      break;
    default: return {};
  }
  return {duel,secret};
}

function finishDuel(state) {
  const [a,b] = state.duel.scores;
  state.winner = a === b ? null : a > b ? 0 : 1;
  state.phase = 'finished';
}

function dropPiece(state,me,i) {
  const d = state.duel, three = state.game === 'tictac';
  const cols = three ? 3 : 7, goal = three ? 3 : 4;
  duelIndex(i,three ? 9 : cols);
  if (!three) while (i+cols < d.cells.length && d.cells[i+cols] === null) i += cols;
  duelRequire(d.cells[i] === null,three ? 'Esa casilla ya está ocupada.' : 'La columna está llena.');
  d.cells[i] = me;
  d.last = i;
  for (const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]) {
    const line = [i];
    for (const dir of [-1,1]) {
      let x = i%cols, y = Math.floor(i/cols);
      for (;;) {
        x += dx*dir;
        y += dy*dir;
        if (x < 0 || x >= cols || d.cells[y*cols+x] !== me) break;
        line.push(y*cols+x);
      }
    }
    if (line.length >= goal) {
      d.line = line;
      d.scores[me] = 1;
      return finishDuel(state);
    }
  }
  if (!d.cells.includes(null)) finishDuel(state);
  else state.turn = 1-me;
}

function flipMemory(state,me,i) {
  const d = state.duel;
  duelIndex(i,16);
  duelRequire(!d.tiles[i] && (d.open.length !== 1 || d.open[0].i !== i),'Elige otra carta.');
  // El fallo queda a la vista hasta el inicio de la próxima jugada, incluso
  // si la otra pantalla se reconecta o tiene una red más lenta.
  if (d.open.length === 2) d.open = [];
  d.open.push({i,face:state.secret[i]});
  if (d.open.length < 2) return;
  const match = d.open[0].face === d.open[1].face;
  d.last = {player:me,match};
  if (!match) { state.turn = 1-me; return; }
  for (const card of d.open) d.tiles[card.i] = {face:card.face,owner:me};
  d.open = [];
  d.scores[me]++;
  if (d.tiles.every(Boolean)) finishDuel(state);
}

function playPrompt(state,me,choice,draw) {
  const d = state.duel, wheel = state.game === 'wheel';
  if (d.yesNo) duelRequire(Date.now() >= d.revealAt,'La ruleta todavía está girando.');
  const repeat = d.yesNo && d.task === 'REPITE';
  if (wheel && (!d.task || repeat)) {
    duelRequire(choice === 'spin',repeat ? 'Vuelve a girar sin perder tu turno.' : 'Primero gira la ruleta.');
    if (d.yesNo) {
      const sectors = wheelLayout(d);
      d.fromSector = d.sector;
      // Un reintento es independiente y no consume el sorteo del siguiente turno.
      d.sector = repeat ? draw(sectors.length) : state.secret.shift();
      d.task = sectors[d.sector];
      d.revealAt = Date.now() + wheelSpinMs;
    } else {
      // Una sala anterior conserva sus tarjetas hasta la revancha.
      const item = state.secret.shift();
      d.task = item.text;
      d.sector = item.sector;
    }
    return;
  }
  if (d.yesNo) {
    duelRequire(d.task !== 'NO' || choice === 'skip','Te salvaste. Continúa sin hacer el reto.');
  }
  duelRequire(choice === 'done' || choice === 'skip');
  const both = d.yesNo && d.task === 'AMBOS';
  if (choice === 'done') {
    d.scores[me]++;
    if (both) d.scores[1-me]++;
  }
  d.count++;
  d.last = {player:me, skipped:choice === 'skip'};
  if (d.yesNo) {
    d.last.sector = d.sector;
    d.last.saved = d.task === 'NO';
    if (both) d.last.both = true;
    if (d.last.saved) d.last.skipped = false;
    d.revealAt = 0;
  }
  d.task = null;
  if (d.count === d.total) {
    if (wheel) finishDuel(state);
    else { d.question = null; state.phase = 'finished'; }
    return;
  }
  if (!wheel) d.question = state.secret.shift();
  state.turn = 1-me;
}

function fireShot(state,me,i) {
  const d = state.duel, shots = d.shots[me];
  duelIndex(i,64);
  duelRequire(shots[i] === null,'Ya disparaste ahí.');
  const ship = state.secret[1-me].find(cells => cells.includes(i));
  shots[i] = Boolean(ship);
  if (ship) d.scores[me]++;
  const sunk = !!ship && ship.every(cell => shots[cell]);
  if (sunk) d.sunk[me].push(ship);
  d.last = {player:me,i,hit:!!ship,sunk};
  if (d.sunk[me].length === state.secret[1-me].length) finishDuel(state);
  else state.turn = 1-me;
}

function tryLetter(state,me,letter) {
  const d = state.duel, t = d.tracks[me], word = state.secret[me];
  duelRequire(typeof letter === 'string' && letter.length === 1 && alphabet.includes(letter),'Elige una letra.',400);
  duelRequire(!t.done && !t.used.includes(letter),'Esa letra ya se usó.');
  t.used += letter;
  const found = word.includes(letter);
  if (!found) t.errors++;
  t.mask = Array.from(word,c => t.used.includes(c) ? c : '_').join('');
  const solved = !t.mask.includes('_');
  t.done = solved || t.errors === 6;
  // Una palabra resuelta supera a cualquier intento incompleto.
  d.scores[me] = solved ? word.length + 6 - t.errors : t.mask.replaceAll('_','').length;
  d.last = {player:me,letter,found};
  if (d.tracks.every(item => item.done)) {
    d.words = [...state.secret];
    finishDuel(state);
  } else if (!d.tracks[1-me].done) state.turn = 1-me;
}

function hands(state,me,i) {
  const d = state.duel;
  duelIndex(i,3);
  if (!d.pending) {
    state.secret = [i];
    d.pending = true;
    state.turn = 1-me;
    return;
  }
  const other = state.secret[0];
  const winner = other === i ? null : (i-other+3)%3 === 1 ? me : 1-me;
  if (winner !== null) d.scores[winner]++;
  d.count++;
  d.last = {choices: me === 0 ? [i,other] : [other,i],winner};
  state.secret = [];
  d.pending = false;
  // La segunda persona abre la siguiente mano.
  if (d.scores.includes(3)) finishDuel(state);
}

function showQuiz(d,secret) {
  const {title,options} = secret[0];
  d.question = {title,options};
}

function answerQuiz(state,me,i) {
  const d = state.duel;
  duelIndex(i,4);
  const {key,options,title} = state.secret.shift();
  if (i === key) d.scores[me]++;
  d.last = {player:me,title,choice:options[i],answer:options[key],correct:i === key};
  d.count++;
  if (d.count === d.total) { d.question = null; finishDuel(state); }
  else { showQuiz(d,state.secret); state.turn = 1-me; }
}

export function playDuel(state,me,input,draw) {
  switch (state.game) {
    case 'chess': return playChess(state,input);
    case 'tictac':
    case 'connect': return dropPiece(state,me,input.index);
    case 'memory': return flipMemory(state,me,input.index);
    case 'wheel':
    case 'questions': return playPrompt(state,me,input.choice,draw);
    case 'naval': return fireShot(state,me,input.index);
    case 'hangman': return tryLetter(state,me,input.letter);
    case 'rps': return hands(state,me,input.index);
    case 'quiz': return answerQuiz(state,me,input.index);
    default: duelRequire(false,'Esa acción no corresponde al juego.',400);
  }
}
