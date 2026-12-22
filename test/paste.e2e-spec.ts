import { Test, TestingModule } from '@nestjs/testing';
import { App } from 'supertest/types.js';
import { INestApplication } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import request from 'supertest';

describe('API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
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

  it('GET /health -> 200', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body.status).toBe('ok');
  });

  it('POST /api/pastes -> 201 + { deleteToken }', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/pastes')
      .send({ content: 'hello', title: 'first', expiresInSeconds: 3600 })
      .expect(201);

    expect(res.body).toMatchObject({ title: 'first', visibility: 'public' });
    expect(typeof res.body.id).toBe('string');
    expect(typeof res.body.deleteToken).toBe('string');
    expect(res.body.deleteTokenHash).toBeUndefined();
  });

  it('POST /api/pastes - { content } -> 400 VALIDATION_ERROR', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/pastes')
      .send({ title: 'no content' })
      .expect(400);

    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.error.details)).toBe(true);
  });
});
