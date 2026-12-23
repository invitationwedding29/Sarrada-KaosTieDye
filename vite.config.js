// Mengimpor fungsi defineConfig dari Vite untuk mendefinisikan konfigurasi bundler
import { defineConfig } from 'vite';
// Mengimpor plugin resmi React agar Vite mendukung JSX dan Fast Refresh
import react from '@vitejs/plugin-react';

// Mengekspor objek konfigurasi Vite
export default defineConfig({
  // Base path sesuai nama repository GitHub Pages
  base: '/Sarrada-KaosTieDye/',
  // Mendaftarkan plugin React ke dalam pipeline Vite
  plugins: [react()],
});
