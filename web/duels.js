import {chessLegal} from '/ajedrez.js';
import {alphabet,wheelLayout} from '/duelos.js';
import {wheelLabels} from '/barajas.js';
import {esc,icon,games,stakes,art} from './ui.js';
import {pieceArt,faceArt,faceNames,wheelArt,chanceWheel} from './illustrations.js';
import {score} from './boards.js';

const rules = {
 chess:'Quien empieza lleva las blancas. Selecciona una pieza y toca un destino marcado. Para enrocar, mueve el rey dos casillas. Puedes capturar al paso y elegir la pieza de promoción. Hay tablas por ahogado, material insuficiente, triple repetición o 50 jugadas por lado sin capturas ni movimientos de peón.',
 tictac:'Cada persona usa un símbolo. Elige una casilla libre y completa una fila, una columna o una diagonal de tres. Si se llena sin línea, empatan.',
 connect:'Toca una columna para dejar caer tu ficha. Gana quien conecte cuatro fichas de su color en horizontal, vertical o diagonal.',
 memory:'Voltea dos cartas distintas. Si coinciden, ganas un punto y vuelves a jugar. Si fallas, las cartas se ocultan y cambia el turno. Al formar los ocho pares, gana quien tenga más.',
 wheel:'Cada giro dura cinco segundos. Hay cuatro casillas SÍ, cuatro NO, una AMBOS y una REPITE. Con SÍ te toca el reto y con NO te salvas. Con AMBOS lo hacen juntos y quien giró confirma por los dos. Con Vaso lleno basta un sorbo de agua o jugo por persona. Pueden pasar. Cada participante que cumple suma un punto. Con REPITE vuelves a girar sin gastar turno ni sumar puntos. Tras ocho turnos gana quien tenga más puntos.',
 questions:'Lean por turnos diez preguntas. Pueden responder hablando entre ustedes o pasar. Las respuestas no se escriben en la web. Al final comparten el reto si ambos quieren.',
 naval:'Cada flota se coloca al azar. Hay cuatro barcos de 4, 3, 3 y 2 casillas. Toca una coordenada del radar rival para disparar. Cambia el turno en cada disparo. Consulta tu propia flota desde la otra pestaña. Gana quien hunda los cuatro barcos.',
 hangman:'Cada persona tiene una palabra de la misma categoría y longitud. Elijan una letra por turno. Con seis errores termina tu intento. Cada posición revelada vale un punto. Si completas la palabra, sumas también los intentos que te quedan.',
 rps:'Piedra vence a tijera, tijera a papel y papel a piedra. Las dos elecciones se muestran juntas. Un empate no suma. Quien eligió en segundo lugar empieza la siguiente mano. Gana quien llegue a tres victorias.',
 quiz:'Cada jugador responde cinco preguntas de opción múltiple por turnos. Cada respuesta correcta suma un punto. Gana quien termine con más puntos.'
};
export function duelRules() {
  return Object.keys(rules).map(id=>`<h3>${games[id][0]}</h3><p>${rules[id]}</p>`).join('');
}
const nameOf = (s,i) => esc(s.names[i]);
const feedback = text => `<p class="feedback" role="status">${text}</p>`;
const hint = text => `<p class="smallTip">${text}</p>`;
const key = (content,attrs,active,style='outline',label='') =>
  `<button type="button" data-act="duel" class="${style}" ${attrs} ${active?'':'disabled'} ${label?'aria-label="'+esc(label)+'"':''}>${content}</button>`;
const indexKey = (i,content,active,style,label) => key(content,'data-index="'+i+'"',active,style,label);
const choose = (id,text,active,style='primary') => key(text,'data-choice="'+id+'"',active,style);
const steps = d => `<div class="segments" aria-hidden="true">${Array.from({length:d.total},(_,i)=>`<i class="${i<d.count?'past':i===d.count?'now':''}"></i>`).join('')}</div>`;
const tally = d => d.scores.join(' – ');
const handsText = ['Piedra','Papel','Tijera'];
const handIcons = ['✊','✋','✌️'];
let selected = null, promotion = null, ownFleet = false, covered = false, spin = false;

