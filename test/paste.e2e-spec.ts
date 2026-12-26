import { NestExpressApplication } from '@nestjs/platform-express';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

interface CreatedPaste {
  id: string;
  deleteToken: string;
  title: string | null;
  visibility: 'public' | 'unlisted';
  createdAt: string;
  expiresAt: string | null;
}

describe('API (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>({
      bodyParser: false,
    });
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.paste.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  async function createPaste(
    overrides: Record<string, unknown> = {},
  ): Promise<CreatedPaste> {
    const res = await request(app.getHttpServer())
      .post('/api/pastes')
      .send({ content: 'hello', title: 'first', ...overrides })
      .expect(201);

    return res.body as CreatedPaste;
  }

  describe('GET /health', () => {
    it('returns ok', async () => {
      const res = await request(app.getHttpServer()).get('/health').expect(200);

      expect(res.body).toMatchObject({ status: 'ok' });
    });
  });

  describe('POST /api/pastes', () => {
    it('creates a paste (201) and does not expose the hash', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/pastes')
        .send({ content: 'hello', title: 'first', expiresInSeconds: 3600 })
        .expect(201);

      expect(res.body).toMatchObject({ title: 'first', visibility: 'public' });
      expect(typeof res.body.id).toBe('string');
      expect(typeof res.body.deleteToken).toBe('string');
      expect(res.body.deleteTokenHash).toBeUndefined();
      expect(typeof res.body.expiresAt).toBe('string');
    });

    it('rejects invalid body (400 VALIDATION_ERROR)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/pastes')
        .send({ title: 'no content' })
        .expect(400);

      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(Array.isArray(res.body.error.details)).toBe(true);
    });

    it('rejects unknown properties', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/pastes')
        .send({ content: 'hello', foo: 'bar' })
        .expect(400);

      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('accepts multibyte content up to 100k chars (1mb body limit)', async () => {
      const content = 'я'.repeat(100_000);

      const res = await request(app.getHttpServer())
        .post('/api/pastes')
        .send({ content })
        .expect(201);

      expect(typeof res.body.id).toBe('string');

      const detail = await request(app.getHttpServer())
        .get(`/api/pastes/${res.body.id}`)
        .expect(200);

      expect(detail.body.content.length).toBe(100_000);
    });

    it('returns unified 400 for malformed JSON', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/pastes')
        .set('Content-Type', 'application/json')
        .send('{"content":')
        .expect(400);

      expect(res.body).toEqual({
        error: {
          code: 'BAD_REQUEST',
          message: 'Invalid JSON body',
        },
      });
    });

    it('returns unified 413 when body exceeds 1mb', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/pastes')
        .send({ content: 'a'.repeat(1_100_000) })
        .expect(413);

      expect(res.body).toEqual({
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request body is too large',
        },
      });
    });
  });

  describe('GET /api/pastes/:id', () => {
    it('returns paste detail (200)', async () => {
      const created = await createPaste({
        content: 'detail me',
        language: 'ts',
      });

      const res = await request(app.getHttpServer())
        .get(`/api/pastes/${created.id}`)
        .expect(200);

      expect(res.body).toMatchObject({
        id: created.id,
        content: 'detail me',
        title: 'first',
        language: 'ts',
        visibility: 'public',
      });
    });

    it('returns 404 PASTE_NOT_FOUND for unknown id', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/pastes/unknown-id')
        .expect(404);

      expect(res.body.error.code).toBe('PASTE_NOT_FOUND');
    });

    it('returns 410 PASTE_EXPIRED for expired paste', async () => {
      const created = await createPaste();
      await prisma.paste.update({
        where: { id: created.id },
        data: { expiresAt: new Date(Date.now() - 1000) },
      });

      const res = await request(app.getHttpServer())
        .get(`/api/pastes/${created.id}`)
        .expect(410);

      expect(res.body.error.code).toBe('PASTE_EXPIRED');
    });

    it('increments views on detail GET, but not on raw', async () => {
      const created = await createPaste();

      const first = await request(app.getHttpServer())
        .get(`/api/pastes/${created.id}`)
        .expect(200);
      expect(first.body.views).toBe(1);

      await request(app.getHttpServer())
        .get(`/api/pastes/${created.id}/raw`)
        .expect(200);

      const second = await request(app.getHttpServer())
        .get(`/api/pastes/${created.id}`)
        .expect(200);
      expect(second.body.views).toBe(2);
    });

    it('increments atomically under concurrent requests', async () => {
      const created = await createPaste();

      await Promise.all(
        Array.from({ length: 3 }, () =>
          request(app.getHttpServer())
            .get(`/api/pastes/${created.id}`)
            .expect(200),
        ),
      );

      const res = await request(app.getHttpServer())
        .get(`/api/pastes/${created.id}`)
        .expect(200);
      expect(res.body.views).toBe(4);
    });
  });

  describe('GET /api/pastes/:id/raw', () => {
    it('returns raw content as text/plain', async () => {
      const created = await createPaste({ content: 'raw content' });

      const res = await request(app.getHttpServer())
        .get(`/api/pastes/${created.id}/raw`)
        .expect(200);

      expect(res.headers['content-type']).toContain('text/plain');
      expect(res.text).toBe('raw content');
    });

    it('returns JSON errors with application/json content type', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/pastes/doesnotexist/raw')
        .expect(404);

      expect(res.headers['content-type']).toContain('application/json');
      expect(res.body.error.code).toBe('PASTE_NOT_FOUND');
    });
  });

  describe('GET /api/pastes', () => {
    it('lists only public and non-expired pastes', async () => {
      const active = await createPaste({ title: 'active' });
      await createPaste({ title: 'secret', visibility: 'unlisted' });
      const expired = await createPaste({ title: 'expired' });
      await prisma.paste.update({
        where: { id: expired.id },
        data: { expiresAt: new Date(Date.now() - 1000) },
      });

      const res = await request(app.getHttpServer())
        .get('/api/pastes')
        .expect(200);

      expect(res.body.total).toBe(1);
      expect(res.body.items).toHaveLength(1);
      expect(res.body.items[0].id).toBe(active.id);
    });

    it('paginates with limit/offset deterministically', async () => {
      const p1 = await createPaste({ title: 'p1' });
      const p2 = await createPaste({ title: 'p2' });
      const p3 = await createPaste({ title: 'p3' });

      await prisma.paste.update({
        where: { id: p1.id },
        data: { createdAt: new Date('2026-01-01T00:00:00Z') },
      });
      await prisma.paste.update({
        where: { id: p2.id },
        data: { createdAt: new Date('2026-01-02T00:00:00Z') },
      });
      await prisma.paste.update({
        where: { id: p3.id },
        data: { createdAt: new Date('2026-01-03T00:00:00Z') },
      });

      const first = await request(app.getHttpServer())
        .get('/api/pastes?limit=2&offset=0')
        .expect(200);

      expect(first.body.total).toBe(3);
      expect(first.body.items.map((i: { id: string }) => i.id)).toEqual([
        p3.id,
        p2.id,
      ]);

      const second = await request(app.getHttpServer())
        .get('/api/pastes?limit=2&offset=2')
        .expect(200);

      expect(second.body.items.map((i: { id: string }) => i.id)).toEqual([
        p1.id,
      ]);
    });

    it('rejects invalid limit (400 VALIDATION_ERROR)', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/pastes?limit=1000')
        .expect(400);

      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('DELETE /api/pastes/:id', () => {
    it('returns 401 MISSING_DELETE_TOKEN without token', async () => {
      const created = await createPaste();

      const res = await request(app.getHttpServer())
        .delete(`/api/pastes/${created.id}`)
        .expect(401);

      expect(res.body.error.code).toBe('MISSING_DELETE_TOKEN');
    });

    it('returns 403 INVALID_DELETE_TOKEN for wrong token', async () => {
      const created = await createPaste();

      const res = await request(app.getHttpServer())
        .delete(`/api/pastes/${created.id}`)
        .set('X-Delete-Token', 'wrong-token')
        .expect(403);

      expect(res.body.error.code).toBe('INVALID_DELETE_TOKEN');
    });

    it('deletes with valid token (204), then 404', async () => {
      const created = await createPaste();

      await request(app.getHttpServer())
        .delete(`/api/pastes/${created.id}`)
        .set('X-Delete-Token', created.deleteToken)
        .expect(204);

      const res = await request(app.getHttpServer())
        .get(`/api/pastes/${created.id}`)
        .expect(404);

      expect(res.body.error.code).toBe('PASTE_NOT_FOUND');
    });
  });

  describe('unknown routes', () => {
    it('returns 404 in unified format', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/nope')
        .expect(404);

      expect(res.body.error.code).toBe('NOT_FOUND');
    });
  });

  describe('security and CORS', () => {
    it('sets helmet security headers', async () => {
      const res = await request(app.getHttpServer()).get('/health').expect(200);

      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
      expect(res.headers['referrer-policy']).toBe('no-referrer');
      expect(res.headers['content-security-policy']).toContain(
        "default-src 'self'",
      );
      expect(res.headers['x-powered-by']).toBeUndefined();
    });

    it('allows CORS from any origin by default', async () => {
      const res = await request(app.getHttpServer())
        .get('/health')
        .set('Origin', 'http://example.com')
        .expect(200);

      expect(res.headers['access-control-allow-origin']).toBe('*');
    });

    it('answers preflight for DELETE with X-Delete-Token', async () => {
      const res = await request(app.getHttpServer())
        .options('/api/pastes/some-id')
        .set('Origin', 'http://example.com')
        .set('Access-Control-Request-Method', 'DELETE')
        .set('Access-Control-Request-Headers', 'x-delete-token')
        .expect(204);

      expect(res.headers['access-control-allow-origin']).toBe('*');
      expect(res.headers['access-control-allow-methods']).toContain('DELETE');
      expect(res.headers['access-control-allow-headers']).toContain(
        'X-Delete-Token',
      );
    });
  });

  describe('rate limiting', () => {
    it('returns 429 in unified format after the limit is exceeded', async () => {
      for (let i = 0; i < 200; i += 1) {
        const res = await request(app.getHttpServer()).get('/health');

        if (res.status === 429) {
          expect(res.body).toEqual({
            error: {
              code: 'TOO_MANY_REQUESTS',
              message: 'Too many requests',
            },
          });
          expect(res.headers['retry-after']).toBeDefined();
          return;
        }

        expect(res.status).toBe(200);
      }

      throw new Error('Expected 429 after exceeding the rate limit');
    });
  });
});
