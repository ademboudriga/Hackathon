import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configuration Vite — Decathlon Smart Sport
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Proxy vers le backend Express en développement (évite les soucis de CORS).
    proxy: {
      '/api': {
        target: process.env.VITE_PROXY_TARGET || 'http://localhost:4000',
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
