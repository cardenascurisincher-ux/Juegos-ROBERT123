import {test} from 'node:test';
import assert from 'node:assert/strict';
import {database} from '../local-db.mjs';
import {gameIds} from '../shared.js';
import {registerHooks} from 'node:module';
import {catalog} from '../web/rooms.js';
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
  assert.match(index.headers.get('Content-Security-Policy'),/connect-src 'self' wss:\/\/example\.test /);
  assert.equal(index.headers.get('Cache-Control'),'no-store');
  const version=html.match(/app\.js\?v=([a-f0-9]{16})"/)[1];
  const linked=[...html.matchAll(/(?:href|src)="(\/[^"]+)"/g)].map(m=>m[1]);
  const assets=new Set(linked);
  for(const path of assets){
    const response=await read(path);
    assert.equal(response.status,200,path);
    const asset=new URL(path,url);
    if(!/\.(css|js)$/.test(asset.pathname))continue;
    assert.equal(asset.searchParams.get('v'),version,path);
    assert.match(response.headers.get('Cache-Control'),/immutable/);
    if(!asset.pathname.endsWith('.js'))continue;
    assert.match(response.headers.get('Content-Type'),/^text\/javascript/);
    for(const [,name] of (await response.text()).matchAll(/from ['"]([^'"]+)['"]/g)){
      const child=new URL(name,asset);
      assets.add(child.pathname+child.search);
    }
  }
  assert.ok(assets.has('/rooms.js?v='+version));
  assert.ok(assets.has('/duelos.js?v='+version));
  assert.equal((await read('/app.js?v=anterior')).headers.get('Cache-Control'),'no-store');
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

async function runRoom(game,env,clock,live) {
  const credentials=[crypto.randomUUID(),crypto.randomUUID()];
  let s;
  const send=async(who,action,extra={},status=200)=>{
    const body={code:s?.code,version:s?.version,token:credentials[who],action,...extra};
    if (action==='preview'||action==='list')body.catalog=catalog;
    const pending=[];
    const res=await worker.fetch(new Request(url+'/api/room',{method:'POST',headers:{Origin:url},body:JSON.stringify(body)}),env,{waitUntil:p=>pending.push(p)});
    await Promise.all(pending);
    const data=await res.json();
    assert.equal(res.status,status,game+' '+action+' '+(data.error||''));
    assert.equal(data.secret,undefined);
    assert.equal(data.deck,undefined);
    assert.equal(data.mines?.bombs,undefined);
    assert.equal(data.cross?.answers,undefined);
    if(game==='hangman' && data.phase!=='finished')assert.equal(data.duel?.words,undefined);
    if(game==='quiz')assert.equal(data.duel?.question?.key,undefined);
    if(game==='rps'&&data.duel?.pending)assert.equal(data.duel.choices,undefined);
    if(live && !['state','preview','list','create'].includes(action) && status===200){
      const pair=live.get(data.code);
      assert.ok(pair,game+' '+action);
      assert.deepEqual(pair[who],data);
      assert.equal(pair[1-who].version,data.version);
    }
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
    if(live)assert.deepEqual(live.get(s.code)[other.me],other);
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

// El entorno local aporta las interfaces del runtime de Cloudflare. El Worker,
// la clase RoomFeed, las reglas y las vistas son las mismas de producción.
const shim=registerHooks({resolve(name,context,next){
  if(name==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export class DurableObject{constructor(ctx){this.ctx=ctx}}'};
  return next(name,context);
}});
const {RoomFeed,default:entry}=await import('../cloudflare.mjs');
shim.deregister();

function feedFixture(){
  const feeds=new Map(),live=new Map(),handshakes=[];
  const ROOM_FEED={
    idFromName:key=>key,
    get(id){
      if(!feeds.has(id)){
        const feed=new RoomFeed({
          getWebSockets(seat){
            return [{send(){throw Error('Cerrado')}},{
              send(text){
                const view=JSON.parse(text);
                assert.equal(view.me,Number(seat));
                if(!live.has(view.code))live.set(view.code,[]);
                live.get(view.code)[seat]=view;
              },
              close(){}
            }];
          }
        });
        feeds.set(id,{
          publish:pair=>feed.publish(pair),
          fetch(resource,options){
            handshakes.push([id,resource,options.headers]);
            return new Response(null,{status:200});
          }
        });
      }
      return feeds.get(id);
    }
  };
  return {env:{DB:database(),ROOM_FEED},live,handshakes,feeds};
}

test('las vistas en vivo de las 14 partidas coinciden con las vistas privadas de D1 tras cada jugada',async t=>{
  t.mock.timers.enable({apis:['Date'],now:Date.now()});
  assert.equal(entry,worker);
  const {env,live,feeds}=feedFixture();
  await Promise.all(gameIds.map(id=>runRoom(id,env,t.mock.timers,live)));
  assert.equal(live.size,14);
  assert.equal(feeds.size,14);
  for(const pair of live.values()){
    assert.equal(pair[0].phase,'closed');
    assert.equal(pair[1].phase,'closed');
  }
});

test('solo se abre el canal de la propia sala y del propio asiento, sin reenviar credenciales',async()=>{
  const {env,handshakes}=feedFixture();
  const post=async input=>(await worker.fetch(new Request(url+'/api/room',{method:'POST',body:JSON.stringify(input)}),env)).json();
  const host=crypto.randomUUID(),guest=crypto.randomUUID();
  const {code}=await post({action:'create',name:'A',game:'naval',stake:'libre',token:host,adult:true});
  const connect=(token,origin=url,protocol='entredos.v1')=>worker.fetch(new Request(url+'/api/live',{
    headers:{Upgrade:'websocket',Origin:origin,'Sec-WebSocket-Protocol':protocol+', room.'+code+'.'+token,'X-Player':'0'}
  }),env);
  assert.equal((await read('/api/live')).status,426);
  assert.equal((await connect(host,'https://other.test')).status,403);
  assert.equal((await connect(host,url,'distinto')).status,403);
  assert.equal((await connect(guest)).status,403);
  assert.equal(handshakes.length,0);
  assert.equal((await connect(host)).status,200);
  const joined=await post({action:'join',name:'B',code,adult:true,token:guest});
  assert.equal((await connect(guest)).status,200);
  assert.equal(handshakes[0][0],handshakes[1][0]);
  assert.deepEqual(handshakes.map(([, ,headers])=>headers['X-Player']),['0','1']);
  assert.ok([host,guest].every(key=>!JSON.stringify(handshakes).includes(key)));
  await post({action:'leave',code,version:joined.version,token:host});
  assert.equal((await connect(host)).status,403);
});

test('aunque falle el canal en vivo, la jugada se confirma una sola vez y se recupera por consulta',async t=>{
  const env={DB:database(),ROOM_FEED:{idFromName:()=>{throw Error('Canal desconectado')}}};
  t.mock.method(console,'warn',()=>{});
  const pending=[];
  const post=async input=>worker.fetch(new Request(url+'/api/room',{method:'POST',body:JSON.stringify(input)}),env,{waitUntil:p=>pending.push(p)});
  const token=crypto.randomUUID();
  const {code}=await (await post({action:'create',game:'tictac',name:'A',token,adult:true,stake:'libre'})).json();
  const guest=crypto.randomUUID();
  const {version}=await (await post({action:'join',name:'B',token:guest,code,adult:true})).json();
  const started=await (await post({action:'start',first:0,code,version,token})).json();
  const input={action:'play',code,token,index:3,version:started.version};
  const res=await post(input);
  assert.equal(res.status,200);
  const moved=await res.json();
  assert.equal((await post(input)).status,409);
  const received=await (await post({action:'state',code,token:guest,since:started.version})).json();
  assert.equal(received.version,moved.version);
  assert.equal(received.duel.cells[3],0);
  assert.equal(received.turn,1);
  await Promise.all(pending);
  assert.equal(pending.length,3);
});
