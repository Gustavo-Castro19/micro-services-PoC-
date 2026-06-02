import express, { type Request, type Response, type NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import axios from 'axios';
import { createHttpClient } from '../../common/http-client';
import { createServiceBreaker } from '../../common/circuit-breaker';

const app = express();
const port = Number(process.env.PORT || 3000);
const usersServiceUrl = process.env.USERS_SERVICE_URL || 'http://localhost:3001';
const catalogServiceUrl = process.env.CATALOG_SERVICE_URL || 'http://localhost:3002';
const ordersServiceUrl = process.env.ORDERS_SERVICE_URL || 'http://localhost:3003';

const usersBreaker = createServiceBreaker('users-service', createHttpClient(usersServiceUrl));
const catalogBreaker = createServiceBreaker('catalog-service', createHttpClient(catalogServiceUrl));
const ordersBreaker = createServiceBreaker('orders-service', createHttpClient(ordersServiceUrl));

const limiter = rateLimit({
  windowMs: 60_000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas requisições. Tente novamente em breve.' },
});

app.use(express.json());
app.use('/api/', limiter);

async function proxyRequest(
  res: Response,
  breaker: ReturnType<typeof createServiceBreaker>,
  method: string,
  path: string,
  body?: unknown,
) {
  try {
    const config: Record<string, unknown> = { method, url: path };
    if (body !== undefined) {
      config.data = body;
    }

    const response = await breaker.request(config);
    res.status(response.status).json(response.data);
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status || 502;
      const data = error.response?.data || { error: `Falha ao comunicar com o serviço: ${error.message}` };
      res.status(status).json(data);
      return;
    }
    const message = error instanceof Error ? error.message : 'Erro desconhecido';
    res.status(502).json({ error: `Falha ao comunicar com o serviço: ${message}` });
  }
}

app.get('/health', (_req: Request, res: Response) => {
  res.json({ service: 'api-gateway', status: 'ok' });
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    gateway: 'ok',
    usersService: usersServiceUrl,
    catalogService: catalogServiceUrl,
    ordersService: ordersServiceUrl,
  });
});

app.get('/api/users', async (_req: Request, res: Response) => {
  await proxyRequest(res, usersBreaker, 'GET', '/users');
});

app.get('/api/users/:id', async (req: Request, res: Response) => {
  await proxyRequest(res, usersBreaker, 'GET', `/users/${req.params.id}`);
});

app.post('/api/users', async (req: Request, res: Response) => {
  await proxyRequest(res, usersBreaker, 'POST', '/users', req.body);
});

app.get('/api/products', async (_req: Request, res: Response) => {
  await proxyRequest(res, catalogBreaker, 'GET', '/products');
});

app.get('/api/products/:id', async (req: Request, res: Response) => {
  await proxyRequest(res, catalogBreaker, 'GET', `/products/${req.params.id}`);
});

app.post('/api/products', async (req: Request, res: Response) => {
  await proxyRequest(res, catalogBreaker, 'POST', '/products', req.body);
});

app.get('/api/orders', async (_req: Request, res: Response) => {
  await proxyRequest(res, ordersBreaker, 'GET', '/orders');
});

app.post('/api/orders', async (req: Request, res: Response) => {
  await proxyRequest(res, ordersBreaker, 'POST', '/orders', req.body);
});

app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (error && (error.name === 'SyntaxError' || error instanceof SyntaxError)) {
    res.status(400).json({ error: 'Corpo JSON inválido.' });
    return;
  }

  console.error(error);
  res.status(500).json({ error: 'Erro interno no API Gateway.' });
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Rota não encontrada no API Gateway.' });
});

app.listen(port, () => {
  console.log(`api-gateway online em http://localhost:${port}`);
});