export function resetDuel(s,old) {
  selected = promotion = null;
  ownFleet = false;
  spin = s.game==='wheel' && s.duel.task && !old?.duel?.task;
  covered = !s.code && s.phase==='playing' &&
    (s.game==='naval' || (s.game==='rps' && s.duel.pending));
}

export function duelInput(b,s,paint,send) {
  const {mode,square,promote,index,letter,choice}=b.dataset;
  if (mode==='ready') { covered=false; paint(); return; }
  if (mode==='fleet' || mode==='attack') { ownFleet=mode==='fleet'; paint(); return; }
  if (mode==='cancel') { promotion=selected=null; paint(); return; }
  if (promote && promotion) return send({...promotion,promote});
  if (square!==undefined) {
    const sq=Number(square);
    const move=selected!==null && chessLegal(s.duel,selected).find(m=>m.to===sq);
    if (move?.promote) { promotion=move; paint(); return; }
    if (move) return send(move);
    selected=selected===sq?null:sq;
    paint();
    return;
  }
  return send(index!==undefined?{index:Number(index)}:letter?{letter}:{choice});
}

export function duelResult(s) {
  const d=s.duel;
  const text={
    chess:d.end, tictac:d.line?.length?'Tres en línea.':'Tablero completo.',
    connect:d.line?.length?'Cuatro en línea.':'Tablero completo.',
    memory:'Se formaron los ocho pares.',wheel:'Completaron los ocho giros.',
    naval:'La flota rival se hundió.',hangman:'Terminaron las dos palabras.',
    rps:'Tres manos ganadas.',quiz:'Terminaron las diez preguntas.'
  };
  if (d.yesNo) return 'Completaron ocho turnos. Cada reto cumplido sumó un punto por persona.';
  if (s.game==='questions') return `Conversaron sobre ${d.scores[0]+d.scores[1]} de ${d.total} preguntas. Pueden compartir el reto final.`;
  return text[s.game]+(s.winner===null?' Si quieren, compartan el reto.':' '+nameOf(s,1-s.winner)+' puede hacer el reto o pasar.');
}

const pieceNames={k:'rey',q:'dama',b:'alfil',r:'torre',n:'caballo',p:'peón'};
const squareName = i => 'abcdefgh'[i%8]+(8-Math.floor(i/8));
function chessView(s,active) {
  const c=s.duel, flip=s.code && s.me!==c.white;
  const own=p=>!!p && (p===p.toUpperCase())===(c.side===0);
  const moves=selected===null?[]:chessLegal(c,selected);
  const grid=c.board.map((_,n)=>{
    const i=flip?63-n:n, p=c.board[i], coord=squareName(i);
    const target=moves.some(m=>m.to===i);
    const label=coord+(p?', '+pieceNames[p.toLowerCase()]+(p===p.toUpperCase()?' de blancas':' de negras'):'')+(target?', destino válido':'');
    const style=['sq', (i+Math.floor(i/8))%2?'dark':'light', i===selected?'chosen':'',
      target?'legal':'', (c.last?.from===i || c.last?.to===i)?'moved':'',c.check&&p===(c.side?'k':'K')?'checked':''].join(' ');
    const coords=(n%8===0?'<small>'+coord[1]+'</small>':'')+(n>=56?'<small class="file">'+coord[0]+'</small>':'');
    return key((p?pieceArt(p):'')+coords,'data-square="'+i+'"',active&&!promotion&&(own(p)||target),style,label);
  }).join('');
  const last=c.last?squareName(c.last.from)+' → '+squareName(c.last.to):'Selecciona una pieza y su destino.';
  const promote=promotion?`<div class="promotion"><b>Elige una pieza</b><div>${[...'qrbn'].map(p=>key(pieceArt(c.side?p:p.toUpperCase()),'data-promote="'+p+'"',true,'outline',pieceNames[p])).join('')}</div>${key('Cancelar','data-mode="cancel"',true,'ghost')}</div>`:'';
  return score(s,s.names.map((_,i)=>i===c.white?'Blancas':'Negras'))+
    feedback((c.check&&!c.end?'¡Jaque! · ':'')+last)+
    `<div class="chess-wrap"><div class="chess-board">${grid}</div>${promote}</div>`;
}

