const types = {js:'text/javascript',svg:'image/svg+xml',css:'text/css',html:'text/html'};
// Un canal por sala, aislado incluso si se vuelve a asignar el mismo código.
function feedFor(env, room) {
  return env.ROOM_FEED.get(env.ROOM_FEED.idFromName(room.host_hash));
}

async function connectFeed(request, env, url) {
  if (request.method!=='GET' || request.headers.get('Upgrade')?.toLowerCase()!=='websocket') return new Response(null,{status:426});
  if (request.headers.get('Origin')!==url.origin || url.protocol!=='https:') return new Response(null,{status:403});
  if (!env.ROOM_FEED) return new Response(null,{status:503});
  // La credencial solo viaja en la negociación cifrada, nunca en la URL,
  // en la respuesta de selección de protocolo ni al objeto que distribuye vistas.
  const protocols=(request.headers.get('Sec-WebSocket-Protocol')||'').split(',').map(p=>p.trim());
  const [prefix,rawCode,key,...extra]=protocols[1]?.split('.')||[];
  if (protocols.length!==2 || protocols[0]!=='entredos.v1' || prefix!=='room' || extra.length) return new Response(null,{status:403});
  try {
    const code=parseRoomCode(rawCode);
    validateRoomToken(key);
    const [room,hash]=await Promise.all([loadRoom(env.DB,code),roomTokenHash(code,key)]);
    const me=roomPlayer(room,hash);
    if (me<0 || room.state.phase==='closed') return new Response(null,{status:403});
    return await feedFor(env,room).fetch('https://room.internal/live',{
      headers:{Upgrade:'websocket','X-Player':String(me),'Sec-WebSocket-Protocol':'entredos.v1'}
    });
  } catch (error) {
    return new Response(null,{status:error instanceof RoomError?403:503});
  }
}

async function notifyFeed(env,room) {
  // Batalla naval, Memoria y los demás juegos usan el mismo filtrado que la API.
  const views=[roomView(room,0), room.guest_hash ? roomView(room,1) : null];
  await feedFor(env,room).publish(views);
}

export default {
  async fetch(request,env,ctx) {
    const url=new URL(request.url);
    if(url.pathname==='/api/live')return connectFeed(request,env,url);
    if(url.pathname==='/api/room'){
      if(request.headers.has('Origin') && request.headers.get('Origin')!==url.origin){
        return Response.json({error:'Abre el enlace original para jugar.'},{status:403});
      }
      // Un problema en el canal en vivo nunca convierte una jugada guardada en un error.
      const notify = env.ROOM_FEED && ctx ? room => {
        ctx.waitUntil(notifyFeed(env,room).catch(()=>console.warn('Aviso de sala pendiente de sincronización.')));
      } : null;
      try{return await roomApi(request,env,notify)}
      catch{return Response.json({error:'No se pudo conectar con la sala. Vuelve a intentarlo.'},{status:503,headers:{'Cache-Control':'no-store'}})}
    }
    const key=url.pathname==='/'?'/index.html':(url.pathname==='/privacidad'||url.pathname==='/privacidad/')?'/privacidad.html':url.pathname;
    if(!Object.hasOwn(files,key))return new Response('Página no encontrada',{status:404});
    if(key==='/type.woff2')return new Response(Uint8Array.from(atob(files[key]),c=>c.charCodeAt(0)),{
      headers:{'Content-Type':'font/woff2','Cache-Control':'public, max-age=604800'}
    });
    const headers={
      'Content-Type':(types[key.split('.').pop()]||'text/plain')+'; charset=utf-8',
      'Cache-Control':url.searchParams.get('v')===assetRevision && /\.(js|css)$/.test(key)
        ? 'public, max-age=31536000, immutable' : 'no-store',
      'Referrer-Policy':'no-referrer',
      'X-Content-Type-Options':'nosniff',
      'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
      'Content-Security-Policy':`default-src 'self'; script-src 'self' https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.googleadservices.com; frame-src https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com; connect-src 'self' wss://${url.host} https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.googleadservices.com; img-src 'self' data: https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.googleadservices.com https://*.gstatic.com; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'`
    };
    return new Response(request.method==='HEAD'?null:files[key],{headers});
  }
};
