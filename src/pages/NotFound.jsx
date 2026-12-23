// Mengimpor Link untuk mengarahkan pengguna kembali ke beranda
import { Link } from 'react-router-dom';

// Halaman 404 minimalis ketika rute URL tidak ditemukan
export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-sarrada-muted">
        404
      </p>
      <h1 className="mt-2 font-display text-3xl font-extrabold uppercase text-sarrada-black">
        Halaman Tidak Ditemukan
      </h1>
      <p className="mt-2 text-sm text-sarrada-muted">
        Maaf, halaman yang Anda tuju tidak tersedia.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-full bg-sarrada-black px-7 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-85"
      >
        Kembali ke Beranda
      </Link>
    </section>
  );
}
