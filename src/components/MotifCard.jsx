// Kartu Motif 4:5 dengan swipe foto di mobile, stepper ukuran S-XXL, auto-scroll, dan tombol Beli Sekarang
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Minus, Plus } from 'lucide-react';
import { DAFTAR_UKURAN, HARGA_SATUAN } from '../config';
import { formatRupiah } from '../utils/formatRupiah';
import { getPoScheduleState } from '../utils/poStatus';
import { createEmptySizeMap, useCart } from '../context/CartContext';
import colorsData from '../data/colors.json';

const COLOR_HEX_MAP = Object.fromEntries(colorsData.map((c) => [c.nama, c.hex]));

export default function MotifCard({ motif }) {
  const { remainingQuota, addToCart } = useCart();
  const navigate = useNavigate();
  const [showModelMobile, setShowModelMobile] = useState(false);
  const [sizeCounts, setSizeCounts] = useState(createEmptySizeMap);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const touchStartX = useRef(null);
  const pickerRef = useRef(null);

  // Scroll otomatis ke panel ukuran saat dibuka (menghormati prefers-reduced-motion)
  useEffect(() => {
    if (!pickerOpen || !pickerRef.current) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(() => {
      pickerRef.current?.scrollIntoView({
        behavior: prefersReduced ? 'auto' : 'smooth',
        block: 'nearest',
      });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [pickerOpen]);

  const displayName = motif.nama_tampil || motif.nama;
  const isOut = motif.status === 'habis' || motif.stok_tersisa === 0;
  const poOpen = getPoScheduleState().isOpen;

  const selectedQty = DAFTAR_UKURAN.reduce(
    (sum, sz) => sum + (sizeCounts[sz] || 0),
    0
  );

  // Swipe horizontal di mobile untuk berpindah antara foto flat-lay dan model
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(deltaX) > 40) {
      setShowModelMobile(deltaX < 0);
    }
  };

  const handleStep = (size, delta) => {
    setFeedback('');
    setSizeCounts((prev) => {
      const current = prev[size] || 0;
      if (delta > 0 && selectedQty >= remainingQuota) {
        return prev;
      }
      return {
        ...prev,
        [size]: Math.max(0, current + delta),
      };
    });
  };

  const handleAdd = (goToCheckout = false) => {
    if (!poOpen || isOut || selectedQty < 1) return;
    const res = addToCart(
      { ...motif, nama: displayName },
      sizeCounts
    );
    if (!res.ok) {
      setFeedback(res.error);
      return;
    }
    setSizeCounts(createEmptySizeMap());
    if (goToCheckout) {
      navigate('/konfirmasi');
      return;
    }
    setFeedback('Ditambahkan');
    window.setTimeout(() => setFeedback(''), 2000);
  };

  return (
    <article className="group flex flex-col">
      {/* Area foto 4:5 (hover di desktop, swipe di mobile) */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative aspect-[4/5] overflow-hidden rounded-xl bg-sarrada-gray"
      >
        <Link
          to={`/motif/${motif.id}`}
          aria-label={`Lihat detail ${displayName}`}
          className="block h-full w-full"
        >
          <img
            src={motif.foto_flat}
            alt={`${displayName} tampilan flat-lay`}
            loading="lazy"
            className={`h-full w-full object-cover object-center transition-opacity duration-300 ${
              showModelMobile ? 'opacity-0' : 'opacity-100 md:group-hover:opacity-0'
            }`}
          />

          <img
            src={motif.foto_model}
            alt={`${displayName} dipakai model`}
            loading="lazy"
            className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-300 ${
              showModelMobile ? 'opacity-100' : 'opacity-0 md:group-hover:opacity-100'
            }`}
          />
        </Link>

        {isOut && (
          <span className="absolute left-3 top-3 rounded-full bg-sarrada-black px-2.5 py-0.5 text-[11px] font-semibold text-white">
            Habis
          </span>
        )}

        {/* Indikator dot untuk swipe di mobile */}
        <div
          className="pointer-events-none absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 md:hidden"
          aria-hidden="true"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              !showModelMobile ? 'bg-sarrada-black' : 'bg-white/75'
            }`}
          />
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              showModelMobile ? 'bg-sarrada-black' : 'bg-white/75'
            }`}
          />
        </div>
      </div>

      {/* Info motif & harga */}
      <div className="mt-3 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {motif.warna.map((namaWarna) => (
              <span
                key={namaWarna}
                title={namaWarna}
                className="h-3.5 w-3.5 rounded-full border border-neutral-300"
                style={{ backgroundColor: COLOR_HEX_MAP[namaWarna] || '#111111' }}
              />
            ))}
          </div>
          {typeof motif.stok_tersisa === 'number' && motif.stok_tersisa > 0 && (
            <span className="text-[11px] font-medium text-sarrada-muted">
              Sisa {motif.stok_tersisa}
            </span>
          )}
        </div>

        <Link
          to={`/motif/${motif.id}`}
          className="block font-display text-sm font-semibold text-sarrada-black hover:underline underline-offset-4 sm:text-base"
        >
          {displayName}
        </Link>

        <p className="text-sm font-medium text-neutral-700">
          {formatRupiah(HARGA_SATUAN)}
        </p>
      </div>

      {/* Tombol buka/tutup pemilih ukuran langsung di kartu */}
      <div className="mt-3 space-y-2">
        <button
          type="button"
          disabled={isOut || !poOpen}
          onClick={() => setPickerOpen((prev) => !prev)}
          aria-expanded={pickerOpen}
          className={`flex min-h-[44px] w-full items-center justify-center rounded-full border px-4 text-xs font-semibold transition-all duration-150 active:scale-[0.98] ${
            isOut || !poOpen
              ? 'cursor-not-allowed border-neutral-200 bg-neutral-100 text-neutral-500'
              : pickerOpen
              ? 'border-sarrada-black bg-sarrada-black text-white'
              : 'border-sarrada-black bg-white text-sarrada-black hover:bg-sarrada-gray'
          }`}
        >
          {!poOpen
            ? 'PO Ditutup'
            : isOut
            ? 'Stok Habis'
            : pickerOpen
            ? 'Tutup Pilihan Ukuran'
            : 'Pilih Ukuran'}
        </button>

        {pickerOpen && !isOut && poOpen && (
          <div
            ref={pickerRef}
            className="animate-panel-in space-y-2 rounded-xl border border-sarrada-border bg-white p-3"
          >
            <div className="divide-y divide-sarrada-border">
              {DAFTAR_UKURAN.map((sz) => {
                const qty = sizeCounts[sz] || 0;
                const disablePlus = selectedQty >= remainingQuota;
                return (
                  <div key={sz} className="flex items-center justify-between py-1">
                    <span className="text-xs font-bold text-sarrada-black">
                      {sz}
                    </span>
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleStep(sz, -1)}
                        disabled={qty === 0}
                        aria-label={`Kurangi ${displayName} ukuran ${sz}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-neutral-300 text-sarrada-black transition-transform active:scale-95 disabled:opacity-35"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold">{qty}</span>
                      <button
                        type="button"
                        onClick={() => handleStep(sz, 1)}
                        disabled={disablePlus}
                        aria-label={`Tambah ${displayName} ukuran ${sz}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-neutral-300 text-sarrada-black transition-transform active:scale-95 disabled:opacity-35"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                disabled={selectedQty < 1}
                onClick={() => handleAdd(true)}
                className={`flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-all active:scale-[0.98] ${
                  selectedQty >= 1
                    ? 'bg-sarrada-black text-white hover:opacity-90'
                    : 'cursor-not-allowed bg-neutral-200 text-neutral-500'
                }`}
              >
                {selectedQty >= 1 ? `Beli Sekarang (${selectedQty} pcs)` : 'Pilih Minimal 1'}
              </button>

              <button
                type="button"
                disabled={selectedQty < 1}
                onClick={() => handleAdd(false)}
                className={`flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border text-xs font-semibold transition-all active:scale-[0.98] ${
                  selectedQty >= 1
                    ? 'border-sarrada-black bg-white text-sarrada-black hover:bg-sarrada-gray'
                    : 'cursor-not-allowed border-neutral-200 bg-neutral-50 text-neutral-400'
                }`}
              >
                {selectedQty >= 1 ? `Tambah ke Keranjang` : 'Tambah ke Keranjang'}
              </button>
            </div>
          </div>
        )}

        {feedback && (
          <p
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-1 text-xs font-semibold ${
              feedback === 'Ditambahkan' ? 'text-sarrada-black' : 'text-sarrada-danger'
            }`}
          >
            {feedback === 'Ditambahkan' && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{feedback}</span>
          </p>
        )}
      </div>
    </article>
  );
}
