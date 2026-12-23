// Mengimpor useState untuk memilih thumbnail galeri foto motif
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import motifsData from '../data/motifs.json';
import colorsData from '../data/colors.json';
import {
  NAMA_PRODUK,
  HARGA_SATUAN,
  BAHAN,
  PO_ESTIMASI_PENGERJAAN,
} from '../config';
import { formatRupiah } from '../utils/formatRupiah';
import { getPoScheduleState } from '../utils/poStatus';
import SizeTable from '../components/SizeTable';

const COLOR_HEX_MAP = Object.fromEntries(colorsData.map((c) => [c.nama, c.hex]));

// Halaman Detail Motif (/motif/:id)
export default function MotifDetail() {
  const { id } = useParams();
  const motif = motifsData.find((m) => m.id === id);
  const [activePhotoType, setActivePhotoType] = useState('flat');

  if (!motif) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-sarrada-black">
          Motif tidak ditemukan
        </h1>
        <p className="mt-2 text-sm text-sarrada-muted">
          Maaf, motif yang Anda cari belum tersedia.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-sarrada-black px-6 py-3 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Beranda</span>
        </Link>
      </section>
    );
  }

  const displayName = motif.nama_tampil || motif.nama;
  const activeImageSrc =
    activePhotoType === 'model' ? motif.foto_model : motif.foto_flat;
  const isOut = motif.status === 'habis' || motif.stok_tersisa === 0;
  const poOpen = getPoScheduleState().isOpen;
  const canOrder = !isOut && poOpen;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/"
        className="mb-6 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-sarrada-muted hover:text-sarrada-black"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Kembali ke Daftar Motif</span>
      </Link>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Kiri: Galeri foto besar dengan thumbnail flat/model */}
        <div className="flex flex-col-reverse gap-4 sm:flex-row lg:col-span-7">
          <div className="flex gap-3 sm:flex-col">
            <button
              type="button"
              onClick={() => setActivePhotoType('flat')}
              aria-label="Lihat foto flat-lay"
              className={`h-20 w-20 overflow-hidden rounded-xl bg-sarrada-gray transition-all ${
                activePhotoType === 'flat'
                  ? 'ring-2 ring-sarrada-black'
                  : 'opacity-65 hover:opacity-100'
              }`}
            >
              <img
                src={motif.foto_flat}
                alt={`${displayName} thumbnail flat`}
                className="h-full w-full object-cover"
              />
            </button>

            <button
              type="button"
              onClick={() => setActivePhotoType('model')}
              aria-label="Lihat foto model"
              className={`h-20 w-20 overflow-hidden rounded-xl bg-sarrada-gray transition-all ${
                activePhotoType === 'model'
                  ? 'ring-2 ring-sarrada-black'
                  : 'opacity-65 hover:opacity-100'
              }`}
            >
              <img
                src={motif.foto_model}
                alt={`${displayName} thumbnail model`}
                className="h-full w-full object-cover object-top"
              />
            </button>
          </div>

          <div className="relative aspect-[4/5] flex-1 overflow-hidden rounded-2xl bg-sarrada-gray">
            <img
              src={activeImageSrc}
              alt={`${displayName} tampilan utama`}
              className="h-full w-full object-contain"
            />
          </div>
        </div>

        {/* Kanan: Detail motif, swatch warna, peringatan, & tombol Pesan Motif Ini */}
        <div className="space-y-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-widest text-sarrada-muted">
              {NAMA_PRODUK}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                isOut
                  ? 'bg-sarrada-black text-white'
                  : 'bg-sarrada-gray text-sarrada-black'
              }`}
            >
              {isOut
                ? 'Habis'
                : typeof motif.stok_tersisa === 'number'
                ? `Tersedia • Sisa ${motif.stok_tersisa}`
                : 'Tersedia'}
            </span>
          </div>

          <div>
            <h1 className="font-display text-2xl font-extrabold uppercase text-sarrada-black sm:text-3xl">
              {displayName}
            </h1>
            <p className="mt-2 font-display text-2xl font-bold text-sarrada-black">
              {formatRupiah(HARGA_SATUAN)}
            </p>
            <p className="mt-1 text-xs text-sarrada-muted">
              Estimasi pengerjaan Pre-Order: {PO_ESTIMASI_PENGERJAAN}
            </p>
          </div>

          {/* Swatch warna motif */}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-sarrada-black">
              Kombinasi Warna
            </p>
            <div className="flex flex-wrap gap-2">
              {motif.warna.map((namaWarna) => (
                <span
                  key={namaWarna}
                  className="inline-flex items-center gap-2 rounded-full border border-sarrada-border bg-white px-3 py-1.5 text-xs font-medium text-sarrada-black"
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-neutral-300"
                    style={{ backgroundColor: COLOR_HEX_MAP[namaWarna] || '#111111' }}
                  />
                  {namaWarna}
                </span>
              ))}
            </div>
          </div>

          {/* Peringatan keunikan motif tie-dye */}
          <div className="flex items-start gap-3 rounded-xl border border-sarrada-border bg-sarrada-gray p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-sarrada-black" aria-hidden="true" />
            <p className="text-xs font-medium leading-relaxed text-sarrada-black sm:text-sm">
              Karena teknik tie-dye, motif tiap baju unik dan tidak bisa 100% sama dengan foto.
            </p>
          </div>

          <div>
            {canOrder ? (
              <Link
                to={`/pesan?motif=${motif.id}`}
                className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-sarrada-black px-6 py-4 text-sm font-semibold text-white transition-opacity hover:opacity-85"
              >
                Pesan Motif Ini
              </Link>
            ) : (
              <button
                type="button"
                disabled
                className="inline-flex min-h-[48px] w-full cursor-not-allowed items-center justify-center rounded-full bg-neutral-200 px-6 py-4 text-sm font-semibold text-neutral-500"
              >
                {!poOpen ? 'Pre-Order Sedang Ditutup' : 'Motif Sedang Habis'}
              </button>
            )}
          </div>

          <div className="space-y-2 border-t border-sarrada-border pt-5 text-sm text-neutral-700">
            <p className="leading-relaxed">{motif.deskripsi}</p>
            <p>
              <span className="font-semibold text-sarrada-black">Bahan:</span> {BAHAN}
            </p>
          </div>
        </div>
      </div>

      {/* Tabel Ukuran Universal */}
      <section className="mt-12 border-t border-sarrada-border pt-8">
        <h2 className="mb-4 font-display text-xl font-bold uppercase text-sarrada-black">
          Tabel Ukuran
        </h2>
        <SizeTable />
      </section>
    </div>
  );
}
