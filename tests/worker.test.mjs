import {test} from 'node:test';
import assert from 'node:assert/strict';
import {database} from '../local-db.mjs';
import {gameIds} from '../shared.js';
import '../build.mjs';
const {default:worker}=await import('../dist/server/index.js');
const url='https://example.test';
const read=path=>worker.fetch(new Request(url+path),{});

test('el Worker entrega todos los módulos, el anuncio de inicio, ads.txt y la privacidad',async()=>{
  const index=await read('/');
  assert.equal(index.status,200);
  const html=await index.text();
  assert.match(html,/name="google-adsense-account" content="ca-pub-6700120737716653"/);
  assert.equal(html.match(/id="entryAd"/g).length,1);
  assert.match(html,/href="\/privacidad"/);
  assert.match(index.headers.get('Content-Security-Policy'),/script-src [^;]+googlesyndication/);
  const linked=[...html.matchAll(/(?:href|src)="(\/[^"]+)"/g)].map(m=>m[1]);
  const assets=new Set(linked);
  for(const path of assets){
    const response=await read(path);
    assert.equal(response.status,200,path);
    if(!path.endsWith('.js'))continue;
    assert.match(response.headers.get('Content-Type'),/^text\/javascript/);
    for(const [,name] of (await response.text()).matchAll(/from ['"]([^'"]+)['"]/g)){
      assets.add(new URL(name,url+path).pathname);
    }
  }
  const ad=await (await read('/ads.txt')).text();
  assert.equal(ad.trim(),'google.com, pub-6700120737716653, DIRECT, f08c47fec0942fa0');
  assert.match(await (await read('/privacidad')).text(),/Google AdSense/);
  assert.equal((await read('/drizzle/0000_salas.sql')).status,404);
  const denied=await worker.fetch(new Request(url+'/api/room',{method:'POST',headers:{Origin:'https://other.test'}}),{});
  assert.equal(denied.status,403);
});

function nextMove(s,dbState,n) {
  const {game,duel:d,turn}=s;
  switch(game){
    case 'dice':return {action:'roll'};
    case 'cards':return {action:s.cardId===null?'reveal':'complete'};
    case 'cross':{
      const id=s.cross.words.find(w=>w.by===null).id;
      return {action:'guess',id,answer:dbState.cross.answers[id]};
    }
    case 'mines':return {action:'openCell',index:dbState.mines.bombs?.find(i=>s.mines.cells[i]===-1)??42};
    case 'chess':{
      const [from,to]=[[53,45],[12,28],[54,38],[3,39]][n];
      return {from,to};
    }
    case 'tictac':return {index:[0,3,1,4,2][n]};
    case 'connect':return {index:n%2};
    case 'memory':return {index:dbState.secret[n%2?'lastIndexOf':'indexOf'](Math.floor(n/2))};
    case 'wheel':return {choice:!d.task||d.task==='REPITE'?'spin':d.task==='NO'?'skip':'done'};
    case 'questions':return {choice:turn?'skip':'done'};
    case 'naval':return {index:dbState.secret[1-turn].flat().find(i=>d.shots[turn][i]===null)};
    case 'hangman':return {letter:[...dbState.secret[turn]].find(l=>!d.tracks[turn].used.includes(l))};
    case 'rps':return {index:turn?2:0};
    case 'quiz':return {index:dbState.secret[0].key};
  }
}

