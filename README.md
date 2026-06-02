# Micro Services Demo

Projeto didático de arquitetura de microsserviços.

- `api-gateway` recebe as requisições do cliente.
- `users-service` cuida dos usuários.
- `catalog-service` cuida dos produtos.
- `orders-service` cria pedidos e consulta os outros serviços para validar dados.

Cada serviço tem seu **próprio banco SQLite** isolado (`data/*.db`), respeitando o princípio *database-per-service*.

## Arquitetura

```mermaid
flowchart LR
  Cliente --> Gateway[API Gateway :3005]
  Gateway --> Users[users-service :3101]
  Gateway --> Catalog[catalog-service :3102]
  Gateway --> Orders[orders-service :3103]
  Orders --> Users
  Orders --> Catalog
```

## Tecnologias

- **TypeScript** — tipagem estática em todos os serviços
- **Express** — camada HTTP
- **sql.js** — SQLite via WebAssembly (sem compilação nativa)
- **Docker + Compose** — isolamento por container
- **Fetch API nativa** — comunicação síncrona entre serviços

## Pré-requisitos

- Docker + Docker Compose

## Como executar

```bash
npm start
```

Isso sobe todos os serviços em containers:

| Serviço | Porta interna | Porta host |
|---|---|---|
| API Gateway | 3000 | 3005 |
| Users Service | 3001 | 3101 |
| Catalog Service | 3002 | 3102 |
| Orders Service | 3003 | 3103 |

### Desenvolvimento local (sem Docker)

```bash
npm run dev
```

Usa `tsx watch` para hot-reload em todos os serviços simultaneamente.

### Migrar dados do JSON legado para SQLite

```bash
npm run migrate
```

## Endpoints

### Gateway (`http://localhost:3005`)
- `GET /api/health`
- `GET /api/users`
- `POST /api/users`
- `GET /api/products`
- `POST /api/products`
- `GET /api/orders`
- `POST /api/orders`

### Serviços diretos
- `users-service` (`http://localhost:3101`): `GET /health`, `GET /users`, `POST /users`
- `catalog-service` (`http://localhost:3102`): `GET /health`, `GET /products`, `POST /products`
- `orders-service` (`http://localhost:3103`): `GET /health`, `GET /orders`, `POST /orders`

## Exemplos

```bash
# Consultar produtos
curl http://localhost:3005/api/products

# Criar usuário
curl -X POST http://localhost:3005/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Maria","email":"maria@demo.local"}'

# Criar pedido
curl -X POST http://localhost:3005/api/orders \
  -H "Content-Type: application/json" \
  -d '{"userId":1,"productId":101,"quantity":2}'
```

## Próximos passos sugeridos

- Mensageria assíncrona com RabbitMQ/Kafka para eventos de domínio
- Service Discovery (Consul ou Docker DNS)
- Circuit breaker (opossum) e retry com Axios
- Logs estruturados (pino)
- Testes entre serviços
