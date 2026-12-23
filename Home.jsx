// Beranda SARRADA sesuai UI/UX contoh:
// Hero dengan aura conic berputar, Koleksi 5 motif, Picker 2 kolom dengan stepper S-XXL & QuotaBar,
// Cara pesan 4 langkah, Panduan ukuran, Floating Dock Bar, dan Slide-over Sheet Akun/Riwayat/Pesanan
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import motifsData from '../data/motifs.js';
import colorsData from '../data/colors.json';
import {
  DAFTAR_UKURAN,
  HARGA_SATUAN,
  MAX_ORDER_PCS,
  PO_ESTIMASI_PENGERJAAN,
  PO_TANGGAL_TUTUP,
  TABEL_UKURAN,
} from '../config';
import { useAccount, validateAccountInput } from '../context/AccountContext';
import { createEmptySizeMap, saveReceipt, useCart } from '../context/CartContext';
import { buildWhatsAppUrl, formatMotifSizes } from '../utils/buildWhatsAppMessage';
import { formatRupiah } from '../utils/formatRupiah';
import { getPoScheduleState } from '../utils/poStatus';
import { getLocalOrders, submitOrder } from '../services/orderApi';

const COLOR_HEX_MAP = Object.fromEntries(colorsData.map((c) => [c.nama, c.hex]));

const BANNER_SLIDES = [
  {
    src: `${import.meta.env.BASE_URL}images/banner/banner-1.jpg`,
    alt: 'Kegiatan HUT Sekolah Persada bersama seluruh siswa',
  },
  {
    src: `${import.meta.env.BASE_URL}images/banner/banner-2.jpg`,
    alt: 'Kebersamaan siswa Sekolah Persada di acara sekolah',
  },
  {
    src: `${import.meta.env.BASE_URL}images/banner/banner-3.jpg`,
    alt: 'Kegiatan bersama siswa Sekolah Persada di aula',
  },
];

