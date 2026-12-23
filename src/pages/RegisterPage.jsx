// Mengimpor useState dan router hooks untuk form akun lokal (/daftar)
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useAccount, validateAccountInput } from '../context/AccountContext';

// Halaman pendaftaran & pengubahan data akun lokal (tanpa password, disimpan di localStorage)
export default function RegisterPage() {
  const { account, storageError, saveAccount, logout } = useAccount();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from || '/pesan';

  const [nama, setNama] = useState(account?.nama || '');
  const [noHp, setNoHp] = useState(account?.noHp || '');
  const [email, setEmail] = useState(account?.email || '');
  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validateAccountInput({ nama, noHp, email });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    saveAccount({ nama, noHp, email });
    navigate(redirectTarget, { replace: true });
  };

  const handleLogout = () => {
    logout();
    setNama('');
    setNoHp('');
    setEmail('');
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:px-6">
      <Link
        to="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-sarrada-muted hover:text-sarrada-black"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Kembali ke Beranda</span>
      </Link>

      <div className="space-y-6 rounded-2xl border border-sarrada-border bg-white p-6 sm:p-8">
        <div className="space-y-1.5">
          <p className="text-xs font-bold uppercase tracking-widest text-sarrada-muted">
            Akun Pembeli
          </p>
          <h1 className="font-display text-2xl font-extrabold uppercase text-sarrada-black sm:text-3xl">
            {account ? 'Ubah Data Akun' : 'Buat Akun'}
          </h1>
          <p className="text-xs text-sarrada-muted sm:text-sm">
            Isi data diri Anda sekali untuk mempermudah pemesanan Pre-Order.
          </p>
        </div>

        {storageError && (
          <div
            role="alert"
            className="rounded-xl border border-sarrada-danger bg-sarrada-danger/5 p-3 text-xs text-sarrada-danger"
          >
            {storageError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="akun-nama"
              className="block text-xs font-bold uppercase tracking-wider text-sarrada-black"
            >
              Nama Lengkap <span className="text-sarrada-danger">*Wajib</span>
            </label>
            <input
              id="akun-nama"
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Budi Santoso"
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm text-sarrada-black focus:border-sarrada-black focus:outline-none"
            />
            {errors.nama && (
              <p className="text-xs font-medium text-sarrada-danger">{errors.nama}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="akun-hp"
              className="block text-xs font-bold uppercase tracking-wider text-sarrada-black"
            >
              Nomor HP / WhatsApp Aktif <span className="text-sarrada-danger">*Wajib</span>
            </label>
            <input
              id="akun-hp"
              type="tel"
              inputMode="numeric"
              value={noHp}
              onChange={(e) => setNoHp(e.target.value.replace(/\D/g, ''))}
              placeholder="Contoh: 081234567890 atau 6281234567890"
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm text-sarrada-black focus:border-sarrada-black focus:outline-none"
            />
            {errors.noHp && (
              <p className="text-xs font-medium text-sarrada-danger">{errors.noHp}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="akun-email"
              className="block text-xs font-bold uppercase tracking-wider text-sarrada-black"
            >
              Email <span className="font-normal text-sarrada-muted">(Opsional)</span>
            </label>
            <input
              id="akun-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm text-sarrada-black focus:border-sarrada-black focus:outline-none"
            />
            {errors.email && (
              <p className="text-xs font-medium text-sarrada-danger">{errors.email}</p>
            )}
          </div>

          <div className="flex items-start gap-2.5 rounded-xl bg-sarrada-gray p-3.5 text-xs text-neutral-700">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sarrada-black" />
            <p className="leading-relaxed">
              Data akunmu hanya tersimpan di perangkat ini dan dikirim ke penjual lewat WhatsApp saat kamu konfirmasi pesanan.
            </p>
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-sarrada-black py-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-85 focus:outline-none focus-visible:ring-2 focus-visible:ring-sarrada-black"
          >
            {account ? 'Simpan Perubahan Akun' : 'Simpan & Lanjut Memesan'}
          </button>
        </form>

        {account && (
          <div className="border-t border-sarrada-border pt-4 text-center">
            <button
              type="button"
              onClick={handleLogout}
              className="text-xs font-semibold text-sarrada-danger hover:underline"
            >
              Keluar dari Akun di Perangkat Ini
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
