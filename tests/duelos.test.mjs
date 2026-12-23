import test from 'node:test';
import assert from 'node:assert/strict';
import {applyMove, freshRound, gameIds} from '../shared.js';
import {duelIds,alphabet} from '../duelos.js';
import {games} from '../web/ui.js';
import {quizBank,wordPairs,wheelTasks,wheelLabels} from '../barajas.js';

const begin = game => applyMove(freshRound(game),0,'start',0);
const play = (s,data) => applyMove(s,s.turn,'play',undefined,typeof data==='number'?{index:data}:data);

test('el catálogo y la sala admiten exactamente los mismos 14 juegos',()=>{
  assert.equal(new Set(gameIds).size,14);
  assert.deepEqual(Object.keys(games).sort(),[...gameIds].sort());
  assert.equal(wheelLabels.length,wheelTasks.length);
  assert.equal(new Set(quizBank.map(q=>q[0])).size,quizBank.length);
  for(const q of quizBank)assert.equal(new Set(q).size,5);
  for(const [,a,b] of wordPairs){
    assert.equal(a.length,b.length);
    assert.notEqual(a,b);
    assert.ok([...(a+b)].every(l=>alphabet.includes(l)));
  }
});

test('se rechazan acciones cruzadas, fuera de turno y entradas mal formadas sin cambiar el estado',()=>{
  for(const id of gameIds){
    const s=begin(id), before=structuredClone(s);
    assert.throws(()=>applyMove(s,0,id==='dice'?'play':'roll'),{status:400});
    if(!duelIds.includes(id))continue;
    assert.throws(()=>applyMove(s,1,'play'),{status:409});
    for(const index of [-1,10.1,'0',null,{},[],undefined,64,Infinity]) {
      assert.throws(()=>play(s,{index,from:index,to:index,choice:index,letter:index}));
      assert.deepEqual(s,before);
    }
  }
});

test('tres en raya reconoce filas, columnas, diagonales, casillas ocupadas y empates',()=>{
  for(const line of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]){
    const s=begin('tictac');
    const rest=[0,1,2,3,4,5,6,7,8].filter(i=>!line.includes(i));
    play(s,line[0]);
    assert.throws(()=>play(s,line[0]),{status:409});
    for(const i of [rest[0],line[1],rest[1],line[2]])play(s,i);
    assert.equal(s.winner,0);
    assert.deepEqual(new Set(s.duel.line),new Set(line));
  }
  const s=begin('tictac');
  for(const i of [0,1,2,4,3,5,7,6,8])play(s,i);
  assert.equal(s.phase,'finished');
  assert.equal(s.winner,null);
});

test('conecta cuatro respeta gravedad, columna llena y ambas diagonales',()=>{
  const s=begin('connect');
  for(let k=0;k<6;k++){
    play(s,3);
    assert.equal(s.duel.last,38-7*k);
  }
  assert.throws(()=>play(s,3),{status:409});
  const diagonal=[0,1,1,2,6,2,2,3,6,3,5,3,3];
  for(const seq of [[0,1,0,1,0,1,0],[0,0,1,1,2,2,3],diagonal,diagonal.map(i=>6-i)]){
    const s=begin('connect');
    seq.forEach(i=>play(s,i));
    assert.equal(s.duel.line.length,4);
    assert.equal(s.winner,0);
  }
});

test('memoria alterna tras un fallo y mantiene el turno cuando se forma un par',()=>{
  const s=begin('memory');
  assert.equal(new Set(s.secret).size,8);
  play(s,0);
  assert.throws(()=>play(s,0),{status:409});
  play(s,s.secret.findIndex(v=>v!==s.secret[0]));
  assert.equal(s.turn,1);
  for(let i=0;i<8;i++){
    play(s,s.secret.indexOf(i));
    play(s,s.secret.lastIndexOf(i));
    assert.throws(()=>play(s,s.secret.indexOf(i)),{status:409});
    assert.equal(s.turn,1);
  }
  assert.deepEqual(s.duel.scores,[0,8]);
  assert.equal(s.winner,1);
});

