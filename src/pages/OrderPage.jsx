// Halaman Pemesanan Satu Layar (/pesan) — tanpa wajib membuat akun sebelum memilih
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, Minus, Pencil, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import motifsData from '../data/motifs.json';
import colorsData from '../data/colors.json';
import {
  DAFTAR_UKURAN,
  HARGA_SATUAN,
  MAX_ORDER_PCS,
  NAMA_PRODUK,
  PO_TANGGAL_TUTUP,
} from '../config';
import { useAccount, validateAccountInput } from '../context/AccountContext';
import { createEmptySizeMap, useCart } from '../context/CartContext';
import { formatMotifSizes } from '../utils/buildWhatsAppMessage';
import { formatRupiah } from '../utils/formatRupiah';
import { getPoScheduleState } from '../utils/poStatus';
import QuotaBar from '../components/QuotaBar';

const COLOR_HEX_MAP = Object.fromEntries(colorsData.map((c) => [c.nama, c.hex]));

export default function OrderPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const motifParam = searchParams.get('motif');

  const { account, saveAccount } = useAccount();
  const {
    items,
    catatan,
    totalPcs,
    totalHarga,
    remainingQuota,
    storageError,
    addToCart,
    updateItemSizes,
    removeItem,
    setCatatan,
  } = useCart();

  const lockedMotif = motifsData.find(
    (m) => m.id === motifParam && m.status !== 'habis' && m.stok_tersisa !== 0
  );
  const hasLockedMotif = Boolean(lockedMotif);

  const firstAvailable =
    lockedMotif ||
    motifsData.find((m) => m.status !== 'habis' && m.stok_tersisa !== 0) ||
    motifsData[0];

  const [selectedMotifId, setSelectedMotifId] = useState(firstAvailable.id);
  const [sizeCounts, setSizeCounts] = useState(createEmptySizeMap);
  const [toastMsg, setToastMsg] = useState('');
  const [limitError, setLimitError] = useState('');
  const [editingMotifId, setEditingMotifId] = useState(null);
  const [editSizes, setEditSizes] = useState(createEmptySizeMap);

  // Input data pembeli langsung di panel pesanan (diisi otomatis bila sudah tersimpan di localStorage)
  const [nama, setNama] = useState(account?.nama || '');
  const [noHp, setNoHp] = useState(account?.noHp || '');
  const [accountErrors, setAccountErrors] = useState({});

  useEffect(() => {
    if (lockedMotif) {
      setSelectedMotifId(lockedMotif.id);
    }
  }, [lockedMotif]);

  const selectedMotif =
    lockedMotif ||
    motifsData.find((m) => m.id === selectedMotifId) ||
    firstAvailable;
  const selectedName = selectedMotif.nama_tampil || selectedMotif.nama;

  const stepperTotal = DAFTAR_UKURAN.reduce(
    (sum, sz) => sum + (sizeCounts[sz] || 0),
    0
  );
  const poBuka = getPoScheduleState().isOpen;

  useEffect(() => {
    if (!toastMsg) return undefined;
    const timer = window.setTimeout(() => setToastMsg(''), 2200);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  const handleStepperChange = (size, delta) => {
    setLimitError('');
    setSizeCounts((prev) => {
      const current = prev[size] || 0;
      if (delta > 0 && stepperTotal >= remainingQuota) {
        setLimitError(
          `Maksimal pesanan 1 akun adalah ${MAX_ORDER_PCS} pcs. Sisa kuota di keranjang: ${remainingQuota} pcs.`
        );
        return prev;
      }
      return {
        ...prev,
        [size]: Math.max(0, current + delta),
      };
    });
  };

  const handleAddToOrder = () => {
    if (!poBuka || selectedMotif.status === 'habis' || stepperTotal < 1) return;
    const res = addToCart(selectedMotif, sizeCounts);
    if (!res.ok) {
      setLimitError(res.error || 'Melebihi batas maksimal pesanan.');
      return;
    }
    setLimitError('');
    setSizeCounts(createEmptySizeMap());
    setToastMsg('Ditambahkan');
  };

  const startEditingItem = (item) => {
    setLimitError('');
    setEditingMotifId(item.motifId);
    setEditSizes({ ...item.ukuran });
  };

  const saveEditingItem = (motifId) => {
    const res = updateItemSizes(motifId, editSizes);
    if (!res.ok) {
      setLimitError(res.error || 'Melebihi batas maksimal pesanan.');
      return;
    }
    setLimitError('');
    setEditingMotifId(null);
  };

  const handleProceedCheckout = () => {
    if (totalPcs === 0 || !poBuka) return;
    // Jika pengguna sudah mengisi nama atau nomor HP, validasi dan simpan sebelum lanjut
    if (nama.trim() || noHp.trim()) {
      const errs = validateAccountInput({
        nama,
        noHp,
        email: account?.email || '',
      });
      setAccountErrors(errs);
      if (Object.keys(errs).length > 0) return;
      saveAccount({ nama, noHp, email: account?.email || '' });
    }
    navigate('/konfirmasi');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-36 sm:px-6 lg:px-8 lg:pb-12">
      {/* Toast notifikasi singkat */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 top-20 z-50 inline-flex items-center gap-2 rounded-full bg-sarrada-black px-5 py-2.5 text-xs font-semibold text-white shadow-lg"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          <span>{toastMsg}</span>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to={hasLockedMotif ? `/motif/${selectedMotif.id}` : '/'}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-sarrada-muted hover:text-sarrada-black"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{hasLockedMotif ? `Kembali ke ${selectedName}` : 'Kembali ke Beranda'}</span>
        </Link>

        <div className="text-xs text-sarrada-muted">
          Pre-Order tutup:{' '}
          <span className="font-semibold text-sarrada-black">{PO_TANGGAL_TUTUP}</span>
        </div>
      </div>

      {/* Header Halaman */}
      <div className="mb-8 flex flex-col justify-between gap-3 border-b border-sarrada-border pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-sarrada-muted">
            {NAMA_PRODUK} &bull; {formatRupiah(HARGA_SATUAN)} / pcs
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold uppercase text-sarrada-black sm:text-3xl">
            Pesan Pre-Order
          </h1>
        </div>
        <p className="rounded-full bg-sarrada-gray px-3.5 py-1.5 text-xs font-semibold text-sarrada-black">
          Batas 1 akun: maks. {MAX_ORDER_PCS} pcs (&lt; 20 pcs)
        </p>
      </div>

      {!poBuka && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-sarrada-danger bg-sarrada-danger/5 p-4 text-sm font-semibold text-sarrada-danger"
        >
          Pre-Order saat ini sedang ditutup. Tombol tambah pesanan dinonaktifkan.
        </div>
      )}

      {(storageError || limitError) && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-sarrada-danger bg-sarrada-danger/5 p-3.5 text-xs font-semibold text-sarrada-danger sm:text-sm"
        >
          {limitError || storageError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        {/* Kolom Kiri (7 col): Motif + Stepper Ukuran + Tambah ke Pesanan */}
        <div className="space-y-8 lg:col-span-7">
          {hasLockedMotif ? (
            <section
              aria-label="Motif Dipilih"
              className="flex items-center justify-between gap-4 rounded-2xl border border-sarrada-border bg-sarrada-gray p-4"
            >
              <div className="flex items-center gap-4">
                <img
                  src={selectedMotif.foto_flat}
                  alt={selectedName}
                  className="h-20 w-16 rounded-xl bg-white object-cover"
                />
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-sarrada-muted">
                    Motif Dipilih
                  </p>
                  <p className="font-display text-base font-extrabold text-sarrada-black">
                    {selectedName}
                  </p>
                  <div className="flex items-center gap-1.5">
                    {selectedMotif.warna.map((w) => (
                      <span
                        key={w}
                        title={w}
                        className="h-3.5 w-3.5 rounded-full border border-neutral-300"
                        style={{ backgroundColor: COLOR_HEX_MAP[w] || '#111111' }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <Link
                to="/#katalog-motif"
                className="inline-flex min-h-[44px] shrink-0 items-center text-xs font-semibold text-sarrada-black underline underline-offset-4"
              >
                Ganti Motif
              </Link>
            </section>
          ) : (
            <section className="space-y-3" aria-label="Pilih Motif">
              <p className="text-xs font-bold uppercase tracking-wider text-sarrada-black">
                1. Pilih Motif
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {motifsData.map((motif) => {
                  const mName = motif.nama_tampil || motif.nama;
                  const habis = motif.status === 'habis' || motif.stok_tersisa === 0;
                  const aktif = selectedMotif.id === motif.id && !habis;
                  return (
                    <button
                      key={motif.id}
                      type="button"
                      disabled={habis}
                      onClick={() => setSelectedMotifId(motif.id)}
                      className={`flex flex-col overflow-hidden rounded-xl bg-sarrada-gray text-left transition-colors ${
                        habis
                          ? 'cursor-not-allowed opacity-45'
                          : aktif
                          ? 'border-2 border-sarrada-black bg-white'
                          : 'border border-sarrada-border hover:border-sarrada-black'
                      }`}
                    >
                      <div className="relative aspect-[4/5] w-full overflow-hidden bg-sarrada-gray">
                        <img
                          src={motif.foto_flat}
                          alt={mName}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="p-3 space-y-1.5">
                        <div className="flex items-center gap-1">
                          {motif.warna.map((w) => (
                            <span
                              key={w}
                              title={w}
                              className="h-3 w-3 rounded-full border border-neutral-300"
                              style={{ backgroundColor: COLOR_HEX_MAP[w] || '#111111' }}
                            />
                          ))}
                        </div>
                        <p className="font-display text-sm font-bold text-sarrada-black">
                          {mName}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Stepper Ukuran: S, M, L, XL, XXL */}
          <section
            className={`space-y-3 ${hasLockedMotif ? '' : 'border-t border-sarrada-border pt-6'}`}
            aria-label="Pilih Jumlah per Ukuran"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-sarrada-black">
                Atur Jumlah Ukuran — {selectedName}
              </p>
              <span className="text-xs font-semibold text-sarrada-muted">
                Dipilih: <strong className="text-sarrada-black">{stepperTotal} pcs</strong>{' '}
                (Sisa: {Math.max(0, remainingQuota - stepperTotal)} pcs)
              </span>
            </div>

            <div className="divide-y divide-sarrada-border rounded-2xl border border-sarrada-border bg-white">
              {DAFTAR_UKURAN.map((sz) => {
                const qty = sizeCounts[sz] || 0;
                const disablePlus = stepperTotal >= remainingQuota;
                return (
                  <div
                    key={sz}
                    className="flex items-center justify-between px-4 py-2.5"
                  >
                    <span className="font-display text-sm font-bold text-sarrada-black">
                      Ukuran {sz}
                    </span>

                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStepperChange(sz, -1)}
                        disabled={qty === 0}
                        aria-label={`Kurangi ukuran ${sz}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-neutral-300 text-sarrada-black transition-colors hover:border-sarrada-black disabled:opacity-35"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="w-8 text-center text-sm font-bold">{qty}</span>
                      <button
                        type="button"
                        onClick={() => handleStepperChange(sz, 1)}
                        disabled={disablePlus}
                        aria-label={`Tambah ukuran ${sz}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-neutral-300 text-sarrada-black transition-colors hover:border-sarrada-black disabled:opacity-35"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Tombol Tambah ke Pesanan */}
          <button
            type="button"
            onClick={handleAddToOrder}
            disabled={!poBuka || selectedMotif.status === 'habis' || stepperTotal < 1}
            className={`min-h-[48px] w-full rounded-full py-4 text-sm font-semibold transition-opacity ${
              poBuka && selectedMotif.status !== 'habis' && stepperTotal >= 1
                ? 'bg-sarrada-black text-white hover:opacity-85'
                : 'cursor-not-allowed bg-neutral-200 text-neutral-500'
            }`}
          >
            {stepperTotal >= 1
              ? `Tambah ke Pesanan (${stepperTotal} pcs)`
              : 'Pilih Minimal 1 Ukuran'}
          </button>
        </div>

        {/* Kolom Kanan (5 col): Panel Pesanan Saya + Progress Kuota + Data Pembeli + Checkout */}
        <aside className="lg:sticky lg:top-20 lg:col-span-5" aria-label="Pesanan Saya">
          <div className="space-y-5 rounded-2xl border border-sarrada-border bg-white p-5 sm:p-6">
            <div className="space-y-3 border-b border-sarrada-border pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4 text-sarrada-black" aria-hidden="true" />
                  <h2 className="font-display text-sm font-extrabold uppercase tracking-wide text-sarrada-black">
                    Pesanan Saya
                  </h2>
                </div>
                <span className="text-xs font-bold text-sarrada-black">{totalPcs} pcs</span>
              </div>
              <QuotaBar usedPcs={totalPcs} />
            </div>

            {items.length === 0 ? (
              <p className="py-5 text-center text-xs text-sarrada-muted">
                Belum ada motif di pesanan. Atur jumlah ukuran lalu tekan Tambah ke Pesanan.
              </p>
            ) : (
              <ul className="space-y-3">
                {items.map((item) => {
                  const isEditing = editingMotifId === item.motifId;
                  const otherQty = totalPcs - item.jumlah;
                  const editTotal = DAFTAR_UKURAN.reduce(
                    (s, sz) => s + (editSizes[sz] || 0),
                    0
                  );
                  return (
                    <li
                      key={item.motifId}
                      className="rounded-xl bg-sarrada-gray p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-display text-sm font-bold text-sarrada-black">
                            {item.motifNama}
                          </p>
                          <p className="text-xs text-neutral-700">
                            {formatMotifSizes(item.ukuran)} ({item.jumlah} pcs)
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {!isEditing && (
                            <button
                              type="button"
                              onClick={() => startEditingItem(item)}
                              aria-label={`Edit ${item.motifNama}`}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-sarrada-black border border-sarrada-border hover:border-sarrada-black"
                            >
                              <Pencil className="h-3 w-3" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeItem(item.motifId)}
                            aria-label={`Hapus ${item.motifNama}`}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-sarrada-danger border border-sarrada-border hover:border-sarrada-danger"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>

                      {isEditing && (
                        <div className="space-y-2 rounded-lg bg-white p-3 border border-sarrada-border">
                          {DAFTAR_UKURAN.map((sz) => (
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
                                  className="min-h-[36px] min-w-[36px] rounded-full border border-neutral-300 text-center font-bold"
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
                                  className="min-h-[36px] min-w-[36px] rounded-full border border-neutral-300 text-center font-bold disabled:opacity-35"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() => saveEditingItem(item.motifId)}
                            className="mt-2 min-h-[44px] w-full rounded-full bg-sarrada-black py-2 text-xs font-semibold text-white"
                          >
                            Simpan Ukuran
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Data pembeli ringkas di panel pesanan (otomatis terisi dari localStorage) */}
            <div className="space-y-3 border-t border-sarrada-border pt-4">
              <div className="space-y-1">
                <label
                  htmlFor="order-nama"
                  className="block text-xs font-bold uppercase tracking-wider text-sarrada-black"
                >
                  Nama Pembeli
                </label>
                <input
                  id="order-nama"
                  type="text"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Nama lengkap Anda"
                  className="min-h-[44px] w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-sarrada-black focus:border-sarrada-black focus:outline-none"
                />
                {accountErrors.nama && (
                  <p className="text-xs font-medium text-sarrada-danger">{accountErrors.nama}</p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="order-hp"
                  className="block text-xs font-bold uppercase tracking-wider text-sarrada-black"
                >
                  Nomor WhatsApp
                </label>
                <input
                  id="order-hp"
                  type="tel"
                  inputMode="numeric"
                  value={noHp}
                  onChange={(e) => setNoHp(e.target.value.replace(/\D/g, ''))}
                  placeholder="081234567890"
                  className="min-h-[44px] w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-sarrada-black focus:border-sarrada-black focus:outline-none"
                />
                {accountErrors.noHp && (
                  <p className="text-xs font-medium text-sarrada-danger">{accountErrors.noHp}</p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="catatan-pesanan"
                  className="block text-xs font-bold uppercase tracking-wider text-sarrada-black"
                >
                  Catatan Pesanan (Opsional)
                </label>
                <input
                  id="catatan-pesanan"
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Contoh: Mohon bungkus rapi"
                  className="min-h-[44px] w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm text-sarrada-black focus:border-sarrada-black focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-baseline justify-between border-t border-sarrada-border pt-4">
              <span className="text-xs text-sarrada-muted">
                Total ({totalPcs} pcs)
              </span>
              <span className="font-display text-xl font-extrabold text-sarrada-black">
                {formatRupiah(totalHarga)}
              </span>
            </div>

            <button
              type="button"
              disabled={totalPcs === 0 || !poBuka}
              onClick={handleProceedCheckout}
              className={`hidden min-h-[48px] w-full rounded-full py-3.5 text-sm font-semibold transition-opacity lg:block ${
                totalPcs > 0 && poBuka
                  ? 'bg-sarrada-black text-white hover:opacity-85'
                  : 'cursor-not-allowed bg-neutral-200 text-neutral-500'
              }`}
            >
              Checkout
            </button>
          </div>
        </aside>
      </div>

      {/* Bar Sticky Mobile dengan Progress Kuota */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-sarrada-border bg-white px-4 py-3 lg:hidden">
        <div className="mx-auto max-w-6xl space-y-2">
          <QuotaBar usedPcs={totalPcs} compact />
          <div className="flex items-center justify-between gap-3">
            <p className="font-display text-base font-extrabold text-sarrada-black">
              {formatRupiah(totalHarga)}
            </p>
            <button
              type="button"
              disabled={totalPcs === 0 || !poBuka}
              onClick={handleProceedCheckout}
              className={`min-h-[44px] rounded-full px-6 py-2.5 text-sm font-semibold ${
                totalPcs > 0 && poBuka
                  ? 'bg-sarrada-black text-white'
                  : 'cursor-not-allowed bg-neutral-200 text-neutral-500'
              }`}
            >
              Checkout
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
