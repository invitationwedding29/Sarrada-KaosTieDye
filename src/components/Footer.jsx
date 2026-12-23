// Mengimpor Link untuk navigasi cepat di footer
import { Link } from 'react-router-dom';
import { STORE_NAME, STORE_TAGLINE, STORE_LOCATION, SOCIAL_LINKS } from '../config';

// Footer hitam sederhana bergaya Nike.id
export default function Footer() {
  return (
    <footer className="mt-20 bg-sarrada-black text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-3 sm:px-6 lg:px-8">
        <div className="space-y-2">
          <p className="font-display text-base font-extrabold tracking-tight uppercase">
            {STORE_NAME}
          </p>
          <p className="text-sm text-neutral-300">{STORE_TAGLINE}</p>
          <p className="text-xs text-neutral-400">{STORE_LOCATION}</p>
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-semibold text-white">Menu</p>
          <ul className="space-y-1.5 text-neutral-400">
            <li>
              <Link to="/" className="hover:text-white transition-colors">
                Beranda &amp; Motif
              </Link>
            </li>
            <li>
              <Link to="/daftar" className="hover:text-white transition-colors">
                Akun Pembeli
              </Link>
            </li>
            <li>
              <Link to="/pesan" className="hover:text-white transition-colors">
                Pesan Pre-Order
              </Link>
            </li>
            <li>
              <Link to="/konfirmasi" className="hover:text-white transition-colors">
                Keranjang &amp; Konfirmasi
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-semibold text-white">Ikuti Kami</p>
          <ul className="space-y-1.5 text-neutral-400">
            <li>
              <a
                href={SOCIAL_LINKS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                Instagram
              </a>
            </li>
            <li>
              <a
                href={SOCIAL_LINKS.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                TikTok
              </a>
            </li>
            <li>
              <a
                href={SOCIAL_LINKS.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                WhatsApp
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-neutral-800 px-4 py-4 text-center text-xs text-neutral-500">
        &copy; {new Date().getFullYear()} {STORE_NAME}. Semua hak dilindungi.
      </div>
    </footer>
  );
}
