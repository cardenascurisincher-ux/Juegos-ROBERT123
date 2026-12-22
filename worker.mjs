const types = {js:'text/javascript',svg:'image/svg+xml',css:'text/css',html:'text/html'};
export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(url.pathname==='/api/room'){
      if(request.headers.has('Origin') && request.headers.get('Origin')!==url.origin){
        return Response.json({error:'Abre el enlace original para jugar.'},{status:403});
      }
      try{return await roomApi(request,env)}
      catch{return Response.json({error:'No se pudo conectar con la sala. Vuelve a intentarlo.'},{status:503,headers:{'Cache-Control':'no-store'}})}
    }
    const key=url.pathname==='/'?'/index.html':(url.pathname==='/privacidad'||url.pathname==='/privacidad/')?'/privacidad.html':url.pathname;
    if(!Object.hasOwn(files,key))return new Response('Página no encontrada',{status:404});
    if(key==='/type.woff2')return new Response(Uint8Array.from(atob(files[key]),c=>c.charCodeAt(0)),{
      headers:{'Content-Type':'font/woff2','Cache-Control':'public, max-age=604800'}
    });
    const headers={
      'Content-Type':(types[key.split('.').pop()]||'text/plain')+'; charset=utf-8',
      'Cache-Control':'no-cache',
      'Referrer-Policy':'no-referrer',
      'X-Content-Type-Options':'nosniff',
      'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
      'Content-Security-Policy':"default-src 'self'; script-src 'self' https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.googleadservices.com; frame-src https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com; connect-src 'self' https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.googleadservices.com; img-src 'self' data: https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.googleadservices.com https://*.gstatic.com; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'"
    };
    return new Response(request.method==='HEAD'?null:files[key],{headers});
  }
};
