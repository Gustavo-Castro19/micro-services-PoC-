import express, { type Request, type Response, type NextFunction } from 'express';

const app = express();
const port = Number(process.env.PORT || 3000);
const usersServiceUrl = process.env.USERS_SERVICE_URL || 'http://localhost:3001';
const catalogServiceUrl = process.env.CATALOG_SERVICE_URL || 'http://localhost:3002';
const ordersServiceUrl = process.env.ORDERS_SERVICE_URL || 'http://localhost:3003';

app.use(express.json());

async function proxyJson(res: Response, targetUrl: string, method: string, body?: unknown) {
  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (body !== undefined) {
      headers['Content-Type'] = 'application/json; charset=utf-8';
    }

    const fetchOptions: RequestInit = {
      method,
      headers,
    };

    if (body !== undefined) {
      fetchOptions.body = JSON.stringify(body);
    }

    const proxiedResponse = await fetch(targetUrl, fetchOptions);
    const responseBody = await proxiedResponse.json();
    res.status(proxiedResponse.status || 502).json(responseBody);
  } catch (error) {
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
  await proxyJson(res, `${usersServiceUrl}/users`, 'GET');
});

app.get('/api/users/:id', async (req: Request, res: Response) => {
  await proxyJson(res, `${usersServiceUrl}/users/${req.params.id}`, 'GET');
});

app.post('/api/users', async (req: Request, res: Response) => {
  await proxyJson(res, `${usersServiceUrl}/users`, 'POST', req.body);
});

app.get('/api/products', async (_req: Request, res: Response) => {
  await proxyJson(res, `${catalogServiceUrl}/products`, 'GET');
});

app.get('/api/products/:id', async (req: Request, res: Response) => {
  await proxyJson(res, `${catalogServiceUrl}/products/${req.params.id}`, 'GET');
});

app.post('/api/products', async (req: Request, res: Response) => {
  await proxyJson(res, `${catalogServiceUrl}/products`, 'POST', req.body);
});

app.get('/api/orders', async (_req: Request, res: Response) => {
  await proxyJson(res, `${ordersServiceUrl}/orders`, 'GET');
});

app.post('/api/orders', async (req: Request, res: Response) => {
  await proxyJson(res, `${ordersServiceUrl}/orders`, 'POST', req.body);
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
