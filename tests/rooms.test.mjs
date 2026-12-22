import test from 'node:test';
import assert from 'node:assert/strict';
import {roomApi} from '../api.mjs';
import {database} from '../local-db.mjs';
import {freshRound,applyMove} from '../shared.js';

const host = {name: 'Ana', token: crypto.randomUUID(), adult: true};
const guest = {name: 'Luis', token: crypto.randomUUID(), adult: true};
const other = {name: 'Sol', token: crypto.randomUUID(), adult: true};

function client() {
  const env = {DB: database()};
  return async (input, expected = 200) => {
    const request = new Request('https://example.test/api/room', {
      method: 'POST', body: JSON.stringify(input)
    });
    const response = await roomApi(request, env);
    const text = await response.text();
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.doesNotMatch(text, /"deck"|"[^"]*(?:token|hash)"|[a-f0-9]{64}/i);
    for (const player of [host, guest, other]) assert.ok(!text.includes(player.token));
    const result = JSON.parse(text);
    assert.ok([expected].flat().includes(response.status),
      `${input.action} devolvió ${response.status} (${result.error ?? result.phase})`);
    if (!response.ok) assert.deepEqual(Object.keys(result), ['error']);
    return result;
  };
}

const create = (game = 'dice') => ({action: 'create', ...host, game, stake: 'baile'});
const join = (code, player = guest) => ({action: 'join', code, ...player});
const move = ({code, version}, {token}, action, extra) => ({action, code, version, token, ...extra});

async function readyRoom(send, game) {
  const {code} = await send(create(game));
  return send(join(code));
}

test('el dado tiene seis grupos iguales para ambos jugadores y descarta los valores sobrantes', t => {
  let sequence;
  t.mock.method(crypto, 'getRandomValues', bytes => {
    assert.ok(sequence.length);
    return bytes.fill(sequence.shift());
  });
  for (const player of [0,1]) {
    const counts = [0,0,0,0,0,0];
    for (let byte=0;byte<256;byte++) {
      sequence=[byte,5];
      const s=freshRound('dice');
      applyMove(s,0,'start',player);
      applyMove(s,player,'roll');
      if(byte<252){
        counts[s.last.value-1]++;
        assert.equal(sequence.length,1);
      }else{
        assert.equal(sequence.length,0);
        assert.equal(s.last.value,6);
      }
    }
    assert.deepEqual(counts,[42,42,42,42,42,42]);
  }
});

test('solo aparecen salas públicas libres y se respeta el filtro de juego', async () => {
  const send=client();
  const p=await send(create('dice'));
  const c=await send({...create('cross'),listed:true});
  const m=await send({...create('mines'),listed:true});
  const list=async game=>(await send({action:'list',game})).rooms;
  assert.deepEqual(await list('dice'),[]);
  assert.deepEqual(await list('cross'),[{code:c.code,game:'cross',stake:'baile'}]);
  assert.equal((await list()).some(r=>r.code===p.code),false);
  await send(join(c.code));
  assert.deepEqual(await list(),[{code:m.code,game:'mines',stake:'baile'}]);
  await send(move(m,host,'leave'));
  assert.deepEqual(await list(),[]);
});

test('CruciLetras rota turnos y el servidor no entrega el solucionario',async t=>{
  const send=client();
  const pick=()=>freshRound('cross');
  const random=t.mock.method(crypto,'getRandomValues',b=>b.fill(1));
  const local=pick();
  const s=await readyRoom(send,'cross');
  random.mock.restore();
  assert.equal(s.cross.answers,undefined);
  const begin=await send(move(s,host,'start',{first:1}));
  await send(move(begin,host,'guess',{id:0,answer:local.cross.answers[0]}),409);
  const next=await send(move(begin,guest,'guess',{id:0,answer:local.cross.answers[0]}));
  assert.deepEqual(next.cross.scores,[0,1]);
  assert.equal(next.turn,0);
  assert.equal(next.cross.words[0].pattern,local.cross.answers[0]);
  assert.deepEqual((await send(move(next,host,'state'))).cross,next.cross);
  await send(move(next,host,'openCell',{index:4}),400);
});

