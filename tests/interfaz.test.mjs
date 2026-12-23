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