async function runRoom(game,env,clock) {
  const credentials=[crypto.randomUUID(),crypto.randomUUID()];
  let s;
  const send=async(who,action,extra={},status=200)=>{
    const body={code:s?.code,version:s?.version,token:credentials[who],action,...extra};
    const res=await worker.fetch(new Request(url+'/api/room',{method:'POST',body:JSON.stringify(body)}),env);
    const data=await res.json();
    assert.equal(res.status,status,game+' '+action+' '+(data.error||''));
    assert.equal(data.secret,undefined);
    assert.equal(data.deck,undefined);
    assert.equal(data.mines?.bombs,undefined);
    assert.equal(data.cross?.answers,undefined);
    if(game==='hangman' && data.phase!=='finished')assert.equal(data.duel?.words,undefined);
    if(game==='quiz')assert.equal(data.duel?.question?.key,undefined);
    if(game==='rps'&&data.duel?.pending)assert.equal(data.duel.choices,undefined);
    return data;
  };
  s=await send(0,'create',{game,name:'Sol',adult:true,stake:'libre',listed:true});
  const list=await send(1,'list',{game});
  assert.deepEqual(list.rooms,[{game,code:s.code,stake:'libre'}]);
  assert.equal((await send(1,'preview')).available,true);
  s=await send(1,'join',{name:'Mar',adult:true});
  s=await send(0,'start',{first:1});
  await send(0,'play',{},['dice','mines','cards','cross'].includes(game)?400:409);
  let count=0;
  while(s.phase==='playing'){
    assert.ok(count<300);
    const other=await send(1-s.me,'state');
    const {me,fleet,...view}=s;
    const {me:me2,fleet:fleet2,...view2}=other;
    assert.notEqual(me,me2);
    assert.deepEqual(view,view2);
    // El jugador de prueba conoce las soluciones solo a través de la BD local.
    const stored=JSON.parse((await env.DB.prepare('SELECT state FROM salas WHERE code=?').bind(s.code).first()).state);
    if(game==='naval'){
      assert.deepEqual(fleet,stored.secret[me]);
      assert.deepEqual(fleet2,stored.secret[me2]);
    }
    if(game==='wheel'&&s.duel.task){
      assert.equal(s.duel.remainingMs,5000);
      assert.equal(s.duel.revealAt,undefined);
      clock.tick(2000);
      const resumed=await send(1-s.turn,'state');
      assert.equal(resumed.duel.remainingMs,3000);
      assert.equal(resumed.duel.sector,s.duel.sector);
      assert.equal(resumed.duel.task,s.duel.task);
      assert.equal(resumed.version,s.version);
      await send(s.turn,'play',{choice:'skip'},409);
      clock.tick(3000);
    }
    const input=nextMove(s,stored,count++);
    s=await send(s.turn,'play',input);
  }
  assert.equal(s.phase,'finished');
  if(game==='mines')assert.deepEqual(s.mines.scores,[25,0]);
  if(game==='rps')assert.equal(s.winner,0);
  const final=await send(1-s.me,'state');
  assert.deepEqual(final.duel,s.duel);
  assert.equal(final.winner,s.winner);
  s=await send(0,'rematch');
  assert.equal(s.phase,'finished');
  s=await send(1,'rematch');
  assert.equal(s.round,2);
  assert.equal(s.phase,'ready');
  assert.deepEqual(s.rematch,[false,false]);
  assert.equal(s.winner,null);
  if(s.duel?.scores)assert.deepEqual(s.duel.scores,[0,0]);
  s=await send(0,'leave');
  assert.equal((await send(1,'state')).phase,'closed');
  return final;
}

test('dos sesiones sincronizan dos reintentos y dos retos de AMBOS tras reconectar',async t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.now()});
  const draws=[9,4,0,1,2,3,5,6,9,4];
  const random=crypto.getRandomValues.bind(crypto);
  t.mock.method(crypto,'getRandomValues',bytes=>bytes.length===1&&draws.length?bytes.fill(draws.shift()):random(bytes));
  const final=await runRoom('wheel',{DB:database()},t.mock.timers);
  assert.equal(final.duel.count,8);
  assert.deepEqual(final.duel.scores,[2,5]);
  assert.equal(final.winner,1);
});

test('14 salas en paralelo, dos sesiones por sala, partida completa, revancha y cierre',async t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.now()});
  const env={DB:database()};
  await Promise.all(gameIds.map(id=>runRoom(id,env,t.mock.timers)));
  t.diagnostic('Dos credenciales independientes en cada una de las 14 salas, Worker compilado y SQLite local.');
});
