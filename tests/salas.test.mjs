import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {database} from '../local-db.mjs';
import {roomApi} from '../api.mjs';
import {gameIds} from '../shared.js';
import {gameName,stakes} from '../web/ui.js';
import {catalog,knownRoom,requireRoom,roomCode,isNewer,pollDelay,openFeed} from '../web/rooms.js';

const origin='https://example.test';
function fixture(){
  const DB=database();
  const send=async(body,status=200)=>{
    const res=await roomApi(new Request(origin+'/api/room',{
      method:'POST',headers:{Origin:origin},body:JSON.stringify(body)
    }),{DB});
    const data=await res.json();
    assert.equal(res.status,status,JSON.stringify(data));
    return data;
  };
  const create=(game,stake='libre',listed=true,token=crypto.randomUUID())=>
    send({action:'create',token,game,name:'Sol',stake,adult:true,listed});
  return {send,create,DB};
}

test('el código acepta espacios, minúsculas, guiones y enlaces de la propia web',()=>{
  for(const value of ['JUJ6YD','  juj-6yd ','juJ 6 y d','JUJ\u200b–6YD',origin+'/?sala=juj6yd']){
    assert.equal(roomCode(value,origin),'JUJ6YD');
  }
  for(const bad of ['','JUJ6YD1','JUJ6Y','I0O123','https://otro.test/?sala=JUJ6YD',null]){
    assert.throws(()=>roomCode(bad,origin),/seis caracteres/);
  }
});

test('una sala ajena al catálogo antiguo no rompe el listado ni la invitación',async()=>{
  const {create,send,DB}=fixture();
  const a=await create('dice');
  const b=await create('wheel');
  const c=await create('naval','beso',false);
  const old=await send({action:'list'});
  assert.deepEqual(old.rooms.map(r=>r.code),[a.code]);
  assert.match((await send({action:'preview',code:b.code},409)).error,/Recarga/);
  assert.equal((await send({action:'preview',code:b.code,catalog})).game,'wheel');
  assert.ok((await send({action:'preview',code:c.code,catalog})).available);
  const other=await create('cards');
  await DB.prepare("UPDATE salas SET state=json_set(state,'$.stake','desconocido') WHERE code=?").bind(other.code).run();
  const corrupt=await create('cards');
  await DB.prepare("UPDATE salas SET state='{' WHERE code=?").bind(corrupt.code).run();
  const {rooms}=await send({action:'list',catalog});
  assert.deepEqual(new Set(rooms.map(r=>r.code)),new Set([a.code,b.code]));
  assert.match((await send({action:'preview',code:other.code,catalog},409)).error,/Recarga/);
  assert.equal(knownRoom({code:'JUJ6YD',game:'__proto__',stake:'libre'}),false);
  assert.equal(knownRoom({code:'JUJ6YD',game:'quiz',stake:'constructor'}),false);
  assert.throws(()=>requireRoom({code:'JUJ6YD',game:'quiz'}),/Recarga/);
  assert.doesNotThrow(()=>gameName('nuevo'));
});

test('los 14 juegos con los 8 retos admiten código privado o sala pública y conservan el turno',async t=>{
  const {create,send}=fixture();
  let n=0,full=0,compact=0;
  for(const game of gameIds) for(const stake of Object.keys(stakes)){
    const listed=++n%2===0;
    const token=crypto.randomUUID();
    const {code}=await create(game,stake,listed,token);
    const list=await send({action:'list',catalog,game});
    assert.equal(list.rooms.some(r=>r.code===code),listed);
    const invitation=await send({action:'preview',catalog,code:code.slice(0,3).toLowerCase()+' - '+code.slice(3)});
    requireRoom(invitation,code);
    assert.equal(invitation.stake,stake);
    assert.equal(invitation.game,game);
    const guest=crypto.randomUUID();
    const joined=await send({action:'join',code,name:'Mar',adult:true,token:guest});
    const host=await send({action:'state',code,token,since:1});
    assert.equal(host.version,joined.version);
    const start=await send({action:'start',code,token,first:1,version:host.version});
    const other=await send({action:'state',code,token:guest,since:host.version});
    assert.equal(other.turn,1);
    assert.equal(other.version,start.version);
    const same=await send({action:'state',code,token:guest,since:other.version});
    assert.deepEqual(same,{unchanged:true,version:other.version});
    full+=Buffer.byteLength(JSON.stringify(other));
    compact+=Buffer.byteLength(JSON.stringify(same));
    await send({action:'state',token:crypto.randomUUID(),code,since:other.version},403);
    await send({action:'leave',code,token,version:other.version});
    assert.equal((await send({action:'state',code,token:guest,since:other.version})).phase,'closed');
  }
  assert.equal(n,112);
  assert.ok(compact<full/10);
  t.diagnostic(n+' combinaciones. Datos JSON sin cambios al iniciar: '+full+' bytes antes, '+compact+' bytes ahora.');
});

