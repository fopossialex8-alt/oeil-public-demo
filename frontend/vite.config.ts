/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const API = process.env.VITE_API_TARGET ?? 'http://localhost:4000';

// En développement, le front (5173) délègue /api et /uploads au back-end (4000).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': API, '/uploads': API } },
  test: { environment: 'jsdom', globals: true, setupFiles: ['./src/test/setup.ts'], css: false },
});