export default function Home({ mode = 'home', sheet, onOpenSheet, onCloseSheet }) {
  const { account, saveAccount, logout } = useAccount();
  const {
    items,
    totalPcs,
    totalHarga,
    remainingQuota,
    addToCart,
    updateItemSizes,
    removeItem,
    clearCart,
  } = useCart();

  const [selectedId, setSelectedId] = useState(motifsData[0]?.id || 'motif-1');
  const [formState, setFormState] = useState({ nama: '', hp: '', email: '' });
  const [sheetError, setSheetError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [doneOrder, setDoneOrder] = useState(null);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [photoViewIndex, setPhotoViewIndex] = useState(0);
  const [isLanjutVisible, setIsLanjutVisible] = useState(false);
  const lanjutBtnRef = useRef(null);

  useEffect(() => {
    if (mode !== 'koleksi') {
      setIsLanjutVisible(false);
      return undefined;
    }
    const el = lanjutBtnRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setIsLanjutVisible(entry.isIntersecting),
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [mode, selectedId, totalPcs]);

  useEffect(() => {
    setPhotoViewIndex(0);
  }, [selectedId]);

  useEffect(() => {
    if (mode !== 'koleksi') return undefined;
    const m = motifsData.find((item) => item.id === selectedId) || motifsData[0];
    const totalViews =
      2 + (m.foto_model ? 1 : 0) + (m.foto_model_belakang ? 1 : 0) + (m.foto_detail ? 1 : 0);
    const t = window.setInterval(() => {
      setPhotoViewIndex((prev) => (prev + 1) % totalViews);
    }, 4000);
    return () => window.clearInterval(t);
  }, [mode, selectedId]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % BANNER_SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  // Tampilkan notifikasi pop-up Cara Pesan otomatis saat pertama kali membuka web
  useEffect(() => {
    try {
      const seen = sessionStorage.getItem('sarrada_cara_seen');
      if (!seen && mode === 'home') {
        sessionStorage.setItem('sarrada_cara_seen', '1');
        onOpenSheet('cara');
      }
    } catch {
      // Abaikan jika sessionStorage dibatasi
    }
  }, [mode, onOpenSheet]);

  const poState = getPoScheduleState();
  const poBuka = poState.isOpen;

  const activeMotif = motifsData.find((m) => m.id === selectedId) || motifsData[0];
  const activeName = activeMotif.nama_tampil || activeMotif.nama;
  const activeViews = [
    { label: 'Depan', src: activeMotif.foto_flat, alt: `${activeName} tampak depan`, pos: 'object-center' },
    {
      label: 'Belakang',
      src: activeMotif.foto_belakang || activeMotif.foto_flat,
      alt: `${activeName} tampak belakang`,
      pos: 'object-center',
    },
    { label: 'Model Depan', src: activeMotif.foto_model, alt: `${activeName} dipakai model tampak depan`, pos: 'object-top' },
    ...(activeMotif.foto_model_belakang
      ? [
          {
            label: 'Model Belakang',
            src: activeMotif.foto_model_belakang,
            alt: `${activeName} dipakai model tampak belakang`,
            pos: 'object-top',
          },
        ]
      : []),
    ...(activeMotif.foto_detail
      ? [
          {
            label: 'Detail Bahan',
            src: activeMotif.foto_detail,
            alt: `Detail bahan ${activeName}`,
            pos: 'object-center',
          },
        ]
      : []),
  ];
  const currentView = activeViews[photoViewIndex % activeViews.length];
  const activeCartItem = items.find((i) => i.motifId === activeMotif.id);
  const activeSizes = activeCartItem ? activeCartItem.ukuran : createEmptySizeMap();

  useEffect(() => {
    if (sheet === 'akun') {
      setSheetError('');
      setFormState({
        nama: account?.nama || '',
        hp: account?.noHp || '',
        email: account?.email || '',
      });
    } else if (sheet) {
      setSheetError('');
    }
  }, [sheet, account]);

  const handleSizeDelta = (size, delta) => {
    if (!poBuka) return;
    const currentSizes = { ...activeSizes };
    const currentVal = currentSizes[size] || 0;
    const nextVal = Math.max(0, currentVal + delta);
    if (nextVal === currentVal) return;

    if (delta > 0 && remainingQuota < 1) return;

    if (activeCartItem) {
      currentSizes[size] = nextVal;
      updateItemSizes(activeMotif.id, currentSizes);
    } else if (delta > 0) {
      const addMap = createEmptySizeMap();
      addMap[size] = 1;
      addToCart(activeMotif, addMap);
    }
  };

  const handleSaveAccount = (e) => {
    e.preventDefault();
    const errs = validateAccountInput({
      nama: formState.nama,
      noHp: formState.hp,
      email: formState.email,
    });
    const firstErr = Object.values(errs)[0];
    if (firstErr) {
      setSheetError(firstErr);
      return;
    }
    saveAccount({
      nama: formState.nama,
      noHp: formState.hp,
      email: formState.email,
    });
    setSheetError('');
    if (totalPcs > 0) {
      onOpenSheet('cart');
    } else {
      onCloseSheet();
    }
  };

  const handleLogout = () => {
    clearCart();
    logout();
    setFormState({ nama: '', hp: '', email: '' });
    onCloseSheet();
  };

  const handleSubmitOrder = async () => {
    setSheetError('');
    if (!account) {
      onOpenSheet('akun');
      return;
    }
    if (!poBuka) {
      setSheetError('Pre-Order sedang ditutup.');
      return;
    }
    if (totalPcs < 1) {
      setSheetError('Pilih minimal 1 ukuran terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    const res = await submitOrder({ account, items, catatan: '' });
    setSubmitting(false);

    if (!res.ok) {
      setSheetError(res.error || 'Gagal mencatat pesanan.');
      return;
    }

    const receipt = {
      orderId: res.orderId,
      status: res.status || 'Menunggu WA',
      createdAt: new Date().toISOString(),
      account,
      items: items.map((i) => ({ ...i })),
      catatan: '',
      totalPcs: res.totalPcs ?? totalPcs,
      totalHarga: res.totalHarga ?? totalHarga,
      remainingQuota: res.remainingQuota,
    };

    saveReceipt(receipt);
    setDoneOrder(receipt);
    clearCart();
  };

  const handleFinishDone = () => {
    setDoneOrder(null);
    onCloseSheet();
  };

  const handleEditFromSheet = (motifId) => {
    setSelectedId(motifId);
    onCloseSheet();
    window.setTimeout(() => {
      document.getElementById('pilih')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const progressPct = Math.min(100, (totalPcs / MAX_ORDER_PCS) * 100);
  const isFull = remainingQuota < 1;

  const myOrders = account
    ? getLocalOrders()
        .filter((o) => o.noHp === account.noHp)
        .slice()
        .reverse()
    : [];

  const myUsedPcs = myOrders
    .filter((o) => o.status !== 'Dibatalkan')
    .reduce((sum, o) => sum + (o.totalPcs || 0), 0);

  return (
    <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-14">
      {mode === 'home' && (
        <>
          {/* Hero dengan tata letak teks & banner otomatis kegiatan sekolah */}
          <section className="grid items-center gap-8 pb-10 pt-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12 lg:pt-14">
            <div>
              <h1 className="font-display text-[40px] font-semibold leading-[1.02] tracking-[-0.03em] text-[#141414] sm:text-[56px] lg:text-[68px]">
                Tie-dye,
                <br />
                gayamu sendiri.
              </h1>
              <p className="mt-4 max-w-[44ch] text-[16px] leading-relaxed text-sarrada-muted sm:text-[18px]">
                Bukan sekadar kaos — SARRADA menghadirkan 3 motif tie-dye celup tangan dengan corak yang tak pernah kembar di setiap helainya. Saatnya pakai warna yang benar-benar jadi ciri khasmu.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/koleksi"
                  className="rounded-full bg-[#141414] px-8 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.02] hover:shadow-md active:scale-[0.98]"
                >
                  Pre-order
                </Link>
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                <span className="rounded-full bg-sarrada-gray px-3.5 py-1.5 text-xs font-medium text-[#141414] sm:text-sm">
                  PO dibuka 7–20 Januari 2027
                </span>
                <span className="rounded-full bg-sarrada-gray px-3.5 py-1.5 text-xs text-sarrada-muted sm:text-sm">
                  Selesai ±{PO_ESTIMASI_PENGERJAAN}
                </span>
                <span className="rounded-full bg-sarrada-gray px-3.5 py-1.5 text-xs text-sarrada-muted sm:text-sm">
                  Maks. {MAX_ORDER_PCS} pcs per akun
                </span>
              </div>
            </div>

            {/* Banner otomatis kegiatan Sekolah Persada */}
            <div
              className="group relative aspect-[4/3] w-full overflow-hidden rounded-[24px] bg-sarrada-gray transition-transform duration-300 hover:shadow-lg sm:aspect-[16/10]"
              aria-label="Galeri Kegiatan Sekolah Persada"
            >
              {BANNER_SLIDES.map((slide, idx) => (
                <img
                  key={slide.src}
                  src={slide.src}
                  alt={slide.alt}
                  className={`absolute inset-0 h-full w-full object-cover object-center transition-all duration-700 group-hover:scale-[1.03] ${
                    idx === bannerIndex ? 'opacity-100' : 'pointer-events-none opacity-0'
                  }`}
                />
              ))}
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-gradient-to-t from-black/45 to-transparent pb-4 pt-10">
                {BANNER_SLIDES.map((slide, idx) => (
                  <button
                    key={slide.src}
                    type="button"
                    onClick={() => setBannerIndex(idx)}
                    aria-label={`Tampilkan banner ${idx + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      idx === bannerIndex ? 'w-7 bg-white' : 'w-2 bg-white/60 hover:bg-white/90'
                    }`}
                  />
                ))}
              </div>
            </div>
          </section>
        </>
      )}

      {mode === 'koleksi' && (
        <>
      {/* Panduan ukuran ringkas di atas koleksi */}
      <section id="ukuran" className="pb-4 pt-8">
        <div className="rounded-2xl border border-sarrada-border bg-sarrada-gray/60 p-4">
          <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[#141414]">
              Panduan ukuran
            </h2>
            <p className="text-xs text-sarrada-muted">
              Ukuran unisex · bandingkan dengan kaos favoritmu
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse whitespace-nowrap text-left text-xs">
              <thead>
                <tr className="text-sarrada-muted">
                  <th className="border-b border-sarrada-border px-2.5 py-1.5 font-semibold">Ukuran</th>
                  <th className="border-b border-sarrada-border px-2.5 py-1.5 font-semibold">Lebar bahu</th>
                  <th className="border-b border-sarrada-border px-2.5 py-1.5 font-semibold">Lingkar dada</th>
                  <th className="border-b border-sarrada-border px-2.5 py-1.5 font-semibold">Panjang baju</th>
                </tr>
              </thead>
              <tbody>
                {TABEL_UKURAN.map((r) => (
                  <tr key={r.size}>
                    <td className="border-b border-sarrada-border/60 px-2.5 py-1.5 font-semibold text-[#141414]">{r.size}</td>
                    <td className="border-b border-sarrada-border/60 px-2.5 py-1.5">{r.lebarBahu}</td>
                    <td className="border-b border-sarrada-border/60 px-2.5 py-1.5">{r.lingkarDada}</td>
                    <td className="border-b border-sarrada-border/60 px-2.5 py-1.5">{r.panjangBaju}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Koleksi & Picker */}
      <section id="pilih" className="py-8">
        <h2 className="font-display text-[28px] font-semibold text-[#141414] sm:text-[42px]">
          Koleksi
        </h2>
        <p className="mb-8 mt-2 max-w-[56ch] text-sarrada-muted">
          Ketuk motif untuk melihat dan mengatur ukuran.
        </p>

        {/* Grid 3 motif */}
        <div className="mb-12 grid grid-cols-2 gap-3.5 sm:grid-cols-3">
          {motifsData.map((m) => {
            const mName = m.nama_tampil || m.nama;
            const isSelected = m.id === activeMotif.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedId(m.id);
                  window.setTimeout(() => {
                    document
                      .getElementById('detail-motif')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 40);
                }}
                className={`group rounded-2xl border-2 bg-sarrada-gray p-3 text-left transition-all duration-200 active:scale-[0.98] sm:hover:-translate-y-1 sm:hover:shadow-md ${
                  isSelected ? 'border-[#141414]' : 'border-transparent sm:hover:border-neutral-300'
                }`}
              >
                <div className="relative aspect-[9/10] w-full overflow-hidden rounded-xl bg-sarrada-gray">
                  <img
                    src={m.foto_flat}
                    alt={mName}
                    loading="lazy"
                    className="h-full w-full object-cover object-center transition-all duration-500 sm:group-hover:scale-105 sm:group-hover:opacity-0"
                  />
                  <img
                    src={m.foto_model}
                    alt={`${mName} dipakai model`}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover object-top opacity-0 transition-all duration-500 sm:group-hover:scale-105 sm:group-hover:opacity-100"
                  />
                </div>
                <b className="mt-2.5 block truncate text-sm font-semibold text-[#141414]">
                  {mName}
                </b>
                <small className="text-xs text-sarrada-muted">{formatRupiah(HARGA_SATUAN)}</small>
              </button>
            );
          })}
        </div>

        {/* Picker 2 kolom */}
        <div id="detail-motif" className="grid scroll-mt-20 items-start gap-9 lg:grid-cols-2 lg:gap-16">
          <div className="overflow-hidden rounded-[20px] bg-sarrada-gray p-3 sm:p-5">
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-start">
              {/* Preview thumbnail di samping foto (di bawah pada layar HP) */}
              <div className="flex gap-2 overflow-x-auto sm:w-[74px] sm:shrink-0 sm:flex-col sm:overflow-visible">
                {activeViews.map((view, idx) => {
                  const isCurrent = idx === photoViewIndex % activeViews.length;
                  return (
                    <button
                      key={view.label}
                      type="button"
                      onClick={() => setPhotoViewIndex(idx)}
                      aria-label={`Lihat ${view.label}`}
                      className={`relative aspect-[9/10] w-[60px] shrink-0 overflow-hidden rounded-lg border-2 bg-white transition-all sm:w-full ${
                        isCurrent
                          ? 'border-[#141414] opacity-100'
                          : 'border-transparent opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={view.src}
                        alt={view.alt}
                        className={`h-full w-full object-cover ${view.pos}`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Foto utama */}
              <div className="group relative flex-1">
                <button
                  type="button"
                  onClick={() => setPhotoViewIndex((prev) => (prev + 1) % activeViews.length)}
                  aria-label={`Ganti tampilan foto ${activeName} (sekarang ${currentView.label})`}
                  className="relative block aspect-[9/10] w-full overflow-hidden rounded-xl bg-sarrada-gray"
                >
                  {activeViews.map((view, idx) => (
                    <img
                      key={view.label}
                      src={view.src}
                      alt={view.alt}
                      className={`absolute inset-0 h-full w-full object-cover ${view.pos} transition-all duration-700 sm:group-hover:scale-[1.03] ${
                        idx === photoViewIndex % activeViews.length
                          ? 'opacity-100'
                          : 'pointer-events-none opacity-0'
                      }`}
                    />
                  ))}
                  {/* Indikator titik */}
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-gradient-to-t from-black/35 to-transparent pb-3 pt-8">
                    {activeViews.map((view, idx) => {
                      const isCurrent = idx === photoViewIndex % activeViews.length;
                      return (
                        <span
                          key={view.label}
                          className={`h-2 rounded-full transition-all duration-300 ${
                            isCurrent ? 'w-6 bg-white' : 'w-2 bg-white/60'
                          }`}
                        />
                      );
                    })}
                  </div>
                </button>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-display text-[30px] font-semibold text-[#141414] sm:text-[42px]">
              {activeName}
            </h3>
            <p className="mt-1 text-[22px] font-medium text-[#141414]">
              {formatRupiah(HARGA_SATUAN)}
            </p>

            <div className="mb-6 mt-4 flex items-center gap-2">
              {activeMotif.warna.map((w) => (
                <i
                  key={w}
                  title={w}
                  className="h-5 w-5 rounded-full border border-sarrada-border"
                  style={{ backgroundColor: COLOR_HEX_MAP[w] || '#111111' }}
                />
              ))}
            </div>

            <div className="divide-y divide-sarrada-border border-t border-sarrada-border">
              {DAFTAR_UKURAN.map((sz, i) => {
                const qty = activeSizes[sz] || 0;
                const chestInfo = TABEL_UKURAN[i]?.lingkarDada || '';
                return (
                  <div key={sz} className="flex items-center justify-between py-3">
                    <div>
                      <span className="font-medium text-[#141414]">{sz}</span>
                      {chestInfo && (
                        <small className="ml-2 text-xs text-sarrada-muted">
                          lingkar dada {chestInfo}
                        </small>
                      )}
                    </div>
                    <div className="flex items-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => handleSizeDelta(sz, -1)}
                        disabled={qty === 0}
                        aria-label={`Kurangi ${activeName} ukuran ${sz}`}
                        className="flex h-[42px] w-[42px] items-center justify-center rounded-full border border-sarrada-border bg-white text-xl leading-none text-[#141414] transition-transform active:scale-95 disabled:opacity-30"
                      >
                        −
                      </button>
                      <b className="min-w-[22px] text-center text-base">{qty}</b>
                      <button
                        type="button"
                        onClick={() => handleSizeDelta(sz, 1)}
                        disabled={isFull || !poBuka}
                        aria-label={`Tambah ${activeName} ukuran ${sz}`}
                        className="flex h-[42px] w-[42px] items-center justify-center rounded-full border border-sarrada-border bg-white text-xl leading-none text-[#141414] transition-transform active:scale-95 disabled:opacity-30"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mb-5 mt-4 border-t border-sarrada-border pt-4">
              <span className={`text-sm ${isFull ? 'font-semibold text-sarrada-danger' : 'text-sarrada-muted'}`}>
                {remainingQuota > 0
                  ? `Sisa kuota ${remainingQuota} dari ${MAX_ORDER_PCS} pcs`
                  : `Kuota ${MAX_ORDER_PCS} pcs sudah penuh`}
              </span>
              <div
                role="progressbar"
                aria-valuenow={totalPcs}
                aria-valuemin={0}
                aria-valuemax={MAX_ORDER_PCS}
                className="mt-2 h-[5px] w-full overflow-hidden rounded-full bg-sarrada-border"
              >
                <div
                  className={`h-full transition-all duration-300 ${
                    isFull ? 'bg-sarrada-danger' : 'bg-[#141414]'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <button
              ref={lanjutBtnRef}
              type="button"
              disabled={totalPcs === 0}
              onClick={() => onOpenSheet(account ? 'cart' : 'akun')}
              className="w-full rounded-full bg-[#141414] px-6 py-4 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35"
            >
              {totalPcs > 0
                ? `Lanjut · ${totalPcs} pcs · ${formatRupiah(totalHarga)}`
                : 'Pilih ukuran untuk lanjut'}
            </button>
          </div>
        </div>
      </section>

        </>
      )}

      {/* Footer mini di dalam container */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-sarrada-border pb-28 pt-8 text-sm text-sarrada-muted">
        <span>SARRADA · Sekolah Persada</span>
      </footer>

      {/* Floating Dock Bar — hanya muncul di /koleksi saat tombol Lanjut utama di luar layar */}
      {mode === 'koleksi' && totalPcs > 0 && !sheet && !isLanjutVisible && (
        <div className="fixed inset-x-4 bottom-4 z-30 mx-auto max-w-[520px]">
          <button
            type="button"
            onClick={() => onOpenSheet(account ? 'cart' : 'akun')}
            className="flex w-full items-center justify-between rounded-full bg-[#141414] px-6 py-3.5 text-sm font-semibold text-white shadow-xl transition-opacity hover:opacity-95"
          >
            <span>{totalPcs} pcs</span>
            <span>{formatRupiah(totalHarga)} · Lanjut</span>
          </button>
        </div>
      )}

      {/* Slide-over Sheet (Akun / Riwayat / Pesanan) */}
      {sheet && (
        <>
          <div
            onClick={onCloseSheet}
            className="fixed inset-0 z-50 bg-black/45"
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            className="animate-sheet-up fixed inset-x-0 bottom-0 z-50 max-h-[92vh] overflow-auto rounded-t-[20px] bg-white p-6 md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:w-[440px] md:rounded-none"
          >
            {sheet === 'cara' && (
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-2xl font-semibold text-[#141414]">
                    Cara pesan
                  </h3>
                  <button
                    type="button"
                    onClick={onCloseSheet}
                    className="text-sm font-medium text-sarrada-muted hover:text-[#141414]"
                  >
                    Tutup
                  </button>
                </div>
                <p className="text-sm text-sarrada-muted">
                  Empat langkah mudah untuk pre-order kaos tie-dye SARRADA.
                </p>
                <div className="mt-4 grid gap-3">
                  {[
                    ['1. Buat akun', 'Isi nama dan nomor WhatsApp aktif agar kami bisa menghubungimu.'],
                    ['2. Pilih motif & ukuran', 'Pilih motif di halaman Koleksi lalu atur jumlah tiap ukuran (maks. 19 pcs/akun).'],
                    ['3. Kirim pesanan', 'Kamu langsung mendapat nomor pesanan, lalu lanjutkan kirim lewat WhatsApp.'],
                    ['4. Konfirmasi & bayar', 'Admin akan membalas dengan info pembayaran dan progres pengerjaan.'],
                  ].map(([title, desc]) => (
                    <div key={title} className="rounded-xl bg-sarrada-gray p-3.5">
                      <b className="block text-sm font-semibold text-[#141414]">{title}</b>
                      <p className="mt-0.5 text-xs text-sarrada-muted">{desc}</p>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onCloseSheet}
                  className="mt-5 w-full rounded-full bg-[#141414] px-6 py-3.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                >
                  Mengerti
                </button>
              </div>
            )}

            {sheet === 'akun' && (
              <form onSubmit={handleSaveAccount} noValidate>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-2xl font-semibold text-[#141414]">
                    {account ? 'Data akunmu' : 'Buat akunmu'}
                  </h3>
                  <button
                    type="button"
                    onClick={onCloseSheet}
                    className="text-sm font-medium text-sarrada-muted hover:text-[#141414]"
                  >
                    Tutup
                  </button>
                </div>
                <p className="text-sm text-sarrada-muted">
                  Kami memakai nomor WhatsApp untuk mengabari soal pembayaran dan pengambilan kaos. Tanpa kata sandi.
                </p>

                <label htmlFor="fn" className="mb-1.5 mt-4 block text-sm text-sarrada-muted">
                  Nama lengkap
                </label>
                <input
                  id="fn"
                  type="text"
                  autoComplete="name"
                  value={formState.nama}
                  onChange={(e) => setFormState((p) => ({ ...p, nama: e.target.value }))}
                  className="w-full rounded-[10px] border border-sarrada-border px-3.5 py-3 text-sm focus:border-[#141414] focus:outline-none"
                />

                <label htmlFor="fh" className="mb-1.5 mt-4 block text-sm text-sarrada-muted">
                  Nomor WhatsApp
                </label>
                <input
                  id="fh"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="08123456789"
                  value={formState.hp}
                  onChange={(e) => setFormState((p) => ({ ...p, hp: e.target.value }))}
                  className="w-full rounded-[10px] border border-sarrada-border px-3.5 py-3 text-sm focus:border-[#141414] focus:outline-none"
                />

                <label htmlFor="fe" className="mb-1.5 mt-4 block text-sm text-sarrada-muted">
                  Email (boleh dikosongkan)
                </label>
                <input
                  id="fe"
                  type="email"
                  autoComplete="email"
                  value={formState.email}
                  onChange={(e) => setFormState((p) => ({ ...p, email: e.target.value }))}
                  className="w-full rounded-[10px] border border-sarrada-border px-3.5 py-3 text-sm focus:border-[#141414] focus:outline-none"
                />

                {sheetError && (
                  <p role="alert" className="mt-3 text-sm text-sarrada-danger">
                    {sheetError}
                  </p>
                )}

                <button
                  type="submit"
                  className="mt-5 w-full rounded-full bg-[#141414] py-3.5 text-sm font-semibold text-white"
                >
                  {totalPcs > 0 ? 'Simpan dan lanjut' : 'Simpan akun'}
                </button>

                {account && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-3 text-sm font-medium text-sarrada-muted hover:underline"
                  >
                    Keluar dari akun
                  </button>
                )}
              </form>
            )}

            {sheet === 'riwayat' && (
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-2xl font-semibold text-[#141414]">
                    Riwayat pesanan
                  </h3>
                  <button
                    type="button"
                    onClick={onCloseSheet}
                    className="text-sm font-medium text-sarrada-muted hover:text-[#141414]"
                  >
                    Tutup
                  </button>
                </div>

                {myOrders.length === 0 ? (
                  <p className="py-4 text-sm text-sarrada-muted">Kamu belum punya pesanan.</p>
                ) : (
                  <div>
                    {myOrders.map((o) => (
                      <div key={o.orderId} className="border-t border-sarrada-border py-3 text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <b>{o.orderId}</b>
                          <span className="rounded-full bg-sarrada-gray px-2.5 py-0.5 text-xs">
                            {o.status}
                          </span>
                        </div>
                        <small className="block text-sarrada-muted">
                          {o.waktu} · {o.totalPcs} pcs · {formatRupiah(o.totalHarga)}
                        </small>
                        <small className="block text-sarrada-muted">
                          {(o.items || [])
                            .map((i) => `${i.motifNama}: ${formatMotifSizes(i.ukuran)}`)
                            .join(' | ')}
                        </small>
                      </div>
                    ))}
                  </div>
                )}

                <p className="mt-4 text-sm text-sarrada-muted">
                  Sisa kuota akunmu: {Math.max(0, MAX_ORDER_PCS - myUsedPcs)} dari {MAX_ORDER_PCS} pcs.
                </p>
              </div>
            )}

            {sheet === 'cart' && (
              <div>
                {doneOrder ? (
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-display text-2xl font-semibold text-[#141414]">
                        Pesanan tercatat
                      </h3>
                      <button
                        type="button"
                        onClick={handleFinishDone}
                        className="text-sm font-medium text-sarrada-muted hover:text-[#141414]"
                      >
                        Tutup
                      </button>
                    </div>

                    <div className="my-3 rounded-xl bg-sarrada-gray p-4">
                      <span className="font-semibold text-green-700">
                        Nomor pesanan {doneOrder.orderId}
                      </span>
                      <br />
                      {typeof doneOrder.remainingQuota === 'number' && (
                        <span className="text-sm text-sarrada-muted">
                          Sisa kuota akunmu: {doneOrder.remainingQuota} pcs
                        </span>
                      )}
                    </div>

                    <p className="mb-5 text-sm text-sarrada-muted">
                      Satu langkah lagi: kirim pesan di WhatsApp supaya penjual bisa memproses pesananmu.
                    </p>

                    <a
                      href={buildWhatsAppUrl({
                        orderId: doneOrder.orderId,
                        account: doneOrder.account,
                        items: doneOrder.items,
                        catatan: doneOrder.catatan,
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full rounded-full bg-[#141414] py-3.5 text-center text-sm font-semibold text-white"
                    >
                      Kirim lewat WhatsApp
                    </a>

                    <button
                      type="button"
                      onClick={handleFinishDone}
                      className="mt-2.5 w-full rounded-full border border-sarrada-border bg-white py-3.5 text-sm font-semibold text-[#141414]"
                    >
                      Selesai
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-display text-2xl font-semibold text-[#141414]">
                        Pesanan saya
                      </h3>
                      <button
                        type="button"
                        onClick={onCloseSheet}
                        className="text-sm font-medium text-sarrada-muted hover:text-[#141414]"
                      >
                        Tutup
                      </button>
                    </div>

                    {items.length === 0 ? (
                      <p className="py-4 text-sm text-sarrada-muted">
                        Belum ada pesanan. Tutup panel ini lalu atur ukuran di salah satu motif.
                      </p>
                    ) : (
                      items.map((l) => (
                        <div
                          key={l.motifId}
                          className="flex items-start justify-between gap-3 border-t border-sarrada-border py-3 text-sm"
                        >
                          <span>
                            <b className="font-medium text-[#141414]">{l.motifNama}</b>
                            <small className="block text-sarrada-muted">
                              {formatMotifSizes(l.ukuran)}
                            </small>
                          </span>
                          <span className="text-right">
                            <span className="font-medium text-[#141414]">
                              {formatRupiah(l.jumlah * HARGA_SATUAN)}
                            </span>
                            <br />
                            <button
                              type="button"
                              onClick={() => handleEditFromSheet(l.motifId)}
                              className="ml-3 text-xs text-sarrada-muted underline"
                            >
                              Ubah
                            </button>
                            <button
                              type="button"
                              onClick={() => removeItem(l.motifId)}
                              className="ml-3 text-xs text-sarrada-muted underline"
                            >
                              Hapus
                            </button>
                          </span>
                        </div>
                      ))
                    )}

                    <div className="flex items-center justify-between border-t border-sarrada-border py-3 text-sm font-semibold text-[#141414]">
                      <span>Total {totalPcs} pcs</span>
                      <span>{formatRupiah(totalHarga)}</span>
                    </div>

                    {account && (
                      <div className="my-3.5 flex items-center justify-between gap-3 rounded-xl bg-sarrada-gray px-4 py-3 text-sm">
                        <span>
                          <b>{account.nama}</b>
                          <br />
                          <span className="text-sarrada-muted">{account.noHp}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenSheet('akun')}
                          className="text-xs font-medium text-sarrada-muted underline"
                        >
                          Ubah
                        </button>
                      </div>
                    )}

                    {sheetError && (
                      <p role="alert" className="my-2.5 text-sm text-sarrada-danger">
                        {sheetError}
                      </p>
                    )}

                    <button
                      type="button"
                      disabled={totalPcs === 0 || !poBuka || submitting}
                      onClick={handleSubmitOrder}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-[#141414] py-3.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                      <span>{submitting ? 'Memproses...' : 'Pesan sekarang'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
