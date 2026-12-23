// Daftar 4 langkah pemesanan Pre-Order sesuai alur akun lokal & keranjang
const LANGKAH_PESAN = [
  {
    nomor: '01',
    judul: 'Buat Akun',
    deskripsi: 'Isi nama dan nomor HP aktif sekali saja (tersimpan di perangkat Anda).',
  },
  {
    nomor: '02',
    judul: 'Pilih Motif dan Ukuran',
    deskripsi: 'Pilih motif favorit lalu atur jumlah tiap ukuran (S–XXL) dengan mudah.',
  },
  {
    nomor: '03',
    judul: 'Checkout via WhatsApp',
    deskripsi: 'Periksa ringkasan gabungan pesanan Anda dan kirim langsung ke WhatsApp.',
  },
  {
    nomor: '04',
    judul: 'Konfirmasi dan Bayar',
    deskripsi: 'Admin mengonfirmasi ketersediaan batch Pre-Order dan informasi pembayaran.',
  },
];

// Section Cara Pesan 4 langkah bergaya minimalis
export default function HowToOrder() {
  return (
    <section
      id="cara-pesan"
      className="mx-auto max-w-7xl border-t border-sarrada-border px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="mb-8 space-y-1">
        <p className="text-xs font-bold uppercase tracking-widest text-sarrada-muted">
          Alur Pemesanan
        </p>
        <h2 className="font-display text-2xl font-extrabold uppercase text-sarrada-black sm:text-3xl">
          Cara Pesan
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {LANGKAH_PESAN.map((item) => (
          <div
            key={item.nomor}
            className="rounded-2xl bg-sarrada-gray p-6 space-y-2"
          >
            <span className="font-display text-xs font-bold tracking-widest text-sarrada-muted">
              {item.nomor}
            </span>
            <h3 className="font-display text-base font-bold text-sarrada-black">
              {item.judul}
            </h3>
            <p className="text-xs leading-relaxed text-neutral-600 sm:text-sm">
              {item.deskripsi}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
