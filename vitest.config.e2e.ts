import { defineConfig } from 'vite';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      PORT: '3000',
      CORS_ORIGIN: '*',
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ??
        'postgresql://paste:paste@localhost:5432/paste_test?schema=public',
    },
  },
});
