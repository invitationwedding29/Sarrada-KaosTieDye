// Mengimpor Link untuk tombol aksi menuju halaman pemesanan
import { Link } from 'react-router-dom';
// Mengimpor nama brand dan tagline dari config.js
import { STORE_NAME, STORE_TAGLINE } from '../config';

// Komponen Hero full-width minimalis ala Nike.id: satu headline, dua tombol (solid dan outline)
export default function Hero() {
  return (
    <section className="relative w-full overflow-hidden bg-sarrada-black text-white">
      <img
        src={`${import.meta.env.BASE_URL}images/hero/hero-banner.jpg`}
        alt={`Koleksi ${STORE_NAME}`}
        className="absolute inset-0 h-full w-full object-cover opacity-65"
      />

      <div className="relative z-10 mx-auto flex min-h-[440px] max-w-7xl flex-col justify-between px-4 py-10 sm:min-h-[520px] sm:px-6 lg:px-8 lg:py-16">
        {/* Identitas logo & nama brand ringkas di sudut atas hero */}
        <div className="flex items-center gap-2.5">
          <img
            src={`${import.meta.env.BASE_URL}images/logo-sarrada.png?v=2`}
            alt={`Logo ${STORE_NAME}`}
            className="h-9 w-9 rounded-full bg-white p-0.5 object-contain"
          />
          <span className="font-display text-base font-extrabold uppercase tracking-wider text-white">
            {STORE_NAME}
          </span>
        </div>

        {/* Satu headline besar uppercase rapat + 2 tombol aksi */}
        <div className="max-w-2xl space-y-5 pt-16">
          <h1 className="font-display text-4xl font-extrabold uppercase leading-[0.96] tracking-[-0.03em] text-white sm:text-6xl">
            {STORE_TAGLINE}
          </h1>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/pesan"
              className="inline-flex items-center justify-center rounded-full bg-sarrada-black border border-white/20 px-7 py-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-85 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Pesan Sekarang
            </Link>
            <a
              href="#katalog-motif"
              className="inline-flex items-center justify-center rounded-full border border-white px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-sarrada-black focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Lihat Motif
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
