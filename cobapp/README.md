# DebtFlow CRM

CRM de Cobranças Inteligente — plataforma SaaS multi-tenant com IA para negociação de dívidas.

## Stack

- **Backend:** Node.js 20 + TypeScript + NestJS
- **Frontend:** Next.js 14 + Tailwind + Zustand
- **Banco:** PostgreSQL + Prisma
- **Cache:** Redis
- **Message Broker:** RabbitMQ
- **Storage:** MinIO (dev) / S3 (prod)
- **IA:** OpenAI GPT-4o (opcional)

## Pré-requisitos

- Node.js 20+
- pnpm 9+
- Docker (para PostgreSQL, Redis, RabbitMQ, MinIO)

## Setup

```bash
# Instalar dependências
pnpm install

# Subir infraestrutura
docker-compose up -d

# Configurar variáveis
cp .env.example .env
# Editar .env com DATABASE_URL, JWT_SECRET, etc.

# Gerar Prisma client e rodar migrations
pnpm db:generate
pnpm db:push

# Iniciar todos os serviços
pnpm dev
```

## Portas

| Serviço         | Porta |
|-----------------|-------|
| API Gateway     | 3000  |
| Auth Service    | 3001  |
| Company Service | 3002  |
| Import Service  | 3003  |
| Notification    | 3004  |
| Billing         | 3005  |
| AI Negotiation  | 3006  |
| Report          | 3007  |
| Web (Next.js)   | 3008  |

## Estrutura

```
cobapp/
├── apps/
│   ├── api-gateway/       # Proxy para microserviços
│   ├── auth-service/      # JWT, RBAC, registro
│   ├── company-service/   # Empresas, carteiras, devedores
│   ├── import-service/    # Importação Excel/CSV
│   ├── billing-service/   # Régua de cobrança
│   ├── notification-service/
│   ├── ai-negotiation-service/
│   └── report-service/
├── packages/
│   ├── shared-types/
│   └── database/          # Prisma schema
└── web/                   # Next.js backoffice
```

## Variáveis de ambiente

Veja `.env.example` para a lista completa. Principais:

- `DATABASE_URL` — PostgreSQL
- `REDIS_URL` — Redis
- `JWT_SECRET` / `JWT_REFRESH_SECRET`
- `GROQ_API_KEY` — Para IA de negociação (Groq)
- `S3_*` — MinIO/S3 para uploads

## LGPD

- Dados sensíveis (CPF, email, telefone) devem ser criptografados em produção
- Middleware de tenant isolation em todos os endpoints
- Audit log para ações sensíveis
- Rate limiting por empresa
