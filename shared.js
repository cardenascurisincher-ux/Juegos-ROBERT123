import {freshCross,playCross} from './cruz.js';
import {freshMines,playMines} from './minas.js';

import {duelIds, freshDuel, playDuel} from './duelos.js';

export const gameIds = ['dice','cards','cross','mines',...duelIds];

export class RoomError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Reject the incomplete final group so every outcome has equal probability.
function drawIndex(count) {
  if (!Number.isInteger(count) || count < 1 || count > 256) throw new RangeError('Tamaño de sorteo inválido');
  const byte = new Uint8Array(1);
  const limit = 256 - (256 % count);
  do crypto.getRandomValues(byte); while (byte[0] >= limit);
  return byte[0] % count;
}

function drawDeck() {
  const pool = Array.from({length: 36}, (_, i) => i);
  return Array.from({length: 12}, () => pool.splice(drawIndex(pool.length), 1)[0]);
}

export function freshRound(game, round = 1) {
  if (!gameIds.includes(game)) {
    throw new RoomError(400, 'Elige un juego válido.');
  }
  return {
    game, round, phase: 'ready', turn: 0,
    marks: [[], []], dice: [0, 0], last: null, winner: null,
    rematch: [false, false], cardIndex: 0, cardId: null, completed: 0,
    deck: game === 'cards' ? drawDeck() : [],
    ...(game === 'dice' ? {history: []} : {}),
    ...(game === 'cross' ? freshCross(drawIndex) : {}),
    ...(game === 'mines' ? freshMines() : {}),
    ...freshDuel(game, drawIndex)
  };
}

function rollDie(state, me) {
  const value = drawIndex(6) + 1;
  const marks = state.marks[me];
  const repeat = marks.includes(value);
  state.dice[me] = value;
  state.last = {player: me, value, repeat};
  state.history = [...(state.history || []), state.last].slice(-8);
  if (repeat) {
    state.turn = 1 - me;
  } else {
    marks.push(value);
    if (marks.length === 6) {
      state.winner = me;
      state.phase = 'finished';
    }
  }
}

function playCard(state, action) {
  if (action === 'reveal') {
    if (state.cardId !== null) throw new RoomError(409, 'La carta ya está visible.');
    state.cardId = state.deck[state.cardIndex];
    return;
  }
  if (action === 'complete') {
    if (state.cardId === null) throw new RoomError(409, 'Primero muestra la carta.');
    state.completed++;
  }
  state.cardId = null;
  state.cardIndex++;
  state.turn = 1 - state.turn;
  if (state.cardIndex === state.deck.length) state.phase = 'finished';
}

// Both local play and the server use these transitions. Online, the server
// derives the actor from the credential and holds the unrevealed deck.
export function applyMove(state, me, action, first, input={}) {
  if (me !== 0 && me !== 1) throw new RoomError(403, 'La sesión no es válida.');
  if (state.phase === 'closed') throw new RoomError(409, 'La sala está cerrada.');
  switch (action) {
    case 'leave':
      state.phase = 'closed';
      state.cardId = null;
      break;
    case 'start':
      if (me !== 0) throw new RoomError(409, 'Solo quien creó la sala puede iniciar la partida.');
      if (state.phase !== 'ready') throw new RoomError(409, 'La partida aún no se puede iniciar.');
      if (first === 'random') first=drawIndex(2);
      if (first !== 0 && first !== 1) throw new RoomError(400, 'Elige quién empieza.');
      if (state.game === 'chess') state.duel.white = first;
      state.turn = first;
      state.phase = 'playing';
      break;
    case 'rematch':
      if (state.phase !== 'finished') throw new RoomError(409, 'La partida todavía no ha terminado.');
      if (state.rematch[me]) throw new RoomError(409, 'Ya pediste otra partida.');
      state.rematch[me] = true;
      if (state.rematch[0] && state.rematch[1]) {
        Object.assign(state, freshRound(state.game, state.round + 1));
      }
      break;
    case 'play':
    case 'openCell':
    case 'flag':
    case 'guess':
    case 'skipWord':
    case 'roll':
    case 'reveal':
    case 'complete':
    case 'pass':
      if (action === 'play' ? !duelIds.includes(state.game) : ({roll:'dice',reveal:'cards',pass:'cards',complete:'cards',openCell:'mines',flag:'mines',guess:'cross',skipWord:'cross'})[action] !== state.game) {
        throw new RoomError(400, 'Esa acción no corresponde al juego.');
      }
      if (state.phase !== 'playing') throw new RoomError(409, 'La partida no está en curso.');
      if (me !== state.turn) throw new RoomError(409, 'Es el turno de la otra persona.');
      if (action === 'play') playDuel(state, me, input, drawIndex);
      else if (state.game === 'dice') rollDie(state, me);
      else if (state.game === 'mines') playMines(state, me, action, input, drawIndex);
      else if (state.game === 'cross') playCross(state, me, action, input);
      else playCard(state, action);
      break;
    default:
      throw new RoomError(400, 'La acción no es válida.');
  }
  return state;
}
