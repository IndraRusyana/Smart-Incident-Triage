import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      supertest: path.resolve(__dirname, 'node_modules/supertest'),
    },
  },
  test: {
    environment: 'node',
    include: ['../tests/**/*.test.ts'],
    globals: false,
    server: {
      deps: {
        external: [/node_modules/],
      },
    },
  },
});
