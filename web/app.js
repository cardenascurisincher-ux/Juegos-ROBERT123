import {freshRound,applyMove} from '/shared.js';
import {catalog,knownRoom,requireRoom,roomCode,isNewer,pollDelay,openFeed} from './rooms.js';
import {cards,categories,shuffle} from './game.js';
import {esc,icon,stakes,art,die,gameName,games,cardsArt} from './ui.js';
import {puzzle,clearBoardChoice,selectWord,toggleFlag,historyStrip,finishText} from './boards.js';

import {duelArt} from './illustrations.js';
import {duelBoard,duelResult,duelRules,duelInput,resetDuel} from './duels.js';

const $=id=>document.getElementById(id);
const stage=$('stage'), modal=$('modal'), nav=$('navAction');
for(const item of document.querySelectorAll('[data-icon]')) item.innerHTML=icon(item.dataset.icon,18);
const button=(act,label,cls='primary',extra='')=>`<button type="button" class="${cls}" data-act="${act}" ${extra}>${label}</button>`;
let stake='beso', game='dice', room=null, token='', preview=null, busy=false;
let wheelTimer, pickedStake=false;
let feed=null, lastChange=0, listRequest=0, failedReads=0;
let pollId, toastId, tick, time=30, readCount=0, pauseUntil=0, localSettings;
const online=()=>Boolean(room?.code);
const canAct=()=> !online() || room.turn===room.me;
const storage={
 get(k){try{return sessionStorage.getItem('entre:'+k)}catch{return null}},
 put(k,v){try{sessionStorage.setItem('entre:'+k,v)}catch{}},
 del(k){try{sessionStorage.removeItem('entre:'+k)}catch{}}
};
function notice(msg){
 const node=modal.open?$('formError'):$('toast');
 if(!node)return;
 clearTimeout(toastId);node.textContent=msg;node.hidden=false;
 if(node===$('toast'))toastId=setTimeout(()=>node.hidden=true,3800);
}
function pop(title,html,tag=''){
 $('inside').innerHTML=button('dismiss',icon('close'),'x','aria-label="Cerrar"')+
 `<div class="modal-top">${tag?`<div class="kicker">${tag}</div>`:''}<h2 id="dialogHeading">${title}</h2></div>${html}<p id="formError" class="error" role="alert" hidden></p>`;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
function linkTo(code){return location.origin+'/?sala='+encodeURIComponent(code)}
function showEntryAd(){
 const node=$('entryAd');
 if(!node || location.protocol!=='https:' || storage.get('adShown') || new URL(location.href).searchParams.has('sala'))return;
 storage.put('adShown','1');
 node.hidden=false;
 node.innerHTML='<p class="fine">Publicidad</p><ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-6700120737716653" data-ad-slot="7564886865" data-ad-format="auto" data-full-width-responsive="true"></ins>';
 const script=document.createElement('script');
 script.async=true;script.crossOrigin='anonymous';
 script.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6700120737716653';
 script.onload=()=>{if(!node.hidden)try{(window.adsbygoogle=window.adsbygoogle||[]).push({})}catch{node.hidden=true}};
 script.onerror=()=>{node.hidden=true};
 document.head.append(script);
}
function home(msg=''){
 clearTimeout(wheelTimer);stopSync();stopClock();room=null;token='';preview=null;
 $('network').hidden=true;history.replaceState(null,'','/');
 if(modal.open)modal.close();
 $('findGames').hidden=false;
 nav.dataset.act='join';nav.innerHTML=icon('people',19)+'Buscar salas';
 stage.innerHTML=`<div class="lobby">
 <section class="choices"><div class="kicker">${icon('flame',17)} Retos para parejas</div>
 <h1>¿Qué se <em>juegan?</em></h1>
 <p class="subtitle" id="purpose"></p>
 <div class="options" role="group" aria-label="Elige un reto">
 ${Object.entries(stakes).map(([id,[title]])=>button('pick',art(id)+'<span>'+title+'</span><b>'+icon('check',15)+'</b>','choice',`data-id="${id}"`)).join('')}
 </div><div id="description" class="description" aria-live="polite"></div></section>
 <section class="mode" aria-label="Elegir juego"><div class="modes" role="group" aria-label="14 juegos">
 ${Object.entries(games).map(([id,entry])=>button(id,icon(id,19)+entry[1],'mode-btn','aria-label="'+entry[0]+'" title="'+entry[0]+'"')).join('')}
 </div><div class="mode-inside" id="gameInfo"></div>
 ${button('create',icon('plus')+'Crear sala','primary full')}
 ${button('local',icon('phone',18)+'Jugar en un solo celular','ghost full')}
 </section></div>`;
 selectGame();
 if(msg)notice(msg);
}
function stakeText(g,id){
 if(g==='wheel'&&id==='brindis')return 'Con SÍ, toma un sorbo de agua o jugo de tu vaso lleno. Con AMBOS, toman los dos. Siempre pueden pasar.';
 return stakes[id][1];
}
function chooseStake(){
 for(const item of stage.querySelectorAll('[data-id]'))item.setAttribute('aria-pressed',String(item.dataset.id===stake));
 $('description').innerHTML=icon('heart',21)+'<p>'+stakeText(game,stake)+'</p>';
}
function selectGame(){
 chooseStake();
 for(const b of stage.querySelectorAll('.mode-btn'))b.setAttribute('aria-pressed',String(b.dataset.act===game));
 $('purpose').textContent=game==='wheel'?'Elijan el reto para SÍ y AMBOS.':!['cards','questions'].includes(game)?'Elijan el reto para quien pierda el duelo.':'Elijan un reto para compartir al terminar la partida.';
 const image={dice:'dados',cross:'cruz',mines:'minas'}[game];
 $('gameInfo').innerHTML=`<div class="heroArt">${image?'<img src="/'+image+'.svg" alt="">':game==='cards'?cardsArt:duelArt(game)}</div>
 <h2>${gameName(game)}</h2><p>${games[game][2]}</p>`;
}
function nameField(label='Tu apodo',key='name',example='Escribe tu apodo'){
 return `<label class="field">${label}<input name="${key}" type="text" placeholder="${example}" autocomplete="off" required maxlength="22" pattern=".*\\S.*"></label>`;
}
function setup(mode){
 const local=mode==='local',join=mode==='joinRoom',g=join?preview.game:game,s=join?preview.stake:stake;
 const settings=local && g==='cards'?`<fieldset><legend>Elijan las cartas</legend><div class="chip-list">${Object.entries(categories).map(([key,c])=>`<label><input name="pack" type="checkbox" checked value="${key}">${c.label}</label>`).join('')}</div></fieldset>
 <fieldset><legend>¿Cuántas cartas?</legend><div class="chip-list">${[6,12,18].map(n=>`<label><input type="radio" name="rounds" value="${n}" ${n===12?'checked':''}>${n}</label>`).join('')}</div></fieldset>`:'';
 pop(join?'Únete a la sala':local?'Jueguen juntos':'Crea tu sala',
 `<div class="brief">${art(s)}<div><strong>${stakes[s][0]}</strong><p>${stakeText(g,s)}</p></div></div>
 <form data-form="${mode}">
 ${local?nameField('Primer apodo','name','Persona 1')+nameField('Segundo apodo','other','Persona 2'):nameField()}
 ${settings}
 ${mode==='create'?'<label class="agree visibility"><input type="checkbox" name="listed"><span><strong>Mostrar en Buscar salas</strong><br>Cualquiera podrá ver el juego, el reto y el código, y ocupar el segundo lugar. Deja la opción sin marcar para jugar en privado.</span></label>':''}
 <label class="agree"><input name="adult" required type="checkbox"><span>${local?'Tenemos 18 años o más y aceptamos':'Tengo 18 años o más y acepto'} el reto. Cualquiera puede pasar o parar en cualquier momento.</span></label>
 <button class="primary full">${join?'Unirme a la sala':local?'Elegir quién empieza':'Crear sala'}</button>
 </form>
 ${mode==='create'?'<p class="fine">Te daremos un código y un enlace para invitar a tu pareja.</p>':''}`,
 gameName(g)+(join?' · '+preview.code:''));
}
function joinBox(value=''){
 preview=null;
 pop('Buscar salas',`<form data-form="preview"><label class="field">Unirme con código<input class="code-input" name="code" value="${esc(value)}" maxlength="256" required autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" placeholder="ABC234"></label><button class="primary full">Ver invitación</button></form>
 ${value?'':`<div class="roomHead"><h3>Salas públicas</h3>${button('refresh','Actualizar','ghost')}</div>
 <select id="roomFilter" aria-label="Filtrar salas por juego"><option value="">Todos los juegos</option>${Object.keys(games).map(k=>'<option value="'+k+'">'+gameName(k)+'</option>').join('')}</select>
 <div id="foundRooms" class="finder" aria-live="polite"></div>`}`);
 if(!value)listRooms();
}
async function listRooms(){
 const target=$('foundRooms'),select=$('roomFilter');
 if(!target||!select)return;
 const filter=select.value, seq=++listRequest;
 const current=()=>seq===listRequest && target.isConnected && select.value===filter;
 target.textContent='Buscando salas…';
 try{
  const {rooms}=await api({action:'list',game:filter,catalog});
  if(!current())return;
  if(!Array.isArray(rooms))throw Error('Lista no disponible');
  const available=rooms.filter(knownRoom);
  const results=available.map(s=>button('preview',icon(s.game,24)+'<span><strong>'+gameName(s.game)+'</strong><small>'+stakes[s.stake][0]+' · '+esc(s.code)+'</small></span><b>Ver</b>','found','data-code="'+esc(s.code)+'"')).join('');
  const message=rooms.length?'Recarga la página para ver los juegos más recientes.':'No hay salas públicas disponibles. Puedes crear una o usar un código privado.';
  target.innerHTML=results||'<p class="fine">'+message+'</p>';
 }catch{if(current())target.textContent='No se pudo consultar la lista. Pulsa Actualizar.'}
}
function gameFinder(){
 pop('Buscar juegos',`<label class="field">Nombre o tipo de juego<input type="search" id="query" placeholder="Ajedrez, memoria, minas…" autocomplete="off"></label><div id="foundGames" class="finder" aria-live="polite"></div>`);
 const normalize=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s]/g,'');
 function filter(){
  const term=normalize($('query').value);
  $('foundGames').innerHTML=Object.entries(games).filter(([,g])=>normalize(g[0]+g[3]).includes(term)).map(([id,g])=>button(id,icon(id,24)+'<span><strong>'+g[0]+'</strong><small>'+g[2]+'</small></span>','found')).join('')||'<p class="fine">Sin resultados. Prueba con «dados» o «letras».</p>';
 }
 $('query').addEventListener('input',filter);filter();$('query').focus();
}
document.addEventListener('change',event=>{if(event.target.id==='roomFilter')listRooms()});
function remember(s,t){
 token=t;storage.put(s.code,t);
 history.replaceState(null,'','/?sala='+s.code);
}
async function api(data){
 let res,out;
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),data.action==='state'?5500:10000);
 try{
  res=await fetch('/api/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store',signal:controller.signal});
  out=await res.json();
 }catch{throw Error('No hay conexión con la sala. Vuelve a intentarlo.')}
 finally{clearTimeout(timeout)}
 if(!res.ok)throw Object.assign(Error(out?.error||'Error al abrir la sala.'),{status:res.status});
 if(!out||typeof out!=='object')throw Error('La respuesta de la sala está incompleta. Vuelve a intentarlo.');
 return out;
}
async function inspect(value){
 preview=null;
 const code=roomCode(value,location.origin);
 const saved=storage.get(code);
 if(saved){
  try{
   const s=await api({action:'state',code,token:saved});
   if(s.phase==='closed')throw Object.assign(Error('La sala se cerró.'),{status:404});
   requireRoom(s,code);
   remember(s,saved);modal.close();receive(s);return;
  }catch(e){if(![403,404].includes(e.status))throw e;storage.del(code)}
 }
 const invitation=await api({action:'preview',code,catalog});
 if(!invitation.available)throw Error('Esta sala ya está ocupada o se cerró. Pide una nueva invitación.');
 requireRoom(invitation,code);
 if(!modal.open)return;
 preview=invitation;
 setup('joinRoom');
}
function startLocal(opts){
 localSettings=opts;
 const s={...freshRound(game),stake,names:opts.names,me:0};
 if(game==='cards')s.deck=localDeck();
 modal.close();receive(s);
}
function localDeck(){
 return shuffle(cards.map((c,i)=>localSettings.packs.includes(c.category)?i:null).filter(i=>i!==null)).slice(0,localSettings.rounds)
}
function stopSync(){
 clearTimeout(pollId);
 readCount++;
 feed?.close();
 feed=null;
}
function connectionStatus(){
 const dot=$('liveStatus');
 if(!dot)return;
 const label=feed?.active?'En vivo':'Sincronización por consultas';
 dot.dataset.live=String(Boolean(feed?.active));
 dot.setAttribute('aria-label',label);
 dot.title=label;
}
function startFeed(){
 if(!online()||document.hidden||feed)return;
 feed=openFeed(room.code,token,s=>{
  if(isNewer(room,s))receive(s);
 },()=>{connectionStatus();queuePoll(0)});
}
function resumeSync(){
 if(!online()||document.hidden)return;
 stopSync();
 startFeed();
 queuePoll(0);
}
function queuePoll(ms){
 clearTimeout(pollId);
 if(!online()||document.hidden)return;
 const delay=pollDelay(room,feed?.active,Date.now()-lastChange);
 pollId=setTimeout(sync,ms??delay);
}
async function sync(){
 if(!online()||document.hidden)return;
 if(busy){queuePoll(180);return}
 const seq=++readCount;
 try{
  const s=await api({action:'state',code:room.code,token,since:room.version});
  if(seq!==readCount)return;
  failedReads=0;
  $('network').hidden=true;
  if(isNewer(room,s))receive(s);
  else queuePoll();
 }catch(e){
  if(seq!==readCount)return;
  if([403,404].includes(e.status)){storage.del(room.code);home(e.message);return}
  $('network').textContent='Reconectando con la sala…';$('network').hidden=false;
  queuePoll(Math.min(8000,700*2**Math.min(failedReads++,4)));
 }
}
function receive(s){
 if(s.code)requireRoom(s);
 lastChange=Date.now();
 failedReads=0;
 $('entryAd').hidden=true;
 const old=room;
 readCount++;
 if(s.phase==='closed'){
  storage.del(s.code);home('Se cerró la sala.');return;
 }
 if(s.duel?.remainingMs!=null)s.duel.revealAt=Date.now()+s.duel.remainingMs;
 room=s;game=s.game;stake=s.stake;
 resetDuel(s,old);
 $('findGames').hidden=true;
 if(!old||old.phase!==s.phase||old.turn!==s.turn||old.round!==s.round)clearBoardChoice();
 $('network').hidden=true;
 nav.dataset.act='quit';nav.innerHTML=icon('exit',18)+(online()?'Salir de la sala':'Salir del juego');
 const rolled=game==='dice'&&s.last&&old&&s.round===old.round&&old.phase==='playing';
 if(rolled)pauseUntil=Date.now()+550;
 if(old?.phase!==s.phase){window.scrollTo({top:0,behavior:'instant'});if(modal.open&&$('inside').querySelector('[data-pause]'))modal.close()}
 render(rolled);
 startFeed();
 queuePoll();
}
function render(rolled=false){
 clearTimeout(wheelTimer);
 stopClock();
 const s=room;
 const label=online()?`<span class="room-code"><i role="img" id="liveStatus"></i>Sala <b>${s.code}</b></span>`:'<span>Un solo celular</span>';
 stage.innerHTML=`<section class="arena ${s.phase} ${s.duel?'duel duel-'+s.game:''}"><div class="arenaTop">${label}<span>${icon(s.game,18)} ${gameName(s.game)} · Partida ${s.round}</span></div>
 <div class="panel" id="panel"></div></section>`;
 if(online())connectionStatus();
 let html='';
 const host=!online()||s.me===0;
 const name0=esc(s.names[0]);
 if(s.phase==='waiting'){
  const shareText='Te invito a jugar Entre Dos. Entra con el código '+s.code+' o abre este enlace '+linkTo(s.code);
  html=`<div class="inviteArt">${icon('people',38)}</div><h1>${s.listed?'Sala pública':'Invita a tu pareja'}</h1><p>${s.listed?'Tu sala aparece en la búsqueda hasta que alguien se una.':'Comparte el enlace o este código con una sola persona.'}</p>
  <div class="bigCode"><b>${s.code}</b>${button('copyCode',icon('copy',21),'ghost','aria-label="Copiar código"')}</div>
  <a class="primary whatsapp" href="https://wa.me/?text=${encodeURIComponent(shareText)}" target="_blank" rel="noopener noreferrer">${icon('wa',23)}Invitar por WhatsApp</a>
  ${button('copy',icon('copy',18)+'Copiar enlace','outline full')}
  <div class="status"><i></i>Esperando a tu pareja…</div>
  <p class="fine">Deja esta pestaña abierta. La sala caduca tras dos horas de inactividad.</p>`;
 }else if(s.phase==='ready'){
  const firstQuestion=s.game==='chess'?'¿Quién juega con blancas?':s.game==='dice'?'¿Quién lanza primero?':s.game==='cards'?'¿Quién saca la primera carta?':'¿Quién empieza?';
  html=`<div class="spark">✦</div><h1>${firstQuestion}</h1>
   <p>${host?'Elige a una persona para comenzar.':name0+' elegirá quién empieza.'}</p>
   <div class="starters">${s.names.map((n,i)=>button('start',`<span class="avatar">${esc(Array.from(n)[0].toUpperCase())}</span><strong>${esc(n)}</strong><small>${online()&&s.me===i?'Tú':'Jugador '+(i+1)}</small>`,'starter player'+i,'data-first="'+i+'"'+(!host?' disabled':''))).join('')}</div>
   ${host?button('random',icon('dice')+'Elegir al azar','outline'):''}`;
 }else{
  const done=s.phase==='finished';
  const who=esc(s.names[s.turn]);
  const myTurn=canAct();
  if(done){
   const dice=s.game==='dice';
   const winner=s.winner;
   const accepted=s.rematch[s.me],offer=s.rematch[1-s.me];
   html=`<div class="victory">${icon('crown',42)}</div>
    <h1>${winner!==null?'¡Ganó '+esc(s.names[winner])+'!':['cards','questions'].includes(s.game)?'¡Partida terminada!':'¡Empate!'}</h1>
    <p>${s.duel?duelResult(s):finishText(s)}</p>
    ${s.duel?duelBoard(s,false):dice?board(rolled)+historyStrip(s):s.game==='cards'?'':puzzle(s,false)}${brief()}
    ${button('rematch',accepted?'Esperando la revancha…':offer?'Aceptar revancha':'Revancha','primary full',accepted?'disabled':'')}
    ${button('quit','Elegir otro reto','ghost full')}`;
  }else if(s.game==='dice'){
   const l=s.last;
   const update=!l?'Cada número nuevo te da otro tiro.':esc(s.names[l.player])+(l.repeat?' repitió el '+l.value+'. Cambia el turno.':' marcó el '+l.value+' y vuelve a lanzar.');
   html=`<h1>${online()&&myTurn?'¡Es tu turno!':'Turno de '+who}</h1>
    <p class="result" aria-live="polite">${update}</p>${board(rolled)}
    ${button('roll',icon('dice',23)+(myTurn?'Lanzar dado':'Esperando a '+who+'…'),'primary full',myTurn?'':'disabled')}${historyStrip(s)}`;
  }else if(s.duel){
   html=`<h1>${online()&&myTurn?'¡Es tu turno!':'Turno de '+who}</h1>${duelBoard(s,myTurn)}`;
  }else if(s.game==='cross'||s.game==='mines'){
   html=`<h1>${online()&&myTurn?'¡Es tu turno!':'Turno de '+who}</h1>${puzzle(s,myTurn)}`;
  }else{
   const card=cards[s.cardId],total=s.deck?.length||12;
   html=`<div class="kicker">Carta ${s.cardIndex+1} de ${total}</div><h1>Turno de ${who}</h1>
    <div class="letter ${card?.category||''}">${card?`<strong>${categories[card.category].label}</strong><h2>${card.title}</h2><p>${card.text}</p>`:`${icon('heart',56)}<h2>¿Se atreven?</h2>`}</div>
    ${card?button('timer',icon('clock',18)+'Iniciar 30 segundos','ghost timer'):''}
    <div class="cardActions">${button('pass','Pasar','outline',myTurn?'':'disabled')}${button(card?'complete':'reveal',!myTurn?'Turno de '+who:card?'Lo hicimos':'Revelar carta','primary',myTurn?'':'disabled')}</div>
    ${online()?'':button('pause','Pausar partida','ghost full')}`;
  }
 }
 $('panel').innerHTML=html+(s.phase==='finished'?'':brief());
 if(s.phase==='playing'&&s.duel?.revealAt&&$('panel').querySelector('.rolling')){
  wheelTimer=setTimeout(()=>{if(room===s)render()},Math.max(0,s.duel.revealAt-Date.now())+16);
 }
}
function brief(){
 if(room.duel?.yesNo&&['playing','finished'].includes(room.phase))return '';
 return `<div class="brief"><div>${art(stake)}</div><div><strong>${stakes[stake][0]}</strong><p>${stakeText(game,stake)}</p></div></div>`;
}
function board(rolling){
 return `<div class="board">${room.names.map((name,i)=>{
  const marks=room.marks[i],last=room.last;
  const active=room.phase==='playing'&&room.turn===i;
  const spun=rolling&&last?.player===i;
  return `<div class="player player${i} ${active?'active':''}">
   <div class="playerLabel"><strong>${esc(name)}</strong>${online()&&room.me===i?'<small>Tú</small>':''}</div>
   <div class="track">${die(room.dice[i],i,spun)}
    <div class="numbers" aria-label="Números de ${esc(name)}">${[1,2,3,4,5,6].map(n=>`<span class="${marks.includes(n)?'hit':''} ${spun&&last.value===n?(last.repeat?'repeat':'pop'):''}" aria-label="${n} ${marks.includes(n)?'marcado':'pendiente'}">${n}</span>`).join('')}</div>
   </div><div class="score">${marks.length} de 6</div>
   </div>`;
 }).join('')}</div>`;
}
async function move(action,first,input={}){
 if(!room)return;
 if(action==='roll'&&Date.now()<pauseUntil)return;
 if(online()){
  const sent=room;
  const s=await api({action,code:sent.code,token,version:sent.version,first,...input});
  // La confirmación por el canal en vivo puede llegar antes que la respuesta HTTP.
  if(isNewer(room,s))receive(s);
 }else{
  if(action==='leave'){home();return}
  const s=structuredClone(room);
  if(action==='rematch'){
   applyMove(s,0,action);
   applyMove(s,1,action);
   if(s.game==='cards')s.deck=localDeck();
  }else applyMove(s,action==='start'?0:s.turn,action,first,input);
  receive(s);
 }
}
function stopClock(){clearInterval(tick);tick=null;time=30}
function timer(){
 const btn=stage.querySelector('.timer');
 if(!btn)return;
 if(tick){clearInterval(tick);tick=null;btn.textContent='Continuar · '+time+' s';return}
 const end=Date.now()+time*1000;
 btn.textContent='Pausar · '+time+' s';
 tick=setInterval(()=>{
  time=Math.max(0,Math.ceil((end-Date.now())/1000));
  btn.textContent='Pausar · '+time+' s';
  if(!time){stopClock();btn.textContent='¡Tiempo! Repetir 30 segundos'}
 },250);
}
async function copy(value,isCode=false){
 try{await navigator.clipboard.writeText(value);notice(isCode?'Código copiado':'Enlace copiado')}
 catch{pop('Copia '+(isCode?'el código':'el enlace'),'<label class="field">Mantén presionado para copiar<input readonly id="copyValue" value="'+esc(value)+'"></label>');$('copyValue').select()}
}
async function perform(job){
 if(busy)return;
 busy=true;stage.setAttribute('aria-busy','true');
 const modalButton=modal.open?modal.querySelector('form button.primary'):null;
 if(modalButton)modalButton.disabled=true;
 try{await job()}
 catch(e){
  if(online()&&[403,404].includes(e.status)){storage.del(room.code);home(e.message)}
  else notice(e.message||'Inténtalo otra vez.');
  if(online())queuePoll(100);
 }finally{busy=false;stage.removeAttribute('aria-busy');if(modalButton)modalButton.disabled=false}
}
document.addEventListener('submit',event=>{
 event.preventDefault();
 const f=event.target,data=new FormData(f),action=f.dataset.form;
 perform(async()=>{
  if(action==='preview'){await inspect(data.get('code'));return}
  if(action==='guess'){await move('guess',undefined,{id:Number(data.get('id')),answer:String(data.get('answer')).trim()});return}
  const name=String(data.get('name')).trim();
  if(!name)throw Error('Escribe un apodo.');
  if(action==='local'){
   const other=String(data.get('other')).trim();
   const packs=data.getAll('pack');
   if(!other)throw Error('Falta el segundo apodo.');
   if(game==='cards'&&!packs.length)throw Error('Seleccionen al menos un grupo de cartas.');
   startLocal({names:[name,other],rounds:Number(data.get('rounds')),packs});return;
  }
  const create=action==='create',code=preview?.code;
  if(!create)requireRoom(preview);
  const id=create?crypto.randomUUID():storage.get(code)||crypto.randomUUID();
  if(!create)storage.put(code,id);
  const s=await api({action:create?'create':'join',name,token:id,adult:data.has('adult'),...(create?{game,stake,listed:data.has('listed')}:{code})});
  requireRoom(s,create?null:code);
  remember(s,id);modal.close();receive(s);
 });
});
function rules(){
 pop('Cómo jugar',`<div class="prose">
 <h3>Un reto para dos</h3><p>Elijan juego y reto. Creen una sala privada para invitar por WhatsApp o por código. Si quieren aparecer en «Buscar salas», marquen esa opción al crearla. Para jugar en un solo celular, escriban ambos apodos.</p>
 <h3>Duelo de dados</h3><p>Quien crea la sala elige quién empieza. Cada número nuevo se marca en tu tablero y te permite seguir lanzando. Si repites uno de tus números, le toca a tu pareja.</p>
 <p>Gana quien marque del 1 al 6 primero. Cada cara tiene la misma probabilidad en cada lanzamiento, incluso si acaba de salir. Las tiradas repetidas aparecen con borde discontinuo.</p>
 <h3>CruciLetras</h3><p>Toca una casilla o una pista horizontal (H) o vertical (V). Escribe la palabra entera, incluidas las letras que ya aparezcan. Cada acierto suma un punto. Los turnos se alternan al responder o pasar. Tras dos fallos en la misma palabra recibirán una letra de ayuda. Al completar el tablero, gana quien sume más puntos.</p>
 <h3>Buscaminas</h3><p>${room?.mines&&!room.mines.target?'Esta partida usa las reglas anteriores. Evita las seis minas y suma puntos al abrir casillas seguras.':'En el tablero de 12 × 12 hay 49 minas. Gana quien encuentre 25. La primera apertura es segura. Si encuentras una mina, sumas un punto y juegas otra vez. Si abres una casilla segura, pasa el turno.'} Los números indican las minas vecinas. Usa «Bandera» para marcar o desmarcar casillas sin sumar puntos ni perder el turno.</p>
 <h3>Cartas en pareja</h3><p>Revelen una carta por turno y elijan si quieren hacerla o pasar. En línea hay 12 cartas. En un solo celular pueden elegir la duración y las categorías. Si solo eligen una, hay hasta 12 cartas. El reto final se comparte.</p>
 ${duelRules()}
 <p>Quien pierde puede hacer el reto o pasar. Para la revancha en línea, ambos deben aceptar. Pueden parar cuando quieran.</p></div>${button('dismiss','Entendido','primary full')}`);
}
function privacy(){
 pop('Privacidad',`<div class="prose"><p>En un solo celular, la partida se borra al recargar. En línea se guardan el código, los apodos, el reto, los resultados y las claves de acceso en forma de resumen digital. Usa un apodo que no te identifique.</p>
 <p>La sala caduca después de dos horas sin jugadas. Las salas caducadas se eliminan al crear una nueva. La clave personal se conserva en esta pestaña para recuperar el juego si actualizas la página.</p>
 <p>La sala es privada por defecto. Quien tenga el enlace o el código podrá ver el reto y ocupar la segunda plaza mientras esté libre. En las salas públicas cualquiera puede ver el código, el juego y el reto hasta que entre el segundo jugador. Los apodos no aparecen en el buscador.</p>
 <p>Al pulsar «Invitar por WhatsApp» se abre WhatsApp con el código y el enlace. Tú eliges a quién enviar el mensaje. La web no graba audio ni imágenes y no pide tus contactos.</p>
 <p>El alojamiento puede procesar datos técnicos para prestar el servicio. Esta web utiliza Google AdSense en la pantalla de inicio. Google y sus socios pueden utilizar cookies y otros identificadores para mostrar y medir publicidad, según tus preferencias y la normativa aplicable. Consulta <a href="https://policies.google.com/technologies/partner-sites?hl=es" target="_blank" rel="noopener noreferrer">cómo utiliza Google los datos</a>.</p></div>${button('dismiss','Cerrar','primary full')}`);
}
function confirmExit(){
 pop(online()?'¿Cerrar la sala?':'¿Terminar la partida?',`<p class="exittext">${online()?'La sala se cerrará para los dos. Para jugar de nuevo podrán crear otra con un reto distinto.':'Se perderá el progreso de esta partida.'}</p>${button('leave',online()?'Cerrar sala':'Terminar partida','primary full')}${button('dismiss','Volver al juego','ghost full')}`);
}
document.addEventListener('click',event=>{
 const b=event.target.closest('button[data-act]');
 if(!b||b.disabled)return;
 const a=b.dataset.act;
 if(a==='dismiss'){if(!busy)modal.close();return}
 if(busy)return;
 if(!room&&Object.hasOwn(games,a)){
  if(!pickedStake){
   if(a==='wheel')stake='brindis';
   else if(game==='wheel')stake='beso';
  }
  game=a;
  const searching=modal.open;
  if(searching)modal.close();
  selectGame();
  if(searching)$('gameInfo').scrollIntoView({block:'center'});
  return;
 }
 switch(a){
  case 'home': if(room)confirmExit();else home();return;
  case 'rules':rules();return;
  case 'privacy':privacy();return;
  case 'pick':pickedStake=true;stake=b.dataset.id;chooseStake();return;
  case 'duel':duelInput(b,room,render,input=>perform(()=>move('play',undefined,input)));return;
  case 'games':gameFinder();return;
  case 'refresh':listRooms();return;
  case 'preview':perform(()=>inspect(b.dataset.code));return;
  case 'toggleFlag':toggleFlag();render();return;
  case 'openCell':case 'flag':perform(()=>move(a,undefined,{index:Number(b.dataset.cell)}));return;
  case 'word':selectWord(b.dataset.words);render();return;
  case 'skipWord':perform(()=>move(a,undefined,{id:Number(b.dataset.word)}));return;
  case 'join':joinBox();return;
  case 'local':case 'create':setup(a);return;
  case 'copyCode':copy(room.code,true);return;
  case 'copy':copy(linkTo(room.code));return;
  case 'share':{
   const url=location.origin+'/';
   if(navigator.share)navigator.share({title:'Entre Dos',text:'¿Jugamos una partida?',url}).catch(e=>{if(e.name!=='AbortError')copy(url)});
   else copy(url);
   return;
  }
  case 'timer':timer();return;
  case 'pause':
   if(tick)timer();
   pop('Partida en pausa','<p data-pause>Retomen la carta cuando quieran.</p>'+button('dismiss','Continuar','primary full')+button('quit','Terminar partida','ghost full'));return;
  case 'quit':confirmExit();return;
  case 'start':case 'random':perform(()=>move('start',a==='random'?'random':Number(b.dataset.first)));return;
  case 'roll':case 'reveal':case 'pass':case 'complete':case 'rematch':case 'leave':perform(()=>move(a));return;
 }
});
modal.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
modal.addEventListener('close',()=>{if(!room&&!modal.open)history.replaceState(null,'','/')});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){stopSync();if(tick)timer()}
 else resumeSync();
});
window.addEventListener('pagehide',stopSync);
window.addEventListener('online',resumeSync);
window.addEventListener('pageshow',e=>{if(e.persisted)resumeSync()});
const codeParam=new URL(location.href).searchParams.get('sala');
home();
if(!codeParam)showEntryAd();
if(codeParam){
 history.replaceState(null,'','/?sala='+encodeURIComponent(codeParam));
 joinBox(codeParam);
 perform(()=>inspect(codeParam));
}
