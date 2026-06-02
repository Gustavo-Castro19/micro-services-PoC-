import express from 'express';
import { init, findAll, createOrder } from './db';

const app = express();
const port = Number(process.env.PORT || 3003);
const usersServiceUrl = process.env.USERS_SERVICE_URL || 'http://localhost:3001';
const catalogServiceUrl = process.env.CATALOG_SERVICE_URL || 'http://localhost:3002';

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

    const userResponse = await fetch(`${usersServiceUrl}/users/${userId}`, {
      headers: { Accept: 'application/json' },
    });
    if (userResponse.status === 404) {
      res.status(400).json({ error: 'Usuário inválido para este pedido.' });
      return;
    }

    const productResponse = await fetch(`${catalogServiceUrl}/products/${productId}`, {
      headers: { Accept: 'application/json' },
    });
    if (productResponse.status === 404) {
      res.status(400).json({ error: 'Produto inválido para este pedido.' });
      return;
    }

    const user = await userResponse.json() as Record<string, unknown>;
    const product = await productResponse.json() as { price: number };
    const totalPrice = Number(product.price) * quantity;

    const order = createOrder(
      userId,
      productId,
      quantity,
      totalPrice,
      user,
      product as unknown as Record<string, unknown>,
    );

    res.status(201).json(order);
  } catch (error) {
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

init().then(() => {
  app.listen(port, () => {
    console.log(`orders-service online em http://localhost:${port}`);
  });
});
