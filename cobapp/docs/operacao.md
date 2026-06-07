# Operação — DebtFlow

## Circuit Breaker no Gateway

O API Gateway usa circuit breakers (Opossum) para cada microserviço (auth, company, import, etc.). Quando um serviço falha repetidamente ou fica indisponível, o breaker **abre** e o gateway passa a retornar 503 imediatamente, sem encaminhar requisições ao serviço.

### Quando o breaker abre

- Serviço indisponível (ex.: auth não está rodando)
- Muitas falhas em sequência (timeout, connection refused, 5xx)
- Taxa de erro acima de 50% em uma janela de requisições

### Verificação

**Estado dos breakers:**

```bash
curl http://localhost:3000/health/circuit-breakers
```

Resposta inclui `opened: true/false` por serviço. Se `auth` estiver com `opened: true`, cadastro e login retornarão 503.

**Saúde dos serviços:**

```bash
curl http://localhost:3000/health/upstream
```

Mostra se cada microserviço está respondendo em `/health`.

### Reset manual

Para fechar breakers abertos sem reiniciar o gateway:

```bash
# Resetar todos os breakers
curl -X POST http://localhost:3000/health/circuit-breakers/reset

# Resetar apenas o auth
curl -X POST "http://localhost:3000/health/circuit-breakers/reset?service=auth"
```

O frontend tenta resetar automaticamente ao receber 503 `service_circuit_open` e reenvia a requisição. Se isso falhar, use o reset manual acima.

### Recovery automático

Após `resetTimeout` (5s em desenvolvimento, 30s em produção), o breaker entra em estado **half-open** e permite uma requisição de teste. Se a requisição tiver sucesso, o breaker fecha. Se falhar, permanece aberto.

---

## Porta 3000 em uso (EADDRINUSE)

Ao rodar `npm run dev:gateway` separadamente, pode ocorrer:

```
Error: listen EADDRINUSE: address already in use :::3000
```

O gateway já está em execução (por exemplo, via `npm run dev`).

**Opções:**

1. Parar o `npm run dev` (Ctrl+C) e subir novamente
2. Liberar a porta 3000:

   ```powershell
   netstat -ano | findstr :3000
   taskkill /PID <PID> /F
   ```

3. Usar outra porta: `PORT=3001 npm run dev:gateway` (e ajustar `NEXT_PUBLIC_API_URL` no frontend)

---

## Subir a stack

1. Infraestrutura: `npm run docker:up` (Postgres, Redis, RabbitMQ, Minio)
2. Apps: `npm run dev` (gateway + todos os microserviços + web)
3. Ou por serviço: `npm run dev:auth`, `npm run dev:gateway`, etc.
