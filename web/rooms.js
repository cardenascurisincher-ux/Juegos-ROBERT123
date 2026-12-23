import {games,stakes} from './ui.js';

export const catalog = Object.keys(games);
const codePattern = /^[A-HJ-NP-Z2-9]{6}$/;

export function roomCode(value, origin) {
  let text=String(value??'').trim();
  if (/^https?:\/\//i.test(text)) {
    try {
      const url=new URL(text);
      text=url.origin===origin ? url.searchParams.get('sala')||'' : '';
    } catch { text=''; }
  }
  const code=text.toUpperCase().replace(/[\s\u200B-\u200D\uFEFF–—-]/g,'');
  if (!codePattern.test(code)) throw Error('Revisa el código de seis caracteres o pega el enlace de la sala.');
  return code;
}

export function knownRoom(s) {
  return typeof s?.code==='string' && codePattern.test(s.code) &&
    catalog.includes(s.game) && typeof s.stake==='string' && Object.hasOwn(stakes,s.stake);
}

export function requireRoom(s,expectedCode) {
  if (!knownRoom(s) || (expectedCode && s.code!==expectedCode)) {
    throw Error('Recarga la página para actualizar los juegos y vuelve a ingresar el código.');
  }
}

export function isNewer(current,s) {
  return current?.code && s?.code===current.code && s.me===current.me &&
    s.game===current.game && s.stake===current.stake && Number.isSafeInteger(s.version) && s.version>current.version;
}

// Con el canal abierto la consulta solo cubre avisos perdidos. En redes que
// bloquean WebSocket, se espera menos entre jugadas y se espacian las lecturas en reposo.
export function pollDelay(room,live,idleMs) {
  if (live) return 10000;
  if (room.phase==='playing' && room.turn===room.me) return 3000;
  if (idleMs>60000) return room.phase==='playing' ? 1200 : 1800;
  if (idleMs>12000) return 950;
  return room.phase==='playing' ? 450 : 650;
}

export function openFeed(code,token,update,resync) {
  if (location.protocol!=='https:' || typeof WebSocket!=='function') return null;
  let socket=null, retry, timeout, attempt=0, stopped=false;

  function disconnect() {
    clearTimeout(timeout);
    const old=socket;
    socket=null;
    if (old && old.readyState<2) old.close();
  }
  function reconnect() {
    disconnect();
    if (stopped) return;
    resync();
    const delay=Math.min(30000,1000*2**Math.min(attempt++,5));
    retry=setTimeout(connect,delay+Math.floor(Math.random()*500));
  }
  function connect() {
    if (stopped) return;
    let current;
    try {
      current=new WebSocket('wss://'+location.host+'/api/live',['entredos.v1','room.'+code+'.'+token]);
    } catch { reconnect(); return; }
    socket=current;
    timeout=setTimeout(()=>{if (socket===current) reconnect();},7000);
    current.onopen=()=>{
      if (socket!==current) return;
      clearTimeout(timeout);
      attempt=0;
      // Cubre cualquier cambio entre la respuesta HTTP y la suscripción.
      resync();
    };
    current.onmessage=event=>{
      if (socket!==current) return;
      try { update(JSON.parse(event.data)); } catch { resync(); }
    };
    current.onclose=current.onerror=()=>{if (socket===current) reconnect();};
  }
  connect();
  return {
    get active(){ return socket?.readyState===1; },
    close(){ stopped=true; clearTimeout(retry); disconnect(); }
  };
}
