import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {freshRound,applyMove} from '../shared.js';
import {games} from '../web/ui.js';
import {duelArt} from '../web/illustrations.js';
import {duelIds} from '../duelos.js';

// Resolver las mismas rutas de los módulos que sirve el Worker.
const hooks=registerHooks({resolve(name,context,next) {
  if(/^\/[a-z]+\.js$/.test(name))return next(new URL('..'+name,import.meta.url).href,context);
  return next(name,context);
}});
const {duelBoard,duelInput,resetDuel}=await import('../web/duels.js');
const {puzzle}=await import('../web/boards.js');

test('los diez tableros se renderizan con control de turnos y textos escapados',()=>{
  for(const game of duelIds){
    assert.doesNotMatch(duelArt(game),/undefined|NaN/);
    const s=applyMove(freshRound(game),0,'start',1);
    s.code='ABCDEF';s.names=['<img>','Sol'];s.me=0;
    if(game==='naval')s.fleet=s.secret[0];
    delete s.secret;
    resetDuel(s);
    const html=duelBoard(s,false);
    assert.doesNotMatch(html,/<img>|undefined|NaN/);
    assert.match(html,/&lt;img&gt;/);
    assert.match(html,/disabled/);
    s.me=1;
    assert.match(duelBoard(s,true),/data-act="duel"/);
  }
  const s=applyMove(freshRound('mines'),0,'start',1);
  const grid=puzzle({...s,names:['Luz','Leo']},true);
  assert.equal(grid.match(/data-cell=/g).length,144);
  assert.equal(grid.match(/0\/25/g).length,2);
});

