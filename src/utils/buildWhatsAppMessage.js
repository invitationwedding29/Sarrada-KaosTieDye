// Mengimpor konstanta produk, harga, ukuran, dan nomor WA dari config.js
import { DAFTAR_UKURAN, HARGA_SATUAN, NAMA_PRODUK, WA_NUMBER } from '../config.js';
// Mengimpor helper formatRupiah agar tampilan harga di chat konsisten
import { formatRupiah } from './formatRupiah.js';

// Menyusun rincian ukuran per motif mengikuti urutan DAFTAR_UKURAN (hanya qty > 0)
export function formatMotifSizes(ukuranObj = {}) {
  return DAFTAR_UKURAN.filter((sz) => (ukuranObj[sz] || 0) > 0)
    .map((sz) => `${sz} x${ukuranObj[sz]}`)
    .join(', ');
}

// Menyusun teks pesan WhatsApp gabungan dengan nomor pesanan SRD-XXXX di baris pertama
export function buildWhatsAppMessage({ orderId = '', account, items = [], catatan = '' }) {
  const totalPcs = items.reduce((sum, item) => sum + (item.jumlah || 0), 0);
  const totalHarga = HARGA_SATUAN * totalPcs;
  const teksCatatan = catatan && catatan.trim() !== '' ? catatan.trim() : '-';

  const headerLines = [];
  if (orderId) {
    headerLines.push(`Order ID : ${orderId}`);
  }
  headerLines.push(
    'Halo, saya ingin memesan:',
    '',
    `Nama     : ${account?.nama?.trim() || '-'}`,
    `No. HP   : ${account?.noHp || '-'}`
  );

  // Baris Email hanya ditampilkan jika email diisi oleh pembeli
  if (account?.email && account.email.trim() !== '') {
    headerLines.push(`Email    : ${account.email.trim()}`);
  }

  const motifLines = items.map((item, idx) => {
    const rincianUkuran = formatMotifSizes(item.ukuran);
    return `${idx + 1}. ${item.motifNama}  : ${rincianUkuran} (${item.jumlah} pcs)`;
  });

  return [
    ...headerLines,
    '',
    `Produk   : ${NAMA_PRODUK}`,
    ...motifLines,
    '',
    `Jumlah   : ${totalPcs} pcs`,
    `Catatan  : ${teksCatatan}`,
    `Harga    : ${formatRupiah(HARGA_SATUAN)} x ${totalPcs} = ${formatRupiah(totalHarga)}`,
    '',
    'Mohon info ketersediaan dan cara pembayarannya. Terima kasih.',
  ].join('\n');
}

// Menghasilkan URL wa.me lengkap dengan pesan ter-encode dan nomor bernormalisasi 62...
export function buildWhatsAppUrl(orderPayload) {
  const pesan = buildWhatsAppMessage(orderPayload);
  let nomorBersih = WA_NUMBER.replace(/\D/g, '');
  if (nomorBersih.startsWith('0')) {
    nomorBersih = `62${nomorBersih.slice(1)}`;
  }
  return `https://wa.me/${nomorBersih}?text=${encodeURIComponent(pesan)}`;
}
