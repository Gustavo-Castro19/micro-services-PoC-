import express from 'express';
import { init, findAll, findById, findByEmail, create } from './db';

const app = express();
const port = Number(process.env.PORT || 3001);

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ service: 'users-service', status: 'ok' });
});

app.get('/users', (_req, res) => {
  res.json(findAll());
});

app.get('/users/:id', (req, res) => {
  const userId = Number(req.params.id);
  const user = findById(userId);

  if (!user) {
    res.status(404).json({ error: 'Usuário não encontrado.' });
    return;
  }

  res.json(user);
});

app.post('/users', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();

  if (!name) {
    res.status(400).json({ error: 'name é obrigatório.' });
    return;
  }

  if (!email || !email.includes('@')) {
    res.status(400).json({ error: 'email precisa ser um endereço válido.' });
    return;
  }

  const existing = findByEmail(email);
  if (existing) {
    res.status(409).json({ error: 'Já existe um usuário com este email.' });
    return;
  }

  const user = create(name, email);
  res.status(201).json(user);
});

app.use((_req, res) => {
  res.status(404).json({ error: 'Rota não encontrada no users-service.' });
});

init().then(() => {
  app.listen(port, () => {
    console.log(`users-service online em http://localhost:${port}`);
  });
});
