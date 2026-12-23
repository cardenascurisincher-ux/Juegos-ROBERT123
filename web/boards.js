import {esc,icon} from './ui.js';

let flag=false, chosen=null;
export function clearBoardChoice(){chosen=null;flag=false}
export function toggleFlag(){flag=!flag}
export function selectWord(value){
 const ids=value.split(',').map(Number);
 chosen=ids[(ids.indexOf(chosen)+1)%ids.length];
}
export function historyStrip(s){
 const rolls=s.history||[];
 return `<div class="history"><span>${rolls.length?'Últimas tiradas':'Cada cara tiene 1 de 6 posibilidades'}</span>${rolls.map(h=>`<b class="player${h.player} ${h.repeat?'again':''}" title="${esc(s.names[h.player])} · ${h.value}${h.repeat?' repetido':''}" aria-label="${esc(s.names[h.player])} sacó ${h.value}${h.repeat?' repetido':''}">${h.value}</b>`).join('')}</div>`;
}
export function finishText(s){
 if(s.game==='cards')return 'Compartieron '+s.completed+' de '+(s.deck?.length||12)+' cartas. Les queda el reto final si ambos quieren.';
 if(s.game==='mines'&&s.mines.target)return 'Encontró '+s.mines.target+' minas. '+esc(s.names[1-s.winner])+' puede hacer el reto o pasar.';
 const why=s.game==='dice'?'Completó los seis números.':s.game==='mines'?(s.mines.last?.hit?'Se activó una mina.':'Descubrieron todas las casillas seguras.'):'Completaron el crucigrama.';
 return why+(s.winner===null?' Si quieren, compartan el reto.':' '+esc(s.names[1-s.winner])+' puede hacer el reto o pasar.');
}
export function score(s,points){
 return `<div class="duo">${s.names.map((n,i)=>`<div class="player${i} ${s.phase==='playing'&&s.turn===i?'current':''}"><span>${esc(n)}${s.code&&s.me===i?' (tú)':''}</span><strong>${points[i]}</strong></div>`).join('')}</div>`;
}
export function puzzle(s,active){
 return s.game==='mines'?minesBoard(s,active):crossBoard(s,active);
}
function minesBoard(s,active){
 const m=s.mines,done=s.phase==='finished',last=m.last;
 const status=m.target ? (!last?'La primera apertura es segura. Gana quien encuentre 25 minas.':esc(s.names[last.player])+(last.hit?(done?' encontró la última mina que necesitaba.':' encontró una mina y sigue jugando.'): ' abrió una casilla segura. Cambia el turno.')) : !last?'Evita las seis minas. La primera casilla es segura.':last.hit?'Mina en la casilla '+(last.index+1)+'.':esc(s.names[last.player])+' sumó '+last.gained+(last.gained===1?' punto.':' puntos.');
 const cells=m.cells.map((v,i)=>{
  const hidden=v===-1,marked=m.flags.includes(i);
  const owner=m.target&&v===9?m.owners[i]:null;
  const content=v===9?icon('mines',m.target?17:23):marked?icon('flag',m.target?16:20):v>0?v:'';
  const label='Fila '+(Math.floor(i/m.size)+1)+', columna '+(i%m.size+1)+', '+(v===9?'mina'+(owner!==null?' de '+esc(s.names[owner]):''):marked?'bandera':hidden?'oculta':v===1?'1 mina cerca':v+' minas cerca');
  return `<button class="tile ${owner!==null?'player'+owner+' captured':''} ${hidden?'closed':'clear'} ${marked?'marked':''} ${v===9?'exploded':''} ${last?.index===i?'recent':''} v${v}" data-act="${flag?'flag':'openCell'}" data-cell="${i}" aria-label="${label}" ${active&&hidden&&(flag||!marked)?'':'disabled'}>${content}</button>`;
 }).join('');
 return `${score(s,m.target?m.scores.map(n=>n+'/'+m.target):m.scores)}
 <p class="feedback" role="status">${status}</p>
 <div class="mine-grid${m.target?' mine-race':''}" style="--cols:${m.size}" aria-label="Campo de minas">${cells}</div>
 ${done?'':`<div class="mine-bar"><span>${icon('mines',18)} ${m.target?(m.total-m.scores[0]-m.scores[1])+' por hallar':m.total+' minas'}</span>
 <button class="outline" data-act="toggleFlag" aria-pressed="${flag}" ${active?'':'disabled'}>${icon('flag',18)} ${flag?'Marcando':'Bandera'} · ${m.flags.length}/${m.total}</button></div>
 <p class="smallTip">${flag?'Toca para poner o quitar una bandera. Desactiva este modo para abrir.':'Cada número indica cuántas minas hay en las casillas vecinas.'}</p>`}`;
}
function crossBoard(s,active){
 const c=s.cross,done=s.phase==='finished';
 const open=c.words.filter(w=>w.by===null);
 const current=open.find(w=>w.id===chosen)||open[0];
 chosen=current?.id??null;
 const cells=Array.from({length:c.rows*c.cols},()=>({words:[],letter:'',number:'',owner:null}));
 for(const word of c.words){
  Array.from(word.pattern).forEach((char,n)=>{
   const cell=cells[(word.row+(word.dir==='V'?n:0))*c.cols+word.col+(word.dir==='H'?n:0)];
   if(n===0)cell.number=word.number;
   if(char!=='_')cell.letter=char;
   if(word.by!==null)cell.owner=word.by;
   else cell.words.push(word.id);
  });
 }
 const board=cells.map(cell=>{
  if(cell.owner===null&&!cell.words.length)return '<div></div>';
  const picked=cell.words.includes(chosen);
  return `<button type="button" class="square ${picked?'picked':''} ${cell.owner!==null?'won player'+cell.owner:''}" data-act="word" data-words="${cell.words.join(',')}" ${cell.words.length?'':'disabled'} aria-label="Casilla ${cell.number} ${esc(cell.letter)||'vacía'}"><small>${cell.number}</small>${esc(cell.letter)}</button>`;
 }).join('');
 const tag=w=>w.number+(w.dir==='H'?'H':'V');
 const last=c.last;
 const feedback=last?esc(s.names[last.player])+(last.passed?' pasó.':last.correct?' acertó y sumó un punto.':' no acertó. Cambia el turno.'):'Elige una pista y completa la palabra.';
 const tabs=open.map(w=>`<button type="button" data-act="word" data-words="${w.id}" aria-pressed="${w.id===chosen}" aria-label="Pista ${w.number} ${w.dir==='H'?'horizontal':'vertical'}">${tag(w)}</button>`).join('');
 return `${score(s,c.scores)}<p class="feedback" role="status">${feedback}</p>
 <div class="cross-grid" style="--cols:${c.cols}" aria-label="Crucigrama">${board}</div>
 ${done||!current?'':`<div class="clues">${tabs}</div>
 <div class="hint"><strong>${current.number} ${current.dir==='H'?'horizontal':'vertical'} · ${current.pattern.length} letras</strong><p>${esc(current.clue)}</p>
 <b class="pattern">${esc(current.pattern).split('').join(' ')}</b></div>
 ${active?`<form data-form="guess" class="guess"><input type="hidden" name="id" value="${chosen}"><input type="text" aria-label="Respuesta" placeholder="Tu respuesta" name="answer" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="22" required><button class="primary">Responder</button></form>
 <button type="button" class="ghost" data-act="skipWord" data-word="${chosen}">Pasar el turno</button>`:`<p class="fine">Esperando la respuesta de ${esc(s.names[s.turn])}…</p>`}`}`;
}
