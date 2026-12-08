import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // запросы /api уходят на бэкенд (npm start в Shop_Fermer_Product, порт 3000)
    proxy: { '/api': 'http://localhost:3000' },
  },
  // минимальные версии браузеров из ТЗ
  build: { target: ['chrome60', 'firefox55', 'edge79', 'safari12'] },
});