test('ruleta y conversación admiten pasar, sin duplicar consignas ni guardar respuestas',()=>{
  for(const game of ['wheel','questions']){
    const s=begin(game), seen=new Set();
    for(let n=0;n<s.duel.total;n++){
      if(game==='wheel'){
        assert.throws(()=>play(s,{choice:'done'}));
        play(s,{choice:'spin'});
        assert.throws(()=>play(s,{choice:'spin'}));
        seen.add(s.duel.sector);
      }else seen.add(s.duel.question);
      assert.equal(s.turn,n%2);
      play(s,{choice:s.turn?'skip':'done',answer:'respuesta privada'});
      assert.ok(!JSON.stringify(s).includes('respuesta privada'));
    }
    assert.equal(seen.size,s.duel.total);
    assert.equal(s.phase,'finished');
    assert.equal(s.winner,game==='wheel'?0:null);
  }
});

test('batalla naval genera barcos rectos sin superposición y no permite disparar dos veces',()=>{
  for(let n=0;n<50;n++){
    const s=begin('naval');
    for(const fleet of s.secret){
      assert.equal(new Set(fleet.flat()).size,12);
      assert.deepEqual(fleet.map(a=>a.length),[4,3,3,2]);
      for(const ship of fleet){
        assert.ok(ship.every(i=>i>=0&&i<64));
        assert.ok(ship.every((c,i)=>c===ship[0]+i*8) || ship.every((c,i)=>c===ship[0]+i&&Math.floor(c/8)===Math.floor(ship[0]/8)));
      }
    }
    const targets=s.secret[1].flat();
    for(let i=0;i<12;i++){
      play(s,targets[i]);
      if(i<11){
        play(s,i);
        assert.throws(()=>play(s,targets[i]),{status:409});
      }
    }
    assert.equal(s.winner,0);
    assert.equal(s.duel.sunk[0].length,4);
  }
});

test('ahorcado acepta Ñ, descubre letras repetidas y finaliza con seis fallos',()=>{
  const s=begin('hangman');
  s.secret=['MONTAÑA','CASCADA'];
  s.duel.tracks.forEach(t=>t.mask='_______');
  play(s,{letter:'Ñ'});
  play(s,{letter:'A'});
  assert.equal(s.duel.tracks[1].mask,'_A__A_A');
  assert.throws(()=>play(s,{letter:'Ñ'}));
  for(const letter of 'BDFGHI'){
    play(s,{letter});
    if(!s.duel.tracks[1].done)play(s,{letter:'CSD'[s.duel.tracks[1].used.length-1]});
  }
  assert.equal(s.duel.tracks[0].errors,6);
  assert.equal(s.winner,1);
  assert.deepEqual(s.duel.words,s.secret);
});

test('el resultado de las nueve combinaciones de piedra, papel o tijera es simétrico',()=>{
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const s=begin('rps');
    play(s,i);
    assert.equal(s.duel.last,null);
    play(s,j);
    assert.deepEqual(s.duel.last.choices,[i,j]);
    assert.equal(s.duel.last.winner,[[null,1,0],[0,null,1],[1,0,null]][i][j]);
    assert.deepEqual(s.secret,[]);
  }
});

test('duelo de conocimientos da cinco oportunidades a cada persona',()=>{
  const s=begin('quiz'),seen=new Set();
  for(let i=0;i<10;i++){
    const q=s.duel.question;
    assert.equal(s.turn,i%2);
    assert.equal(q.key,undefined);
    seen.add(q.title);
    const answer=quizBank.find(item=>item[0]===q.title)[1];
    play(s,(q.options.indexOf(answer)+s.turn)%4);
    assert.equal(s.duel.last.answer,answer);
  }
  assert.equal(seen.size,10);
  assert.deepEqual(s.duel.scores,[5,0]);
  assert.equal(s.winner,0);
});
