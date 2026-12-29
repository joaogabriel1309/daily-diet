# Daily Diet API

API para controle de dieta diária, feita para o Desafio 02 do módulo "Criando APIs RESTful com Node.js" da Rocketseat.

Tecnologias: Node.js, TypeScript, Fastify, Knex, SQLite, Zod e Vitest.

## Como rodar

```bash
npm install
cp .env.example .env
npm run knex -- migrate:latest
npm run dev
```

A API sobe em `http://localhost:3333`.

## Rotas

| Método | Rota             | Descrição                                 |
| ------ | ---------------- | ----------------------------------------- |
| POST   | `/users`         | Cria um usuário e inicia a sessão         |
| POST   | `/meals`         | Registra uma refeição                     |
| GET    | `/meals`         | Lista as refeições do usuário             |
| GET    | `/meals/:id`     | Mostra uma refeição                       |
| PUT    | `/meals/:id`     | Edita uma refeição (envie todos os dados) |
| DELETE | `/meals/:id`     | Apaga uma refeição                        |
| GET    | `/meals/metrics` | Mostra as métricas do usuário             |

O usuário é identificado pelo cookie `sessionId`, criado em `POST /users` e válido por 7 dias. Todas as rotas de `/meals` exigem esse cookie e só dão acesso às refeições do próprio usuário.

### Criar usuário

```json
{ "name": "John", "email": "john@example.com" }
```

### Registrar ou editar refeição

```json
{
  "name": "Almoço",
  "description": "Arroz, feijão e frango",
  "date": "2026-12-29T12:00:00-03:00",
  "isOnDiet": true
}
```

### Métricas

```json
{
  "metrics": {
    "totalMeals": 5,
    "mealsOnDiet": 3,
    "mealsOffDiet": 2,
    "bestDietSequence": 2
  }
}
```

A melhor sequência considera a data das refeições, não a ordem de cadastro.

## Scripts

- `npm test`: testes
- `npm run typecheck`: checagem de tipos
- `npm run lint:check` e `npm run lint:fix`: Prettier e ESLint