function lineView(s,active) {
  const d=s.duel, three=s.game==='tictac', cols=three?3:7;
  const line=d.cells.map((v,i)=>{
    const pos=three?i:i%cols;
    const piece=v===null?'':three?(v===0?'×':'○'):'';
    const style='disc '+(v===null?'empty':'player'+v)+(d.line.includes(i)?' win':'')+(d.last===i?' placed':'');
    const label=(three?'Casilla '+(i+1):'Columna '+(pos+1)+', fila '+(Math.floor(i/7)+1))+(v===null?' libre':' de '+s.names[v]);
    return indexKey(pos,piece,active&&d.cells[pos]===null,style,label);
  }).join('');
  return score(s,three?['×','○']:['●','●'])+hint(three?'Alinea tres símbolos.':'Toca una columna para soltar tu ficha.')+
    `<div class="${three?'ticks':'four'}">${line}</div>`;
}

function memoryView(s,active) {
  const d=s.duel, failed=d.open.length===2;
  const grid=d.tiles.map((saved,i)=>{
    const card=saved||d.open.find(item=>item.i===i);
    const shown=card?faceArt(card.face):'';
    const style='memo '+(saved?'paired player'+saved.owner:card?(failed?'miss':'reveal'):'');
    const label='Carta '+(i+1)+((card&&!failed)||saved?', '+faceNames[card.face]:'');
    return indexKey(i,shown,active&&!saved&&(!card||failed),style,label);
  }).join('');
  const text=failed?'No coinciden. Elige un nuevo par.':d.open.length?'Elige la segunda carta.':d.last?.match?'¡Par encontrado! Continúa el turno.':'Voltea dos cartas para encontrar un par.';
  return score(s,d.scores)+(s.phase==='playing'?feedback(text):'')+`<div class="memory-board">${grid}</div>`;
}

function wheelFeedback(s) {
  const {last,sectorCount}=s.duel;
  if (!last) return sectorCount?'¿Te toca a ti, a los dos o te salvas?':'¿Te toca el reto o te salvas?';
  if (last.both) return last.skipped?'Los dos pasaron.':'¡Un punto para cada uno!';
  return nameOf(s,last.player)+(last.saved?' se salvó.':last.skipped?' pasó.':' cumplió el reto y sumó un punto.');
}

function wheelVerdict(s,active,who,description) {
  const glass=s.stake==='brindis'||!s.stake;
  switch (s.duel.task) {
    case 'REPITE':
      return ['repeat','¡REPITE!',active?'¡Intenta nuevamente!':who+' vuelve a girar.','Se mantienen el turno y los puntos.'];
    case 'AMBOS':
      return ['both','¡AMBOS!',glass?'¡Toman los dos!':'¡El reto es para los dos!',
        glass?'Un sorbo de agua o jugo por persona. Si cumplen, suman un punto cada uno.':description+' Si cumplen, suman un punto cada uno.'];
    case 'NO': {
      const what=glass?'del vaso lleno':'del reto';
      return ['saved','¡NO!',active?`¡Qué suerte! Te salvaste ${what}.`:`¡Qué suerte! ${who} se salvó ${what}.`];
    }
    case 'SÍ':
      return ['challenge','¡SÍÍÍ!',glass?(active?'¡Te toca tomar':'¡A '+who+' le toca tomar')+' del vaso lleno!':
        (active?'¡Te toca el reto!':'¡A '+who+' le toca el reto!'),glass?'Un sorbo de agua o jugo, a tu ritmo.':description];
  }
}

