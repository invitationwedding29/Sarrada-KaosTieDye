// Nomor WhatsApp tujuan pemesanan dalam format kode negara Indonesia (62)
export const WA_NUMBER = '6289657302899';

// Identitas brand SARRADA
export const STORE_NAME = 'SARRADA';
export const STORE_TAGLINE = 'Tie-Dye, Gayamu Sendiri';
export const STORE_LOCATION = 'Indonesia — Dibuat Handmade dengan Cinta';

// Konfigurasi satu produk tunggal & harga seragam untuk semua motif
export const NAMA_PRODUK = 'Kaos Tie-Dye';
export const HARGA_SATUAN = 120000;
export const BAHAN = 'Katun Combed 30s Premium';

// Batas maksimal pesanan per akun: kurang dari 20 pcs (maksimal 19 pcs)
export const MAX_ORDER_PCS = 19;

// Daftar ukuran resmi (mudah ditambah ukuran lain jika diperlukan)
export const DAFTAR_UKURAN = ['S', 'M', 'L', 'XL', 'XXL'];

// Tabel panduan ukuran universal dalam satuan sentimeter (cm)
export const TABEL_UKURAN = [
  { size: 'S', lebarBahu: '40 cm', lingkarDada: '96 cm', panjangBaju: '66 cm', panjangLengan: '20 cm' },
  { size: 'M', lebarBahu: '42 cm', lingkarDada: '100 cm', panjangBaju: '68 cm', panjangLengan: '21 cm' },
  { size: 'L', lebarBahu: '44 cm', lingkarDada: '104 cm', panjangBaju: '70 cm', panjangLengan: '22 cm' },
  { size: 'XL', lebarBahu: '46 cm', lingkarDada: '108 cm', panjangBaju: '72 cm', panjangLengan: '23 cm' },
  { size: 'XXL', lebarBahu: '48 cm', lingkarDada: '114 cm', panjangBaju: '74 cm', panjangLengan: '24 cm' },
];

// Pengaturan status Pre-Order (ubah PO_STATUS ke 'tutup' untuk menonaktifkan pemesanan)
export const PO_STATUS = 'buka'; // 'buka' | 'tutup'
export const PO_TANGGAL_BUKA = '10 Desember 2026';
export const PO_TANGGAL_TUTUP = '20 Desember 2026';
export const PO_ESTIMASI_PENGERJAAN = '7–10 hari kerja';

// Tautan media sosial resmi SARRADA di footer (ganti dengan akun asli)
export const SOCIAL_LINKS = {
  instagram: 'https://instagram.com',
  tiktok: 'https://tiktok.com',
  whatsapp: `https://wa.me/${WA_NUMBER}`,
};

// --- Konstanta baru SARRADA v2 ---
// Tanggal ISO untuk perhitungan countdown & penutupan PO otomatis
export const PO_TANGGAL_BUKA_ISO = '2026-12-10';
export const PO_TANGGAL_TUTUP_ISO = '2026-12-25';

// Batas total produksi satu periode PO (isi angka, atau null untuk tanpa batas)
export const KUOTA_TOTAL_PO = null;

// Daftar status pesanan resmi
export const ORDER_STATUSES = [
  'Menunggu WA',
  'Dikonfirmasi',
  'Lunas',
  'Selesai & Siap Kirim',
  'Dibatalkan',
];

// URL Web App Google Apps Script dari variabel environment Vite
export const ORDER_API_URL = import.meta.env?.VITE_ORDER_API_URL || '';

