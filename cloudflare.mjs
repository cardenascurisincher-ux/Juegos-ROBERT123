import {DurableObject} from 'cloudflare:workers';
export {default} from './dist/server/index.js';

// El Worker autoriza la sesión antes de llamar al objeto de la sala.
// Solo transporta vistas. Las jugadas y la persistencia siguen en la API y D1.
export class RoomFeed extends DurableObject {
  fetch(request) {
    const seat = request.headers.get('X-Player');
    if (!['0','1'].includes(seat) || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response(null,{status:403});
    }
    const [client,server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server,[seat]);
    return new Response(null,{
      status:101, webSocket:client, headers:{'Sec-WebSocket-Protocol':'entredos.v1'}
    });
  }

  publish(views) {
    for (const view of views) {
      if (!view) continue;
      const sockets = this.ctx.getWebSockets(String(view.me));
      if (!sockets.length) continue;
      const message = JSON.stringify(view);
      for (const socket of sockets) {
        try {
          socket.send(message);
          if (view.phase === 'closed') socket.close(1000,'Sala cerrada');
        } catch {
          // Un teléfono que se desconectó no debe interrumpir al otro.
        }
      }
    }
  }

  webSocketMessage(socket) {
    socket.close(1008,'Las jugadas se envían por la API de salas.');
  }

  webSocketClose(socket) {
    if (socket.readyState < 2) socket.close(1000);
  }

  webSocketError(socket) {
    if (socket.readyState < 2) socket.close(1011);
  }
}
