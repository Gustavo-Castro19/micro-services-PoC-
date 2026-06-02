import express from 'express';
import { init, findAll, findById, create } from './db';

const app = express();
const port = Number(process.env.PORT || 3002);

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ service: 'catalog-service', status: 'ok' });
});

app.get('/products', (_req, res) => {
  res.json(findAll());
});

app.get('/products/:id', (req, res) => {
  const productId = Number(req.params.id);
  const product = findById(productId);

  if (!product) {
    res.status(404).json({ error: 'Produto não encontrado.' });
    return;
  }

  res.json(product);
});

app.post('/products', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const price = Number(req.body?.price);

  if (!name) {
    res.status(400).json({ error: 'name é obrigatório.' });
    return;
  }

  if (!Number.isFinite(price) || price <= 0) {
    res.status(400).json({ error: 'price precisa ser um número positivo.' });
    return;
  }

  const product = create(name, price);
  res.status(201).json(product);
});

app.use((_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada no catalog-service.' });
});

init().then(() => {
  app.listen(port, () => {
    console.log(`catalog-service online em http://localhost:${port}`);
  });
});
