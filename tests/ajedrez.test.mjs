import test from 'node:test';
import assert from 'node:assert/strict';
import {chessLegal, newChess, playChess} from '../ajedrez.js';
import {applyMove, freshRound} from '../shared.js';

function start(first=0) {
  return applyMove(freshRound('chess'),0,'start',first);
}
function square(name) {
  return (8-Number(name[1]))*8 + 'abcdefgh'.indexOf(name[0]);
}
function play(s,notation) {
  for(const move of notation.split(' ')) {
    applyMove(s,s.turn,'play',undefined,{from:square(move),to:square(move.slice(2)),promote:move[4]});
  }
}
function position(pieces,side=0,rights='') {
  const s=start();
  const c=s.duel;
  c.board.fill('');
  c.side=s.turn=side;
  c.rights=rights;
  for(const [sq,piece] of Object.entries(pieces)) c.board[square(sq)]=piece;
  return s;
}

test('ajedrez, movimientos legales a profundidad tres desde la posición inicial',()=>{
  function perft(s,n) {
    const moves=chessLegal(s.duel);
    if(n===1)return moves.length;
    return moves.reduce((sum,m)=>{
      const next=structuredClone(s);
      playChess(next,m);
      return sum+perft(next,n-1);
    },0);
  }
  assert.deepEqual([1,2,3].map(n=>perft(start(),n)),[20,400,8902]);
});

test('las blancas se asignan a quien empieza, mate y revancha limpia',()=>{
  const s=start(1);
  assert.equal(s.duel.white,1);
  assert.throws(()=>play(s,'e7e5'),{status:409});
  assert.throws(()=>play(s,'a1a3'),{status:409});
  play(s,'f2f3 e7e5 g2g4 d8h4');
  assert.equal(s.winner,0);
  assert.equal(s.duel.check,true);
  assert.equal(s.phase,'finished');
  assert.equal(chessLegal(s.duel).length,0);
  applyMove(s,1,'rematch');
  applyMove(s,0,'rematch');
  assert.deepEqual(s.duel,newChess());
  assert.deepEqual(s.secret,[]);
});

test('enroque largo y corto, nunca atravesando una casilla amenazada',()=>{
  const s=position({e1:'K',h1:'R',e8:'k',a8:'r'},0,'Kq');
  play(s,'e1g1 e8c8');
  assert.equal(s.duel.board[square('f1')],'R');
  assert.equal(s.duel.board[square('d8')],'r');
  assert.equal(s.duel.rights,'');
  const attacked=position({e1:'K',h1:'R',e8:'k',f8:'r'},0,'K');
  assert.throws(()=>play(attacked,'e1g1'),{status:409});
  const pinned=position({e1:'K',e2:'R',e8:'r',a8:'k'});
  assert.throws(()=>play(pinned,'e2d2'),{status:409});
});

test('captura al paso solo en la jugada siguiente y sin exponer el rey',()=>{
  const s=start();
  play(s,'e2e4 a7a5 e4e5 d7d5');
  const expired=structuredClone(s);
  play(s,'e5d6');
  assert.equal(s.duel.board[square('d5')],'');
  play(expired,'a2a3 a5a4');
  assert.throws(()=>play(expired,'e5d6'),{status:409});
  const pin=position({e1:'K',e5:'P',d5:'p',e8:'r',a8:'k'});
  pin.duel.ep=square('d6');
  assert.throws(()=>play(pin,'e5d6'),{status:409});
});

test('la promoción requiere una pieza permitida y se detectan tablas',()=>{
  const s=position({h1:'K',a7:'P',h8:'k'});
  for(const suffix of ['','p','k','Q'])assert.throws(()=>play(s,'a7a8'+suffix),{status:409});
  for(const suffix of 'qrnb'){
    const trial=structuredClone(s);
    play(trial,'a7a8'+suffix);
    assert.equal(trial.duel.board[0],suffix.toUpperCase());
    if('nb'.includes(suffix))assert.match(trial.duel.end,/insuficiente/);
  }
  const stalemate=position({c6:'K',b5:'Q',a8:'k'});
  play(stalemate,'b5b6');
  assert.match(stalemate.duel.end,/ahogado/);
  const rep=start();
  play(rep,'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8');
  assert.equal(rep.winner,null);
  assert.match(rep.duel.end,/repetición/);
  const fifty=start();
  fifty.duel.half=99;
  play(fifty,'b1c3');
  assert.match(fifty.duel.end,/50/);
});
