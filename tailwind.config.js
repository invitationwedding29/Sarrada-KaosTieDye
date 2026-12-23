// Mendefinisikan tipe anotasi konfigurasi Tailwind CSS
/** @type {import('tailwindcss').Config} */
export default {
  // Menentukan file mana saja yang dipindai Tailwind untuk menghasilkan class CSS yang terpakai
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Menambahkan palet warna minimalis SARRADA yang dominan putih, hitam, dan abu sangat muda
      colors: {
        sarrada: {
          white: '#FFFFFF',   // Putih bersih: latar utama halaman
          black: '#111111',   // Hitam pekat: teks utama, navbar, footer, CTA solid
          gray: '#F5F5F5',    // Abu sangat muda: latar kartu produk & panel preview
          muted: '#757575',   // Abu netral: teks sekunder & keterangan
          border: '#E5E5E5',  // Garis pemisah tipis dan rapi
          danger: '#DC2626',  // Merah bersih khusus pesan error & status tutup
        },
      },
      // Menambahkan konfigurasi font modern Poppins dan Inter bergaya editorial Nike
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  // Tidak ada plugin tambahan agar bundle tetap ringan dan efisien
  plugins: [],
};
