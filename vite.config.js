import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/admin': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/catalog': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/play': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/study': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/activate': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/login': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/me': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/device': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/announce': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/pdf': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/tg': { target: 'http://127.0.0.1:8000', changeOrigin: true }
    }
  }
});