test('la pantalla compartida oculta la primera mano y la flota entre turnos',()=>{
  for(const game of ['rps','naval']){
    const s=applyMove(freshRound(game),0,'start',0);
    s.names=['A','B'];
    applyMove(s,0,'play',undefined,{index:0});
    resetDuel(s);
    const cover=duelBoard(s,true);
    assert.match(cover,/Pasa el celular a B/);
    assert.doesNotMatch(cover,/✊|data-index|class="sea /);
    duelInput({dataset:{mode:'ready'}},s,()=>{},assert.fail);
    assert.match(duelBoard(s,true),/data-index/);
    if(game==='naval'){
      duelInput({dataset:{mode:'fleet'}},s,()=>{},assert.fail);
      assert.equal(duelBoard(s,true).match(/class="sea (ship|hit)/g).length,12);
    }
  }
});

test('ajedrez transmite solo los movimientos seleccionados en dos toques',()=>{
  const s=applyMove(freshRound('chess'),0,'start',0);
  s.names=['Ana','Beto'];
  resetDuel(s);
  let sent;
  const tap=square=>duelInput({dataset:{square}},s,()=>{},input=>{sent=input});
  tap('52');
  assert.equal(sent,undefined);
  assert.equal(duelBoard(s,true).match(/destino válido/g).length,2);
  tap('36');
  assert.deepEqual(sent,{from:52,to:36});
});

// DOM mínimo para ejecutar el módulo de inicio sin red ni impresiones reales.
test('AdSense se solicita una vez por pestaña HTTPS, nunca en invitaciones ni durante partidas',async()=>{
  const nodes={}, listeners={}, values=new Map(), scripts=[];
  const get=id=>nodes[id]??={hidden:true,dataset:{},addEventListener(){},querySelector:()=>null,querySelectorAll:()=>[],setAttribute(){},removeAttribute(){},
    close(){this.open=false},showModal(){this.open=true}};
  const old=new Map();
  const stub=(key,value)=>{old.set(key,globalThis[key]);globalThis[key]=value};
  stub('document',{getElementById:get,querySelectorAll:()=>[],createElement:()=>({}),head:{append:s=>scripts.push(s)},addEventListener:(type,fn)=>listeners[type]=fn});
  stub('window',{addEventListener(){},scrollTo(){}});
  stub('history',{replaceState(){}});
  stub('sessionStorage',{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)});
  stub('location',new URL('https://example.test/'));
  stub('FormData',class {get(k){return {name:'Uno',other:'Dos',rounds:'12'}[k]} getAll(){return ['reir']}});
  stub('fetch',async()=>({ok:false,status:404,json:async()=>({error:'Sala de prueba'})}));
  try{
    await import('../web/app.js?inicio');
    assert.equal(scripts.length,1);
    assert.match(scripts[0].src,/adsbygoogle\.js\?client=ca-pub-6700120737716653$/);
    assert.match(nodes.entryAd.innerHTML,/data-ad-slot="7564886865"/);
    assert.equal(nodes.entryAd.hidden,false);
    scripts[0].onload();
    assert.equal(window.adsbygoogle.length,1);
    const click=(act,extra={})=>listeners.click({target:{closest:()=>({dataset:{act,...extra}})}});
    const settle=()=>new Promise(resolve=>setImmediate(resolve));
    for(const game of Object.keys(games)){
      click(game);
      assert.ok(nodes.gameInfo.innerHTML.includes(games[game][0]));
      click('local');
      listeners.submit({preventDefault(){},target:{dataset:{form:'local'}}});
      await settle();
      assert.equal(nodes.entryAd.hidden,true);
      click('start',{first:'0'});
      await settle();
      assert.match(nodes.panel.innerHTML,/Turno de Uno/);
      click('leave');
      await settle();
    }
    assert.equal(scripts.length,1);
    await import('../web/app.js?recargar');
    assert.equal(scripts.length,1);
    values.clear();
    globalThis.location=new URL('http://example.test/');
    await import('../web/app.js?local');
    globalThis.location=new URL('https://example.test/?sala=ABCDEF');
    await import('../web/app.js?invitacion');
    await settle();
    assert.equal(scripts.length,1);
    assert.equal(values.has('entre:adShown'),false);
  }finally{
    for(const [key,val] of old)if(val===undefined)delete globalThis[key];else globalThis[key]=val;
    hooks.deregister();
  }
});

test('salas SÍ/NO de ocho casillas conservan la flecha y los mensajes hasta la revancha',t=>{
  t.mock.timers.enable({apis:['Date'],now:20000});
  const s=applyMove(freshRound('wheel'),0,'start',0);
  delete s.duel.sectorCount;
  s.stake='brindis';s.names=['Sol','Mar'];
  s.secret=[2,3,4,5,6,7,0,1];
  for(const sector of [...s.secret]){
    const active=()=>duelBoard(s,true);
    applyMove(s,s.turn,'play',undefined,{choice:'spin'});
    assert.equal(active().match(/>SÍ<\/b>/g).length,4);
    assert.equal(active().match(/>NO<\/b>/g).length,4);
    assert.match(active(),new RegExp('--angle:'+(-45*sector)+'deg'));
    assert.match(active(),/--time:5000ms/);
    t.mock.timers.tick(4999);
    assert.match(active(),/La ruleta está girando/);
    assert.doesNotMatch(active(),/data-choice|wheel-result|Te salvaste|Te toca tomar/);
    t.mock.timers.tick(1);
    assert.doesNotMatch(active(),/rolling/);
    if(sector%2){
      assert.match(active(),/¡NO!/);
      assert.match(active(),/¡Qué suerte! Te salvaste del vaso lleno/);
      assert.doesNotMatch(active(),/Reto cumplido|tomar|sorbo/);
      assert.match(duelBoard(s,false),/Mar se salvó del vaso lleno/);
      assert.match(active(),s.duel.count===7?/Ver resultado/:/Siguiente turno/);
    }else{
      assert.match(active(),/¡SÍÍÍ!/);
      assert.match(active(),/¡Te toca tomar del vaso lleno!/);
      assert.match(active(),/agua o jugo/);
      assert.match(active(),/Reto cumplido/);
      assert.match(active(),/Pasar/);
      assert.match(duelBoard(s,false),/A Sol le toca tomar/);
    }
    assert.doesNotMatch(duelBoard(s,false),/data-choice/);
    applyMove(s,s.turn,'play',undefined,{choice:sector%2?'skip':'done'});
  }
  assert.doesNotMatch(duelBoard(s,false),/vaso lleno/i);
  applyMove(s,0,'rematch');applyMove(s,1,'rematch');
  assert.equal(s.duel.sectorCount,10);
});

test('la flecha y los rótulos coinciden en las diez casillas para las dos pantallas',t=>{
  t.mock.timers.enable({apis:['Date'],now:20000});
  const labels=['SÍ','NO','SÍ','NO','AMBOS','SÍ','NO','SÍ','NO','REPITE'];
  for(const [i,label] of labels.entries()){
    const s=applyMove(freshRound('wheel'),0,'start',0);
    s.stake='brindis';s.names=['Sol','Mar'];
    s.secret[0]=i;
    applyMove(s,0,'play',undefined,{choice:'spin'});
    const moving=duelBoard(s,true);
    assert.equal(s.duel.task,label);
    assert.ok(moving.includes('--angle:'+(-36*i)+'deg'));
    assert.ok(moving.includes('--half:18deg'));
    const marks=[...moving.matchAll(/<b[^>]*style="transform:rotate\((\d+)deg\)">([^<]+)/g)];
    assert.deepEqual(marks.map(m=>m[2]),labels);
    assert.equal(Number(marks[i][1]),36*i);
    assert.doesNotMatch(moving,/data-choice|wheel-result/);
    t.mock.timers.tick(5000);
    const active=duelBoard(s,true),other=duelBoard(s,false);
    assert.doesNotMatch(other,/data-choice/);
    if(label==='REPITE'){
      assert.match(active,/¡Intenta nuevamente!/);
      assert.match(active,/data-choice="spin"[^>]*>Volver a girar/);
      assert.doesNotMatch(active,/data-choice="(done|skip)"/);
      assert.match(other,/Sol vuelve a girar/);
      applyMove(s,0,'play',undefined,{choice:'spin'});
      assert.match(duelBoard(s,true),/--from:-2484deg/);
      assert.match(duelBoard(s,false),/Turno 1 de 8/);
    }else if(label==='AMBOS'){
      for(const html of [active,other])assert.match(html,/¡Toman los dos!/);
      assert.match(active,/Lo hicimos/);
      assert.match(active,/Pasar/);
      s.stake='baile';
      assert.match(duelBoard(s,false),/¡El reto es para los dos!/);
      assert.doesNotMatch(duelBoard(s,true),/sorbo|vaso lleno/i);
      applyMove(s,0,'play',undefined,{choice:'done'});
      assert.match(duelBoard(s,true),/Un punto para cada uno/);
    }else{
      assert.match(active,label==='SÍ'?/¡Te toca tomar del vaso lleno!/:/Te salvaste del vaso lleno/);
    }
  }
});

test('la ruleta también respeta el reto que la pareja elige en lugar de Vaso lleno',t=>{
  t.mock.timers.enable({apis:['Date'],now:10000});
  const s=applyMove(freshRound('wheel'),0,'start',0);
  s.stake='baile';s.names=['Sol','Mar'];
  s.secret[0]=5;
  applyMove(s,0,'play',undefined,{choice:'spin'});
  t.mock.timers.tick(5000);
  const html=duelBoard(s,true);
  assert.match(html,/Baile privado/);
  assert.match(html,/¡Te toca el reto!/);
  assert.doesNotMatch(html,/vaso lleno/i);
});
