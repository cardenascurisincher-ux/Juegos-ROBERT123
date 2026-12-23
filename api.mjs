import {RoomError, freshRound, applyMove, gameIds} from './shared.js';
import {crossView} from './cruz.js';
import {minesView} from './minas.js';

const roomAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
// Las pestañas de la primera versión solo conocen estos cuatro juegos.
const firstCatalog = ['dice','cards','cross','mines'];
const updateMessage = 'Esta sala necesita una versión más reciente. Recarga la página y vuelve a ingresar el código.';
const roomTTL = 2 * 60 * 60 * 1000;
const roomStakes = new Set(['brindis', 'prenda', 'beso', 'pose', 'masaje', 'secreto', 'baile', 'libre']);
const roomActions = new Set(['create', 'list', 'preview', 'join', 'state', 'start', 'roll', 'reveal', 'complete', 'pass', 'rematch', 'leave', 'guess', 'skipWord', 'openCell', 'flag', 'play']);

function generateRoomCode() {
  // The 32-character alphabet gives each symbol exactly eight byte values.
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, n => roomAlphabet[n % roomAlphabet.length]).join('');
}

function parseRoomCode(value) {
  const code = typeof value === 'string' ? value.replace(/[\s\u200B-\u200D\uFEFF–—-]/g,'').toUpperCase() : '';
  if (code.length !== 6 || [...code].some(c => !roomAlphabet.includes(c))) {
    throw new RoomError(400, 'Ingresa el código de seis caracteres.');
  }
  return code;
}

function playerName(input) {
  if (input.adult !== true) throw new RoomError(400, 'Confirma que eres mayor de edad.');
  const name = typeof input.name === 'string' ? input.name.trim().normalize('NFC') : '';
  if (!/[^\s\p{C}]/u.test(name) || [...name].length > 22 ||
      /[<>\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(name)) {
    throw new RoomError(400, 'Usa un nombre de 1 a 22 caracteres.');
  }
  return name;
}

function validateRoomToken(token) {
  if (typeof token !== 'string' ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(token)) {
    throw new RoomError(403, 'La sesión no es válida.');
  }
}

async function roomTokenHash(code, token) {
  const bytes = new TextEncoder().encode(code + ':' + token.toLowerCase());
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
}

function roomPlayer(room, hash) {
  if (hash === room.host_hash) return 0;
  if (hash === room.guest_hash) return 1;
  return -1;
}

function roomView(room, me) {
  // Credentials live in separate database columns, never inside state.
  const {deck, cross, mines, secret, ...visible} = room.state;
  if (room.state.game === 'naval' && room.state.phase === 'playing') visible.fleet = secret[me];
  // El reloj de cada teléfono puede ser distinto. Solo enviamos el tiempo
  // restante del giro actual, incluso al entrar de nuevo con la misma sesión.
  if (visible.duel?.revealAt) {
    const {revealAt,...duel} = visible.duel;
    visible.duel = {...duel, remainingMs:Math.max(0, revealAt - Date.now())};
  }
  if (cross) visible.cross = crossView(room.state).cross;
  if (mines) visible.mines = minesView(room.state).mines;
  return {...visible, code: room.code, version: room.version, me};
}

async function createRoom(db, input) {
  const name = playerName(input);
  if (!roomStakes.has(input.stake)) throw new RoomError(400, 'Elige un reto válido.');
  const state = {
    ...freshRound(input.game), phase: 'waiting', names: [name, ''], stake: input.stake,
    ...(input.listed===true ? {listed:true} : {})
  };
  const now = Date.now();
  await db.prepare('DELETE FROM salas WHERE expires_at <= ?').bind(now).run();
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateRoomCode();
    const hash = await roomTokenHash(code, input.token);
    const result = await db.prepare(
      'INSERT INTO salas (code, host_hash, version, state, expires_at) VALUES (?, ?, 1, ?, ?) ON CONFLICT(code) DO NOTHING'
    ).bind(code, hash, JSON.stringify(state), now + roomTTL).run();
    if (result.meta.changes === 1) return roomView({code, version: 1, state}, 0);
  }
  throw new RoomError(503, 'No se pudo crear la sala. Inténtalo de nuevo.');
}

async function loadRoom(db, code, since = null) {
  const row = await db.prepare(
    'SELECT code, host_hash, guest_hash, version, CASE WHEN version = ? THEN NULL ELSE state END AS state ' +
    'FROM salas WHERE code = ? AND expires_at > ?'
  ).bind(since, code, Date.now()).first();
  if (!row) throw new RoomError(404, 'La sala no existe o ya caducó.');
  if (row.state === null) return row;
  const state = JSON.parse(row.state);
  if (!validRoomInfo(state)) throw new RoomError(409, updateMessage);
  return {...row, state};
}

function validRoomInfo(info) {
  return gameIds.includes(info?.game) && roomStakes.has(info?.stake);
}

