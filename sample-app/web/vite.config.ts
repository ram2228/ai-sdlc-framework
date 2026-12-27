import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:8080' } },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.tsx'],
    coverage: { include: ['src/**'], exclude: ['src/main.tsx'], thresholds: { lines: 80 } },
  },
});