function chanceView(s,active) {
  const d=s.duel;
  if (s.phase==='finished') return score(s,d.scores);
  const stake=s.stake||'brindis';
  const [label,description]=stakes[stake];
  const remaining=Math.max(0,d.revealAt-Date.now());
  const head=score(s,d.scores)+steps(d)+
    `<div class="wheel-stake">${art(stake)}<span>${label}</span><small>Turno ${d.count+1} de ${d.total}</small></div>`+
    chanceWheel(d.sector,d.fromSector??d.last?.sector,remaining,wheelLayout(d));
  const who=nameOf(s,s.turn);
  if (!d.task) {
    return head+feedback(wheelFeedback(s))+choose('spin',active?'Girar la ruleta':'Esperando a '+who+'…',active,'primary full');
  }
  if (remaining>0) {
    return head+'<div class="wheel-wait" role="status">¿Qué saldrá? <span>La ruleta está girando…</span></div>';
  }
  const [kind,title,message,detail]=wheelVerdict(s,active,who,description);
  const verdict=`<section class="wheel-result ${kind}" role="status">
    <strong>${title}</strong><h2>${message}</h2>${detail?'<p>'+detail+'</p>':''}</section>`;
  if (!active) return head+verdict+hint('Esperando a '+who+'…');
  if (d.task==='REPITE') return head+verdict+choose('spin','Volver a girar',true,'primary full');
  const advance=d.count+1===d.total?'Ver resultado':'Siguiente turno';
  return head+verdict+(d.task==='NO'?choose('skip',advance,true,'primary full'):
    `<div class="cardActions">${choose('skip','Pasar',true,'outline')}${choose('done',d.task==='AMBOS'?'Lo hicimos':'Reto cumplido',true)}</div>`);
}

function promptView(s,active) {
  if(s.duel.yesNo)return chanceView(s,active);
  const d=s.duel, wheel=s.game==='wheel';
  if(s.phase==='finished')return score(s,d.scores);
  const last=d.last?nameOf(s,d.last.player)+(d.last.skipped?' pasó.':wheel?' completó el reto.':' respondió.'):'';
  const spinWheel=wheel?wheelArt(d.sector,spin):'';
  const head=score(s,d.scores)+steps(d);
  if(wheel&&!d.task)return head+spinWheel+feedback(last||'Ocho giros, un reto diferente en cada uno.')+choose('spin','Girar la ruleta',active,'primary full');
  const title=wheel?wheelLabels[d.sector]+' · Giro ':'Pregunta ';
  return head+spinWheel+`<section class="prompt ${spin?'after-spin':''}"><strong>${title}${d.count+1} de ${d.total}</strong>
  <h2>${esc(wheel?d.task:d.question)}</h2></section>
  <div class="cardActions">${choose('skip','Pasar',active,'outline')}${choose('done',wheel?'Reto cumplido':'Ya respondí',active)}</div>`+
    hint(wheel?'Cualquier reto se puede pasar.':'Respondan en voz alta o por su cuenta. La web no guarda su respuesta.');
}

const coordinate = i => 'ABCDEFGH'[Math.floor(i/8)]+(i%8+1);
function navalStatus(s) {
  const l=s.duel.last;
  return l?nameOf(s,l.player)+' · '+coordinate(l.i)+' · '+(l.sunk?'¡Hundido!':l.hit?'¡Tocado!':'Agua.'):'Encuentra los cuatro barcos del rival.';
}
function navalView(s,active) {
  const d=s.duel, me=s.code?s.me:s.turn;
  const head=score(s,d.sunk.map(a=>a.length+'/4'))+feedback(navalStatus(s));
  if(s.phase==='finished') return head+hint('Impactos · '+tally(d));
  const fleet=ownFleet?(s.fleet||s.secret[me]).flat():[];
  const player=ownFleet?1-me:me, shots=d.shots[player], sunk=d.sunk[player].flat();
  const controls=key('Atacar','data-mode="attack" aria-pressed="'+!ownFleet+'"',true)+key('Mi flota','data-mode="fleet" aria-pressed="'+ownFleet+'"',true);
  const grid=shots.map((v,i)=>{
    const kind=sunk.includes(i)?'sunk':v?'hit':v===false?'water':fleet.includes(i)?'ship':'unknown';
    const label=coordinate(i)+' '+({sunk:'hundido',hit:'impacto',water:'agua',ship:'barco',unknown:'sin explorar'})[kind];
    const style='sea '+kind+(d.last?.player===player&&d.last.i===i?' latest':'');
    return (i%8===0?'<small>'+coordinate(i)[0]+'</small>':'')+indexKey(i,v?'×':v===false?'·':'',active&&!ownFleet&&v===null,style,label);
  }).join('');
  return head+`<div class="sea-tabs">${controls}</div><div class="ocean"><span></span>${[...'12345678'].map(n=>'<small>'+n+'</small>').join('')}${grid}</div>`+
    hint((ownFleet?'Tu flota':'Flota rival')+' · '+d.scores[player]+' de 12 impactos · '+d.sunk[player].length+' hundidos');
}