test('Buscaminas sincroniza las banderas y las aperturas sin filtrar minas',async()=>{
  const send=client();
  const s=await readyRoom(send,'mines');
  const b=await send(move(s,host,'start',{first:'random'}));
  const actor=[host,guest][b.turn],otherPlayer=[guest,host][b.turn];
  const flag=await send(move(b,actor,'flag',{index:1}));
  assert.equal(flag.turn,b.turn);
  assert.deepEqual((await send(move(flag,otherPlayer,'state'))).mines.flags,[1]);
  await send(move(flag,otherPlayer,'flag',{index:1}),409);
  await send(move(flag,actor,'openCell',{index:1}),409);
  const next=await send(move(flag,actor,'openCell',{index:14}));
  assert.equal(next.mines.cells[14],0);
  assert.equal(next.turn,1-b.turn);
  assert.equal(next.mines.bombs,undefined);
  assert.deepEqual((await send(move(next,otherPlayer,'state'))).mines,next.mines);
});

test('crear y entrar exige mayoría de edad, nombre válido y sesión propia', async () => {
  const send = client();
  await send({...create(), adult: false}, 400);
  await send({...create(), name: '   '}, 400);
  await send({...create(), token: 'inválido'}, 403);
  await send({...create(), stake: 'inválido'}, 400);
  const room = await send(create());
  assert.match(room.code, /^[A-HJ-NP-Z2-9]{6}$/);
  assert.equal(room.phase, 'waiting');
  assert.equal(room.me, 0);
  assert.deepEqual(room.names, ['Ana', '']);
  const preview = await send({action: 'preview', code: room.code.toLowerCase()});
  assert.deepEqual(preview, {code: room.code, game: 'dice', stake: 'baile', available: true});
  await send({...join(room.code), adult: false}, 400);
  await send({...join(room.code), name: '<Luis>'}, 400);
  assert.deepEqual(await send(join(room.code, host)), room);
  await send(move(room, host, 'start', {first: 0}), 409);
  assert.deepEqual(await send(move(room, host, 'state')), room);
});

test('dos invitaciones simultáneas solo ocupan una plaza y ambas vistas coinciden', async () => {
  const send = client();
  const room = await send(create());
  const players = [guest, other];
  const results = await Promise.all(players.map(p => send(join(room.code, p), [200, 409])));
  assert.equal(results.filter(r => r.me === 1).length, 1);
  const index = results.findIndex(r => r.me === 1);
  const joined = results[index];
  const rejected = players[1 - index];
  assert.equal(joined.phase, 'ready');
  assert.deepEqual(joined.names, [host.name, players[index].name]);
  assert.equal(joined.version, room.version + 1);
  assert.deepEqual(await send(move(room, host, 'state')), {...joined, me: 0});
  assert.deepEqual(await send(join(room.code, players[index])), joined);
  await send(join(room.code, rejected), 409);
  await send(move(joined, rejected, 'state'), 403);
  const preview = await send({action: 'preview', code: room.code});
  assert.equal(preview.available, false);
  assert.ok(!('names' in preview));
});

test('reintentar la misma invitación no duplica la entrada ni la versión', async () => {
  const send = client();
  const {code, version} = await send(create());
  const [a, b] = await Promise.all([send(join(code)), send(join(code))]);
  assert.deepEqual(a, b);
  assert.equal(a.version, version + 1);
  assert.equal(a.me, 1);
});

test('solo puede jugar quien tiene el turno y cada versión admite una sola jugada', async () => {
  const send = client();
  const ready = await readyRoom(send);
  await send(move(ready, guest, 'start', {first: 1}), 409);
  await send(move(ready, host, 'start', {first: 2}), 400);
  await send(move(ready, host, 'roll'), 409);
  const room = await send(move(ready, host, 'start', {first: 1}));
  await send(move(room, other, 'roll'), 403);
  await send(move(room, host, 'roll', {me: 1}), 409);
  await send(move(room, guest, 'reveal'), 400);
  await send(move(room, guest, 'rematch'), 409);
  await send(move(room, guest, 'roll', {version: undefined}), 400);
  assert.deepEqual(await send(move(room, host, 'state')), room);
  const roll = move(room, guest, 'roll');
  const results = await Promise.all([send(roll, [200, 409]), send(roll, [200, 409])]);
  assert.equal(results.filter(r => r.error).length, 1);
  await send(roll, 409);
  const current = await send(move(room, guest, 'state'));
  assert.equal(current.version, room.version + 1);
  assert.deepEqual(current.marks, [[], [current.dice[1]]]);
});

