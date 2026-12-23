// Header sticky sesuai contoh: logo SARRADA, nav (Motif, Cara pesan, Ukuran), pill Masuk/Akun & Pesanan (n)
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { STORE_NAME } from '../config';
import { useAccount } from '../context/AccountContext';
import { useCart } from '../context/CartContext';

export default function Header({ onOpenSheet }) {
  const { account } = useAccount();
  const { totalPcs } = useCart();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const isShop = pathname === '/' || pathname === '/koleksi';

  const handleAnchor = (targetPath, id) => {
    if (pathname !== targetPath) {
      navigate(targetPath);
      window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAccountClick = () => {
    if (isShop && onOpenSheet) {
      onOpenSheet('akun');
    } else {
      navigate('/daftar');
    }
  };

  const handleCartClick = () => {
    if (isShop && onOpenSheet) {
      onOpenSheet(account ? 'cart' : 'akun');
    } else {
      navigate('/konfirmasi');
    }
  };

  const firstName = account?.nama ? account.nama.trim().split(/\s+/)[0] : '';

  return (
    <header className="sticky top-0 z-40 border-b border-sarrada-border bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-1.5 px-3 sm:h-16 sm:gap-5 sm:px-8 lg:px-14">
        <Link
          to="/"
          className="mr-auto inline-flex min-h-[40px] shrink-0 items-center gap-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#141414] sm:gap-2"
        >
          <img
            src={`${import.meta.env.BASE_URL}images/logo-sarrada.png?v=2`}
            alt={`Logo ${STORE_NAME}`}
            className="h-6 w-6 shrink-0 object-contain sm:h-7 sm:w-7"
          />
          <span className="whitespace-nowrap font-display text-[15px] font-bold tracking-[0.02em] text-[#141414] sm:text-[21px]">
            {STORE_NAME}
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => onOpenSheet && onOpenSheet('cara')}
            className="whitespace-nowrap rounded-full border border-sarrada-border bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#141414] transition-colors sm:min-h-[40px] sm:px-4 sm:text-sm sm:hover:border-[#141414]"
          >
            Cara pesan
          </button>

          {isShop && (
            <>
              <button
                type="button"
                onClick={handleAccountClick}
                className="max-w-[82px] truncate whitespace-nowrap rounded-full border border-sarrada-border bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#141414] transition-colors sm:min-h-[40px] sm:max-w-none sm:px-4 sm:text-sm sm:hover:border-[#141414]"
              >
                {firstName || 'Buat akun'}
              </button>
              <button
                type="button"
                onClick={handleCartClick}
                className="whitespace-nowrap rounded-full border border-[#141414] bg-[#141414] px-2.5 py-1.5 text-[11px] font-medium text-white transition-opacity sm:min-h-[40px] sm:px-4 sm:text-sm sm:hover:opacity-90"
              >
                Pesanan ({totalPcs})
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
