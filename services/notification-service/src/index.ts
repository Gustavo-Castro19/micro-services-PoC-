import express from 'express';
import { connect, consumeEvent } from '../../common/event-bus';

interface Notification {
  id: number;
  type: string;
  message: string;
  data: Record<string, unknown>;
  createdAt: string;
}

const app = express();
const port = Number(process.env.PORT || 3004);
const rabbitUrl = process.env.RABBIT_URL || 'amqp://localhost';

const notifications: Notification[] = [];
let nextId = 1;

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ service: 'notification-service', status: 'ok' });
});

app.get('/notifications', (_req, res) => {
  res.json(notifications.slice(-50));
});

app.use((_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada no notification-service.' });
});

async function start() {
  try {
    await connect(rabbitUrl);
    console.log('[Notification] Conectado ao RabbitMQ');

    await consumeEvent('order.created', async (payload) => {
      const orderId = payload.orderId;
      const totalPrice = payload.totalPrice;
      const notification: Notification = {
        id: nextId++,
        type: 'order.created',
        message: `Pedido #${orderId} criado com sucesso! Valor: R$ ${Number(totalPrice).toFixed(2)}`,
        data: payload,
        createdAt: new Date().toISOString(),
      };
      notifications.push(notification);
      console.log(`[Notification] Nova notificação: ${notification.message}`);
    });

    console.log('[Notification] Consumindo eventos order.created');
  } catch (err) {
    console.error('[Notification] Erro ao conectar no RabbitMQ:', (err as Error)?.message);
  }

  app.listen(port, () => {
    console.log(`notification-service online em http://localhost:${port}`);
  });
}

start();