test('un número nuevo conserva el turno, un repetido lo cede y seis distintos ganan', async t => {
  const send = client();
  const ready = await readyRoom(send);
  let room = await send(move(ready, host, 'start', {first: 1}));
  // Solo fijamos las tiradas. La creación de la sala usa el generador real.
  const rolls = [3, 3, 1, 2, 3, 4, 5, 6];
  t.mock.method(crypto, 'getRandomValues', bytes => bytes.fill(rolls.shift() - 1));
  room = await send(move(room, guest, 'roll', {value: 6}));
  assert.deepEqual(room.last, {player: 1, value: 3, repeat: false});
  assert.equal(room.turn, 1);
  room = await send(move(room, guest, 'roll'));
  assert.deepEqual(room.last, {player: 1, value: 3, repeat: true});
  assert.deepEqual(room.marks, [[], [3]]);
  assert.equal(room.turn, 0);
  for (let n = 1; n <= 6; n++) {
    assert.equal(room.phase, 'playing');
    assert.equal(room.winner, null);
    room = await send(move(room, host, 'roll'));
    assert.equal(room.dice[0], n);
    assert.equal(room.marks[0].length, n);
  }
  assert.equal(room.phase, 'finished');
  assert.equal(room.winner, 0);
  assert.deepEqual(room.marks, [[1, 2, 3, 4, 5, 6], [3]]);
  assert.deepEqual(await send(move(room, guest, 'state')), {...room, me: 1});
  await send(move(room, host, 'roll'), 409);

  room = await send(move(room, guest, 'rematch'));
  assert.deepEqual(room.rematch, [false, true]);
  assert.equal(room.phase, 'finished');
  await send(move(room, guest, 'rematch'), 409);
  const next = await send(move(room, host, 'rematch'));
  const {deck, ...reset} = freshRound('dice', 2);
  assert.deepEqual(next, {
    ...reset, me: 0, code: room.code, names: room.names, stake: room.stake, version: room.version + 1
  });
  await send(move(next, guest, 'start', {first: 1}), 409);
  room = await send(move(next, host, 'start', {first: 0}));
  assert.equal(room.phase, 'playing');
  assert.equal(room.turn, 0);
});

test('las 12 cartas son únicas, alternan turnos y solo cuentan las completadas', async () => {
  const send = client();
  const ready = await readyRoom(send, 'cards');
  let room = await send(move(ready, host, 'start', {first: 0}));
  await send(move(room, host, 'roll'), 400);
  await send(move(room, host, 'complete'), 409);
  const seen = new Set();
  for (let i = 0; i < 12; i++) {
    const player = [host, guest][i % 2];
    const partner = [guest, host][i % 2];
    assert.equal(room.turn, i % 2);
    assert.equal(room.cardId, null);
    room = await send(move(room, player, 'reveal'));
    assert.ok(Number.isInteger(room.cardId) && room.cardId >= 0 && room.cardId < 36);
    seen.add(room.cardId);
    assert.equal((await send(move(room, partner, 'state'))).cardId, room.cardId);
    await send(move(room, player, 'reveal'), 409);
    await send(move(room, partner, 'complete'), 409);
    room = await send(move(room, player, i % 2 ? 'complete' : 'pass'));
    assert.equal(room.completed, Math.floor((i + 1) / 2));
    assert.equal(room.cardIndex, i + 1);
  }
  assert.equal(seen.size, 12);
  assert.equal(room.phase, 'finished');
  assert.equal(room.cardId, null);
  await send(move(room, host, 'reveal'), 409);
});

test('salir cierra la sala para ambos, oculta la carta e impide nuevas entradas', async () => {
  const send = client();
  let room = await readyRoom(send, 'cards');
  room = await send(move(room, host, 'start', {first: 0}));
  room = await send(move(room, host, 'reveal'));
  await send(move(room, other, 'leave'), 403);
  room = await send(move(room, guest, 'leave'));
  assert.equal(room.phase, 'closed');
  assert.equal(room.cardId, null);
  assert.deepEqual(await send(move(room, host, 'state')), {...room, me: 0});
  await send(move(room, host, 'pass'), 409);
  await send(move(room, guest, 'rematch'), 409);
  await send(join(room.code, other), 409);
  assert.equal((await send({action: 'preview', code: room.code})).available, false);
});
