# Paste Service

[![CI](https://github.com/kurazoux/paste-service/actions/workflows/ci.yml/badge.svg)](https://github.com/kurazoux/paste-service/actions/workflows/ci.yml)

Анонимный сервис текстовых паст (клон Pastebin): создание без регистрации, получение по ссылке (JSON и raw), список публичных паст, удаление по секретному токену.

## Стек

- **NestJS 12** (ESM) + Express
- **TypeScript 6** (strict)
- **PostgreSQL 17** в Docker
- **Prisma 6** (ORM + миграции)
- **class-validator / class-transformer**
- **Vitest + supertest** (тесты)
- **oxlint + Prettier**

## Возможности

- `POST /api/pastes` — создать пасту; `deleteToken` возвращается один раз
- `GET /api/pastes/:id` — паста в JSON, увеличивает `views`
- `GET /api/pastes/:id/raw` — контент как `text/plain` (без инкремента `views`)
- `GET /api/pastes` — список `public`-паст с пагинацией
- `DELETE /api/pastes/:id` — удаление по заголовку `X-Delete-Token`
- TTL: просроченная паста → `410 PASTE_EXPIRED`
- Единый формат ошибок
- В БД хранится только SHA-256 хэш delete-токена (сравнение через `timingSafeEqual`)
- `GET /health` — health-check

## Быстрый старт

Требования: Node.js 22+ (проверено на 26.13), npm, Docker + Docker Compose.

```bash
# 1. env
cp .env.example .env          # PowerShell: Copy-Item .env.example .env

# 2. Postgres
docker compose up -d db

# 3. зависимости и клиент Prisma
npm install
npx prisma generate

# 4. миграции
npx prisma migrate deploy

# 5. запуск (build + e2e + старт)
npm run dev
npm run check
npm test
```

### Запуск всего стека в Docker

```bash
docker compose up -d --build
```
