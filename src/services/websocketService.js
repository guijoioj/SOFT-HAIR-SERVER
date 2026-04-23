const WebSocket = require('ws');

class WebSocketService {
  constructor() {
    this.wss = null;
    this.clients = new Map();
  }

  init(server) {
    this.wss = new WebSocket.Server({
      server,
      path: process.env.WS_PATH || '/ws'
    });

    this.wss.on('connection', (ws, req) => {
      console.log('Nova conexão WebSocket');

      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message);
          this.handleMessage(ws, data);
        } catch (error) {
          console.error('Erro ao processar mensagem:', error);
        }
      });

      ws.on('close', () => {
        console.log('Conexão WebSocket fechada');
        this.removeClient(ws);
      });

      ws.on('error', (error) => {
        console.error('Erro WebSocket:', error);
      });
    });

    console.log('✅ WebSocket inicializado');
  }

  handleMessage(ws, data) {
    switch (data.type) {
      case 'auth':
        this.authenticateClient(ws, data);
        break;
      case 'subscribe':
        this.subscribeClient(ws, data);
        break;
      case 'unsubscribe':
        this.unsubscribeClient(ws, data);
        break;
      default:
        console.log('Tipo de mensagem desconhecido:', data.type);
    }
  }

  authenticateClient(ws, data) {
    const { salaoId, deviceId } = data;
    this.clients.set(ws, { salaoId, deviceId, subscriptions: [] });
    ws.send(JSON.stringify({ type: 'auth', success: true }));
  }

  subscribeClient(ws, data) {
    const client = this.clients.get(ws);
    if (client) {
      client.subscriptions.push(data.channel);
      ws.send(JSON.stringify({ type: 'subscribe', channel: data.channel, success: true }));
    }
  }

  unsubscribeClient(ws, data) {
    const client = this.clients.get(ws);
    if (client) {
      client.subscriptions = client.subscriptions.filter(s => s !== data.channel);
    }
  }

  removeClient(ws) {
    this.clients.delete(ws);
  }

  broadcast(salaoId, channel, data) {
    this.clients.forEach((client, ws) => {
      if (client.salaoId === salaoId && client.subscriptions.includes(channel)) {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'broadcast', channel, data }));
        }
      }
    });
  }

  notifySalao(salaoId, event, data) {
    this.broadcast(salaoId, 'notifications', { event, data });
  }
}

module.exports = new WebSocketService();
