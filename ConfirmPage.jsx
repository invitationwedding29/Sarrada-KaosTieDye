// Halaman Konfirmasi Akhir (/konfirmasi): validasi server, pencatatan Sheet, lalu arahkan ke struk /pesanan/:id
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  Pencil,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  DAFTAR_UKURAN,
  HARGA_SATUAN,
  MAX_ORDER_PCS,
  NAMA_PRODUK,
  PO_ESTIMASI_PENGERJAAN,
  PO_TANGGAL_TUTUP,
} from '../config';
import {
  normalizePhoneNumber,
  useAccount,
  validateAccountInput,
} from '../context/AccountContext';
import { createEmptySizeMap, saveReceipt, useCart } from '../context/CartContext';
import { formatMotifSizes } from '../utils/buildWhatsAppMessage';
import { formatRupiah } from '../utils/formatRupiah';
import { getPoScheduleState } from '../utils/poStatus';
import { getQuota, submitOrder } from '../services/orderApi';
import QuotaBar from '../components/QuotaBar';

export default function ConfirmPage() {
  const navigate = useNavigate();
  const { account, saveAccount } = useAccount();
  const {
    items,
    catatan,
    totalPcs,
    totalHarga,
    updateItemSizes,
    removeItem,
    setCatatan,
    clearCart,
  } = useCart();

  const [nama, setNama] = useState(account?.nama || '');
  const [noHp, setNoHp] = useState(account?.noHp || '');
  const [email, setEmail] = useState(account?.email || '');
  const [formErrors, setFormErrors] = useState({});

  const [editingMotifId, setEditingMotifId] = useState(null);
  const [editSizes, setEditSizes] = useState(createEmptySizeMap);
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverUsedPcs, setServerUsedPcs] = useState(0);

  const poOpen = getPoScheduleState().isOpen;
  const combinedUsedPcs = serverUsedPcs + totalPcs;
  const isOverLimit = combinedUsedPcs > MAX_ORDER_PCS;
  const canSubmit = items.length > 0 && totalPcs > 0 && !isOverLimit && poOpen && !submitting;

  // Cek sisa kuota server secara opsional saat nomor HP sudah valid
  useEffect(() => {
    const digits = String(noHp || '').replace(/\D/g, '');
    if (digits.length < 9) {
      setServerUsedPcs(0);
      return undefined;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const res = await getQuota(digits);
      if (!cancelled && res?.ok && typeof res.usedPcs === 'number') {
        setServerUsedPcs(res.usedPcs);
      }
    }, 500);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [noHp]);

  const startEditing = (item) => {
    setApiError('');
    setEditingMotifId(item.motifId);
    setEditSizes({ ...item.ukuran });
  };

  const saveEditing = (motifId) => {
    const res = updateItemSizes(motifId, editSizes);
    if (!res.ok) {
      setApiError(res.error || 'Melebihi batas maksimal pesanan.');
      return;
    }
    setApiError('');
    setEditingMotifId(null);
  };

  // Alur wajib: kirim ke server -> terima orderId -> simpan struk -> kosongkan keranjang -> buka /pesanan/:id
  const handleConfirmAndSubmit = async () => {
    setApiError('');
    const errs = validateAccountInput({ nama, noHp, email });
    setFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    if (!canSubmit) return;

    const savedAccount = saveAccount({
      nama,
      noHp: normalizePhoneNumber(noHp),
      email,
    });

    setSubmitting(true);
    const res = await submitOrder({
      account: savedAccount,
      items,
      catatan,
    });
    setSubmitting(false);

    if (!res.ok) {
      setApiError(res.error || 'Gagal mencatat pesanan ke server.');
      return;
    }

    const receipt = {
      orderId: res.orderId,
      status: res.status || 'Menunggu WA',
      createdAt: new Date().toISOString(),
      account: savedAccount,
      items: items.map((i) => ({ ...i })),
      catatan: catatan.trim(),
      totalPcs: res.totalPcs ?? totalPcs,
      totalHarga: res.totalHarga ?? totalHarga,
    };

    saveReceipt(receipt);
    clearCart();
    navigate(`/pesanan/${encodeURIComponent(res.orderId)}`, {
      replace: true,
      state: { receipt },
    });
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/pesan"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-sarrada-muted hover:text-sarrada-black"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Halaman Pesan</span>
        </Link>
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center rounded-full border border-sarrada-black px-4 text-xs font-semibold text-sarrada-black hover:bg-sarrada-black hover:text-white"
        >
          Tambah Motif Lain
        </Link>
      </div>

      <div className="mb-8 border-b border-sarrada-border pb-5">
        <p className="text-xs font-bold uppercase tracking-widest text-sarrada-muted">
          Langkah Terakhir
        </p>
        <h1 className="mt-1 font-display text-2xl font-extrabold uppercase text-sarrada-black sm:text-3xl">
          Konfirmasi Pre-Order
        </h1>
      </div>

      <div className="space-y-6">
        {/* Progress Kuota Akun */}
        <section className="rounded-2xl border border-sarrada-border bg-white p-5">
          <QuotaBar usedPcs={combinedUsedPcs} />
          {serverUsedPcs > 0 && (
            <p className="mt-2 text-xs text-sarrada-muted">
              Termasuk {serverUsedPcs} pcs pesanan aktif sebelumnya untuk nomor ini.
            </p>
          )}
        </section>

        {/* Data Pembeli (diisi saat memesan, disimpan otomatis di localStorage) */}
        <section className="rounded-2xl border border-sarrada-border bg-white p-5 space-y-4">
          <h2 className="border-b border-sarrada-border pb-3 font-display text-sm font-extrabold uppercase text-sarrada-black">
            Data Pembeli
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="confirm-nama"
                className="block text-xs font-bold uppercase tracking-wider text-sarrada-black"
              >
                Nama Lengkap <span className="text-sarrada-danger">*Wajib</span>
              </label>
              <input
                id="confirm-nama"
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                className="min-h-[44px] w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-sarrada-black focus:border-sarrada-black focus:outline-none"
              />
              {formErrors.nama && (
                <p className="text-xs font-medium text-sarrada-danger">{formErrors.nama}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="confirm-hp"
                className="block text-xs font-bold uppercase tracking-wider text-sarrada-black"
              >
                Nomor WhatsApp <span className="text-sarrada-danger">*Wajib</span>
              </label>
              <input
                id="confirm-hp"
                type="tel"
                inputMode="numeric"
                value={noHp}
                onChange={(e) => setNoHp(e.target.value.replace(/\D/g, ''))}
                placeholder="081234567890"
                className="min-h-[44px] w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-sarrada-black focus:border-sarrada-black focus:outline-none"
              />
              {formErrors.noHp && (
                <p className="text-xs font-medium text-sarrada-danger">{formErrors.noHp}</p>
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="confirm-email"
                className="block text-xs font-bold uppercase tracking-wider text-sarrada-black"
              >
                Email <span className="font-normal text-sarrada-muted">(Opsional)</span>
              </label>
              <input
                id="confirm-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="min-h-[44px] w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-sarrada-black focus:border-sarrada-black focus:outline-none"
              />
              {formErrors.email && (
                <p className="text-xs font-medium text-sarrada-danger">{formErrors.email}</p>
              )}
            </div>
          </div>
        </section>

        {/* Daftar Motif dalam Keranjang */}
        <section className="space-y-4 rounded-2xl border border-sarrada-border bg-white p-5">
          <div className="flex items-center justify-between border-b border-sarrada-border pb-3">
            <h2 className="font-display text-sm font-extrabold uppercase text-sarrada-black">
              Rincian {NAMA_PRODUK} ({totalPcs} pcs)
            </h2>
            <span className="font-display text-base font-extrabold text-sarrada-black">
              {formatRupiah(totalHarga)}
            </span>
          </div>

          {items.length === 0 ? (
            <div className="space-y-3 py-8 text-center">
              <p className="text-sm text-sarrada-muted">Keranjang pesanan Anda kosong.</p>
              <Link
                to="/"
                className="inline-flex min-h-[44px] items-center rounded-full bg-sarrada-black px-6 text-xs font-semibold text-white"
              >
                Pilih Motif Sekarang
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item, idx) => {
                const isEditing = editingMotifId === item.motifId;
                return (
                  <li
                    key={item.motifId}
                    className="space-y-3 rounded-xl bg-sarrada-gray p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-sm font-bold text-sarrada-black">
                          {idx + 1}. {item.motifNama}
                        </p>
                        <p className="text-xs text-neutral-700">
                          {formatMotifSizes(item.ukuran)} ({item.jumlah} pcs) &bull;{' '}
                          {formatRupiah(item.jumlah * HARGA_SATUAN)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {!isEditing && (
                          <button
                            type="button"
                            onClick={() => startEditing(item)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-sarrada-border bg-white px-3 text-xs font-semibold text-sarrada-black"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeItem(item.motifId)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-sarrada-border bg-white px-3 text-xs font-semibold text-sarrada-danger"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>

                    {isEditing && (
                      <div className="space-y-2 rounded-lg border border-sarrada-border bg-white p-3">
                        {DAFTAR_UKURAN.map((sz) => {
                          const otherQty = totalPcs - item.jumlah;
                          const editTotal = DAFTAR_UKURAN.reduce(
                            (s, u) => s + (editSizes[u] || 0),
                            0
                          );
                          return (
                            <div
                              key={sz}
                              className="flex items-center justify-between text-xs"
                            >
                              <span className="font-semibold">Ukuran {sz}</span>
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  aria-label={`Kurangi ${item.motifNama} ukuran ${sz}`}
                                  onClick={() =>
                                    setEditSizes((prev) => ({
                                      ...prev,
                                      [sz]: Math.max(0, (prev[sz] || 0) - 1),
                                    }))
                                  }
                                  className="min-h-[36px] min-w-[36px] rounded-full border border-neutral-300 font-bold"
                                >
                                  -
                                </button>
                                <span className="w-5 text-center font-bold">
                                  {editSizes[sz] || 0}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Tambah ${item.motifNama} ukuran ${sz}`}
                                  disabled={otherQty + editTotal >= MAX_ORDER_PCS}
                                  onClick={() =>
                                    setEditSizes((prev) => ({
                                      ...prev,
                                      [sz]: (prev[sz] || 0) + 1,
                                    }))
                                  }
                                  className="min-h-[36px] min-w-[36px] rounded-full border border-neutral-300 font-bold disabled:opacity-35"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => saveEditing(item.motifId)}
                          className="min-h-[44px] w-full rounded-full bg-sarrada-black py-2 text-xs font-semibold text-white"
                        >
                          Simpan Perubahan
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {/* Catatan Keseluruhan */}
          <div className="space-y-1.5 border-t border-sarrada-border pt-4">
            <label
              htmlFor="catatan-konfirmasi"
              className="block text-xs font-bold uppercase tracking-wider text-sarrada-black"
            >
              Catatan Pesanan (Opsional)
            </label>
            <input
              id="catatan-konfirmasi"
              type="text"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Contoh: Mohon bungkus rapi"
              className="min-h-[44px] w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-sarrada-black focus:border-sarrada-black focus:outline-none"
            />
          </div>

          <div className="flex items-baseline justify-between border-t border-sarrada-border pt-4">
            <span className="text-xs text-sarrada-muted">
              Harga ({formatRupiah(HARGA_SATUAN)} &times; {totalPcs})
            </span>
            <span className="font-display text-xl font-extrabold text-sarrada-black">
              {formatRupiah(totalHarga)}
            </span>
          </div>
        </section>

        {/* Info Pre-Order & Peringatan Keunikan Motif */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1 rounded-xl border border-sarrada-border bg-sarrada-gray p-4 text-xs">
            <p className="font-bold uppercase text-sarrada-black">Info Pre-Order</p>
            <p className="text-neutral-700">Estimasi pengerjaan: {PO_ESTIMASI_PENGERJAAN}</p>
            <p className="text-neutral-700">Batas tutup PO: {PO_TANGGAL_TUTUP}</p>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl border border-sarrada-border bg-sarrada-gray p-4 text-xs">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-sarrada-black" aria-hidden="true" />
            <p className="leading-relaxed text-neutral-800">
              Karena teknik tie-dye, motif tiap baju unik dan tidak bisa 100% sama dengan foto.
            </p>
          </div>
        </div>

        {/* Error API / jaringan dengan tombol coba lagi */}
        {apiError && (
          <div
            role="alert"
            className="space-y-3 rounded-xl border border-sarrada-danger bg-sarrada-danger/5 p-4 text-xs sm:text-sm"
          >
            <p className="font-semibold text-sarrada-danger">{apiError}</p>
            <button
              type="button"
              onClick={handleConfirmAndSubmit}
              disabled={submitting}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-sarrada-black bg-white px-4 text-xs font-semibold text-sarrada-black"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Coba Lagi</span>
            </button>
          </div>
        )}

        {isOverLimit && (
          <p className="text-sm font-semibold text-sarrada-danger">
            Total pesanan (aktif + keranjang) melebihi batas maksimal per akun ({MAX_ORDER_PCS} pcs).
          </p>
        )}

        {!poOpen && (
          <p className="text-sm font-semibold text-sarrada-danger">
            Pre-Order sedang ditutup. Tombol pencatatan pesanan dinonaktifkan.
          </p>
        )}

        {/* Tombol Utama Catat Pesanan ke Server lalu Buka Struk */}
        <button
          type="button"
          onClick={handleConfirmAndSubmit}
          disabled={!canSubmit}
          className={`inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full py-4 text-sm font-semibold transition-opacity ${
            canSubmit
              ? 'bg-sarrada-black text-white hover:opacity-85'
              : 'cursor-not-allowed bg-neutral-200 text-neutral-500'
          }`}
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>
            {submitting ? 'Mencatat Pesanan...' : 'Buat Pesanan & Lanjut ke WhatsApp'}
          </span>
        </button>
      </div>
    </div>
  );
}
