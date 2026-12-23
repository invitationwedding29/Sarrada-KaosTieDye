// Fungsi utilitas untuk memformat angka menjadi format mata uang Rupiah Indonesia (contoh: Rp 120.000)
export function formatRupiah(angka) {
  // Memastikan nilai yang masuk diubah ke tipe Number agar aman jika menerima string numerik
  const nilai = Number(angka) || 0;
  // Menggunakan Intl.NumberFormat bawaan browser dengan locale 'id-ID' tanpa angka desimal
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(nilai);
}
