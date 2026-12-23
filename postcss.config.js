// Mengekspor konfigurasi PostCSS untuk memproses Tailwind CSS dan vendor prefix otomatis
export default {
  // Daftar plugin PostCSS yang dijalankan saat build dan dev
  plugins: {
    // Memproses utility class Tailwind CSS
    tailwindcss: {},
    // Menambahkan prefix browser (-webkit-, -moz-) secara otomatis untuk kompatibilitas
    autoprefixer: {},
  },
};