test('mensajes duplicados o atrasados no sustituyen el tablero actual de la sesión',()=>{
  const room={code:'JUJ6YD',version:8,game:'wheel',stake:'libre',me:1,turn:0,phase:'playing'};
  const next={...room,version:9};
  assert.ok(isNewer(room,next));
  for(const change of [{version:8},{version:7},{me:0},{version:'9'},{code:'ABCDEF'},{stake:'beso'},{game:'dice'}]){
    assert.ok(!isNewer(room,{...next,...change}));
  }
  assert.ok(!isNewer(null,next));
  assert.ok(!isNewer(room,{unchanged:true,version:8}));
  assert.equal(pollDelay(room,false,0),450);
  assert.equal(pollDelay({...room,phase:'waiting'},false,0),650);
  assert.ok(pollDelay(room,false,70000)>pollDelay(room,false,0));
  assert.ok(pollDelay(room,true,0)>pollDelay(room,false,70000));
});

function replaceGlobal(t,name,value){
  const old=Object.getOwnPropertyDescriptor(globalThis,name);
  Object.defineProperty(globalThis,name,{value,configurable:true,writable:true});
  t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name]});
}

test('el canal se recupera al perder red, ignora sockets viejos y se detiene al salir',t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  replaceGlobal(t,'location',new URL(origin));
  const sockets=[],seen=[];
  class Socket {
    constructor(address,protocols){this.address=address;this.protocols=protocols;this.readyState=0;sockets.push(this)}
    open(){this.readyState=1;this.onopen()}
    close(){this.readyState=3;this.onclose()}
  }
  replaceGlobal(t,'WebSocket',Socket);
  let resyncs=0;
  const key=crypto.randomUUID();
  const feed=openFeed('JUJ6YD',key,m=>seen.push(m),()=>resyncs++);
  const first=sockets[0];
  assert.equal(first.address,'wss://example.test/api/live');
  assert.deepEqual(first.protocols,['entredos.v1','room.JUJ6YD.'+key]);
  first.open();
  assert.ok(feed.active);
  first.onmessage({data:'{"version":8}'});
  first.onerror();
  assert.equal(feed.active,false);
  t.mock.timers.tick(1600);
  assert.equal(sockets.length,2);
  sockets[1].open();
  first.onmessage({data:'{"version":6}'});
  sockets[1].onmessage({data:'{"version":9}'});
  assert.deepEqual(seen,[{version:8},{version:9}]);
  assert.equal(resyncs,3);
  feed.close();
  t.mock.timers.tick(40000);
  assert.equal(sockets.length,2);
  assert.equal(feed.active,false);
});

test('Buscar salas y Ver invitación muestran los 14 juegos incluso con respuestas parciales o desordenadas',async t=>{
  const hooks=registerHooks({resolve(name,context,next){
    if(/^\/[a-z]+\.js$/.test(name))return next(new URL('..'+name,import.meta.url).href,context);
    return next(name,context);
  }});
  t.after(()=>hooks.deregister());
  const {send,create}=fixture();
  const rooms=await Promise.all(gameIds.map(game=>create(game)));
  const nodes={},events={};
  const get=id=>nodes[id]??={hidden:true,isConnected:true,dataset:{},value:'',addEventListener(){},querySelector(){return null},querySelectorAll(){return []},setAttribute(){},removeAttribute(){},
    close(){this.open=false},showModal(){this.open=true}};
  replaceGlobal(t,'document',{getElementById:get,querySelectorAll:()=>[],addEventListener:(name,action)=>events[name]=action});
  replaceGlobal(t,'window',{addEventListener(){},scrollTo(){}});
  replaceGlobal(t,'history',{replaceState(){}});
  replaceGlobal(t,'location',new URL('http://example.test/'));
  replaceGlobal(t,'sessionStorage',{getItem(){return null}});
  replaceGlobal(t,'FormData',class{constructor(f){this.f=f} get(k){return this.f[k]}});
  let invalid=false,late;
  replaceGlobal(t,'fetch',async(_,options)=>{
    const body=JSON.parse(options.body);
    assert.deepEqual(body.catalog,catalog);
    if(body.action==='list'&&body.game==='cards')return new Promise((_,reject)=>{late=reject});
    const data=await send(body);
    if(data.rooms)data.rooms.unshift(null,{code:'JUJ6YD',game:'extra',stake:'libre'});
    if(invalid&&data.available)delete data.game;
    return Response.json(data);
  });
  await import('../web/app.js?test-salas');
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  const click=async act=>{events.click({target:{closest:()=>({dataset:{act}})}});await flush()};
  const preview=async code=>{
    events.submit({preventDefault(){},target:{dataset:{form:'preview'},code}});
    await flush();
  };
  await click('join');
  assert.equal(nodes.foundRooms.innerHTML.match(/data-code=/g).length,14);
  get('roomFilter').value='cards';
  await click('refresh');
  get('roomFilter').value='quiz';
  await click('refresh');
  get('foundRooms').textContent='';
  late(Error('Red lenta'));
  await flush();
  assert.doesNotMatch(get('foundRooms').textContent,/No se pudo/);
  assert.match(get('foundRooms').innerHTML,/Duelo de conocimientos/);
  for(const {game,code} of rooms){
    await preview(code);
    assert.ok(nodes.inside.innerHTML.includes(gameName(game)));
    assert.ok(nodes.inside.innerHTML.includes(code));
    assert.match(nodes.inside.innerHTML,/Unirme a la sala/);
    assert.doesNotMatch(nodes.inside.innerHTML,/undefined|Cannot read/);
    await click('dismiss');
    await click('join');
  }
  invalid=true;
  await preview(rooms[0].code);
  assert.match(nodes.formError.textContent,/Recarga la página/);
  assert.doesNotMatch(nodes.formError.textContent,/undefined|Cannot read/);
});
