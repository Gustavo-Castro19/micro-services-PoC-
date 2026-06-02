import express from 'express';
import { init, findAll, createOrder } from './db';
import { createHttpClient } from '../../common/http-client';
import { createServiceBreaker } from '../../common/circuit-breaker';
import { connect as connectEventBus, publishEvent } from '../../common/event-bus';

const app = express();
const port = Number(process.env.PORT || 3003);
const usersServiceUrl = process.env.USERS_SERVICE_URL || 'http://localhost:3001';
const catalogServiceUrl = process.env.CATALOG_SERVICE_URL || 'http://localhost:3002';
const rabbitUrl = process.env.RABBIT_URL || 'amqp://localhost';

const usersBreaker = createServiceBreaker('users-service', createHttpClient(usersServiceUrl));
const catalogBreaker = createServiceBreaker('catalog-service', createHttpClient(catalogServiceUrl));

app.use(express.json());

async function createOrderHandler(req: express.Request, res: express.Response) {
  try {
    const userId = Number(req.body?.userId);
    const productId = Number(req.body?.productId);
    const quantity = Number(req.body?.quantity || 1);

    if (!Number.isInteger(userId) || userId <= 0) {
      res.status(400).json({ error: 'userId precisa ser um número inteiro positivo.' });
      return;
    }

    if (!Number.isInteger(productId) || productId <= 0) {
      res.status(400).json({ error: 'productId precisa ser um número inteiro positivo.' });
      return;
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      res.status(400).json({ error: 'quantity precisa ser um número inteiro positivo.' });
      return;
    }

    const [userResponse, productResponse] = await Promise.all([
      usersBreaker.request({ method: 'GET', url: `/users/${userId}` }),
      catalogBreaker.request({ method: 'GET', url: `/products/${productId}` }),
    ]);

    if (!userResponse.data) {
      res.status(400).json({ error: 'Usuário inválido para este pedido.' });
      return;
    }

    if (!productResponse.data) {
      res.status(400).json({ error: 'Produto inválido para este pedido.' });
      return;
    }

    const user = userResponse.data as Record<string, unknown>;
    const product = productResponse.data as { price: number };
    const totalPrice = Number(product.price) * quantity;

    const order = createOrder(
      userId,
      productId,
      quantity,
      totalPrice,
      user,
      product as unknown as Record<string, unknown>,
    );

    publishEvent('order.created', {
      orderId: order.id,
      userId: order.userId,
      productId: order.productId,
      quantity: order.quantity,
      totalPrice: order.totalPrice,
      createdAt: order.createdAt,
    }).catch((err) => console.error('[EventBus] Falha ao publicar evento:', err?.message));

    res.status(201).json(order);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erro desconhecido';
    res.status(502).json({ error: message });
  }
}

app.get('/health', (_req, res) => {
  res.json({ service: 'orders-service', status: 'ok' });
});

app.get('/orders', (_req, res) => {
  res.json(findAll());
});

app.post('/orders', async (req, res) => {
  await createOrderHandler(req, res);
});

app.use((_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada no orders-service.' });
});

init().then(async () => {
  try {
    await connectEventBus(rabbitUrl);
    console.log('[EventBus] Conectado ao RabbitMQ');
  } catch (err) {
    console.error('[EventBus] Falha ao conectar no RabbitMQ:', (err as Error)?.message);
  }
  app.listen(port, () => {
    console.log(`orders-service online em http://localhost:${port}`);
  });
});
