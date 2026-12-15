import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Untuk GitHub Pages, GitHub Actions akan tetapkan VITE_BASE_PATH="/<nama-repo>/"
  // Secara lalai './' membolehkan aplikasi berjalan di sebarang sub-laluan dengan HashRouter
  base: process.env.VITE_BASE_PATH || './',
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          firebase: ['firebase/app', 'firebase/auth', 'firebase/database', 'firebase/storage'],
          charts: ['recharts'],
          pdf: ['jspdf', 'jspdf-autotable'],
          excel: ['exceljs'],
        },
      },
    },
  },
});