function hangmanView(s,active) {
  const d=s.duel, t=d.tracks[s.turn];
  if(s.phase==='finished') return score(s,d.scores)+d.words.map((w,i)=>hint(nameOf(s,i)+' · '+esc(w)+' · '+d.tracks[i].errors+' errores')).join('');
  const parts=['<circle cx="93" cy="36" r="13"/>','<path d="M93 49v37"/>','<path d="M93 55 73 70"/>','<path d="M93 55l20 15"/>','<path d="M93 86l-15 23"/>','<path d="M93 86l15 23"/>'];
  const drawing=`<svg viewBox="0 0 132 120" class="hanger" fill="none" stroke-linecap="round" stroke-width="5" aria-label="${t.errors} errores"><path stroke="#af8fe5" d="M12 112h49M28 112V8h65v15M28 36 56 8"/><g stroke="#ff89ae">${parts.slice(0,t.errors).join('')}</g></svg>`;
  const keys=[...alphabet].map(c=>key(c,'data-letter="'+c+'"',active&&!t.used.includes(c),'alpha '+(t.used.includes(c)?t.mask.includes(c)?'yes':'no':''))).join('');
  return score(s,d.scores)+feedback(d.last?nameOf(s,d.last.player)+(d.last.found?' acertó la ':' falló con la ')+d.last.letter+'.':'Elige una letra por turno.')+
    drawing+hint(d.category+' · '+(6-t.errors)+' intentos restantes')+`<div class="mystery">${t.mask.split('').join(' ')}</div><div class="keys">${keys}</div>`;
}

function rpsView(s,active) {
  const d=s.duel, last=d.last;
  const history=last?`<div class="hands">${last.choices.map((v,i)=>`<div class="player${i}"><span>${handIcons[v]}</span>${handsText[v]}</div>`).join('')}</div>`+
    feedback('Mano '+d.count+' · '+(last.winner===null?'Empate':nameOf(s,last.winner)+' gana el punto.')):'';
  const picks=handsText.map((v,i)=>indexKey(i,`<span>${handIcons[i]}</span>${v}`,active,'outline')).join('');
  return score(s,d.scores.map(v=>v+'/3'))+history+(s.phase==='finished'?'':
    hint(d.pending?'La primera elección está oculta.':'Gana quien consiga tres puntos.')+`<div class="hands">${picks}</div>`);
}

function quizView(s,active) {
  const d=s.duel,l=d.last;
  const last=l?feedback(nameOf(s,l.player)+(l.correct?' acertó.':' falló.')+' Respuesta correcta · '+esc(l.answer)):'';
  if(!d.question)return score(s,d.scores)+last;
  return score(s,d.scores)+steps(d)+last+`<div class="prompt"><strong>Pregunta ${d.count+1} de ${d.total}</strong><h2>${esc(d.question.title)}</h2></div>
  <div class="answers">${d.question.options.map((a,i)=>indexKey(i,'<b>'+'ABCD'[i]+'</b>'+esc(a),active,'outline')).join('')}</div>`;
}

const views={chess:chessView,tictac:lineView,connect:lineView,memory:memoryView,wheel:promptView,questions:promptView,naval:navalView,hangman:hangmanView,rps:rpsView,quiz:quizView};
export function duelBoard(s,active) {
  if(covered)return `<div class="handoff">${icon('phone',46)}<h2>Pasa el celular a ${nameOf(s,s.turn)}</h2>
    ${feedback(s.game==='naval'?navalStatus(s):'La primera elección está guardada en secreto.')}
    ${key('Ya tengo el celular','data-mode="ready"',true,'primary full')}</div>`;
  return views[s.game](s,active);
}