async function listRooms(db, input, catalog) {
  const filter = gameIds.includes(input.game) ? input.game : '';
  const code = typeof input.query === 'string' ? input.query.trim().toUpperCase().slice(0,6) : '';
  const result = await db.prepare(`
    SELECT code, json_extract(state, '$.game') AS game, json_extract(state, '$.stake') AS stake
      FROM salas
     WHERE guest_hash IS NULL AND expires_at > ? AND json_valid(state)
       AND json_extract(state,'$.listed') = 1
       AND json_extract(state,'$.phase') = 'waiting'
       AND (? = '' OR json_extract(state,'$.game') = ?)
       AND instr(code, ?) > 0
     ORDER BY expires_at DESC LIMIT 50
  `).bind(Date.now(),filter,filter,code).all();
  return {rooms:result.results.filter(r=>validRoomInfo(r) && catalog.includes(r.game))};
}

async function handleRoomAction(db, input, catalog, notify) {
  const {action, token, version} = input;
  if (!roomActions.has(action)) throw new RoomError(400, 'La acción no es válida.');
  if (action === 'list') return listRooms(db, input, catalog);
  if (action !== 'preview') validateRoomToken(token);
  if (action === 'create') return createRoom(db, input);

  const code = parseRoomCode(input.code);
  const since = action === 'state' && Number.isSafeInteger(input.since) ? input.since : null;
  const room = await loadRoom(db, code, since);
  const {state} = room;
  if (action === 'preview') {
    const available = state.phase === 'waiting' && room.guest_hash === null;
    if (available && !catalog.includes(state.game)) throw new RoomError(409, updateMessage);
    return {code, game: state.game, stake: available ? state.stake : null, available};
  }

  const hash = await roomTokenHash(code, token);
  let me = roomPlayer(room, hash);
  if (action === 'join') {
    const name = playerName(input);
    if (me !== -1) return roomView(room, me);
    if (state.phase !== 'waiting' || room.guest_hash !== null) {
      throw new RoomError(409, 'La sala ya no está disponible.');
    }
    me = 1;
    room.guest_hash = hash;
    state.names[1] = name;
    state.phase = 'ready';
  } else {
    if (me === -1) throw new RoomError(403, 'La sesión no es válida.');
    // Aunque la versión no cambió, comprobamos que la sesión pertenece a la sala.
    if (action === 'state') return room.version === since ? {unchanged:true,version:since} : roomView(room, me);
    if (!Number.isSafeInteger(version)) throw new RoomError(400, 'Falta una versión válida de la partida.');
    if (version !== room.version) throw new RoomError(409, 'La partida cambió. Actualiza la sala.');
    applyMove(state, me, action, input.first, input);
  }

  // A simultaneous move or join can win this update only once. Polls and
  // previews do not extend the room's lifetime or increment its version.
  const now = Date.now();
  const result = await db.prepare(
    'UPDATE salas SET guest_hash = ?, state = ?, version = version + 1, expires_at = ? ' +
    'WHERE code = ? AND host_hash = ? AND version = ? AND expires_at > ?'
  ).bind(room.guest_hash, JSON.stringify(state), now + roomTTL, code, room.host_hash, room.version, now).run();
  if (result.meta.changes !== 1) {
    const current = await loadRoom(db, code);
    if (action === 'join' && roomPlayer(current, hash) === 1) return roomView(current, 1);
    throw new RoomError(409, 'La partida cambió. Actualiza la sala.');
  }
  room.version++;
  // Solo se publica el estado confirmado por la escritura con control de versión.
  if (notify) notify(room);
  return roomView(room, me);
}

function roomResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

export async function roomApi(request, env, notify) {
  try {
    if (request.method !== 'POST') throw new RoomError(405, 'Usa POST para acceder a la sala.');
    if (Number(request.headers.get('Content-Length')) > 4096) throw new RoomError(400, 'Solicitud demasiado grande.');
    let input;
    try {
      const text = await request.text();
      if (text.length > 4096) throw new Error();
      input = JSON.parse(text);
    } catch {
      throw new RoomError(400, 'Envía una solicitud JSON válida.');
    }
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new RoomError(400, 'La solicitud no es válida.');
    }
    // Los navegadores actuales declaran su catálogo al buscar salas. Una pestaña
    // antigua no puede mostrar juegos nuevos. No se bloquean las partidas en curso.
    const catalog = Array.isArray(input.catalog) ? input.catalog :
      request.headers.has('Origin') ? firstCatalog : gameIds;
    return roomResponse(await handleRoomAction(env.DB, input, catalog, notify));
  } catch (error) {
    if (error instanceof RoomError || [400,409].includes(error.status)) return roomResponse({error: error.message}, error.status);
    return roomResponse({error: 'No se pudo acceder a la sala. Inténtalo de nuevo.'}, 500);
  }
}
