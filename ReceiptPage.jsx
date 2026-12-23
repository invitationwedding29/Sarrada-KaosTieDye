// Halaman Struk Pesanan (/pesanan/:id) setelah pesanan berhasil tercatat di server
import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Check, Copy, MessageCircle } from 'lucide-react';
import { HARGA_SATUAN, NAMA_PRODUK } from '../config';
import { getReceiptById } from '../context/CartContext';
import {
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  formatMotifSizes,
} from '../utils/buildWhatsAppMessage';
import { formatRupiah } from '../utils/formatRupiah';

export default function ReceiptPage() {
  const { id } = useParams();
  const location = useLocation();
  const [copied, setCopied] = useState(false);

  const receipt = location.state?.receipt || getReceiptById(id);

  if (!receipt) {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-extrabold uppercase text-sarrada-black">
          Struk Tidak Ditemukan
        </h1>
        <p className="text-sm text-sarrada-muted">
          Data struk pesanan <span className="font-semibold text-sarrada-black">{id}</span> tidak tersimpan di perangkat ini. Hubungi penjual via WhatsApp jika Anda sudah mengirim pesanan.
        </p>
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center rounded-full bg-sarrada-black px-6 text-sm font-semibold text-white"
        >
          Kembali ke Beranda
        </Link>
      </section>
    );
  }

  const orderPayload = {
    orderId: receipt.orderId,
    account: receipt.account,
    items: receipt.items,
    catatan: receipt.catatan,
  };
  const waMessage = buildWhatsAppMessage(orderPayload);
  const waUrl = buildWhatsAppUrl(orderPayload);
  const isUrlTooLong = waUrl.length > 2000;

  const handleOpenWhatsApp = () => {
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(waMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Abaikan jika clipboard dibatasi browser
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="space-y-6 rounded-2xl border border-sarrada-border bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sarrada-border pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-sarrada-muted">
              Struk Pre-Order
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold uppercase text-sarrada-black sm:text-3xl">
              {receipt.orderId}
            </h1>
          </div>
          <span className="rounded-full bg-sarrada-gray px-3.5 py-1 text-xs font-bold text-sarrada-black">
            {receipt.status || 'Menunggu WA'}
          </span>
        </div>

        <p className="text-sm text-neutral-700">
          Pesananmu sudah tercatat dengan nomor <strong>{receipt.orderId}</strong>. Tekan tombol di bawah untuk mengirim pesan ke WhatsApp penjual.
        </p>

        {/* Data pembeli */}
        <dl className="grid grid-cols-1 gap-3 rounded-xl bg-sarrada-gray p-4 text-xs sm:grid-cols-2">
          <div>
            <dt className="text-sarrada-muted">Nama</dt>
            <dd className="font-semibold text-sarrada-black">{receipt.account?.nama}</dd>
          </div>
          <div>
            <dt className="text-sarrada-muted">No. HP</dt>
            <dd className="font-semibold text-sarrada-black">{receipt.account?.noHp}</dd>
          </div>
          {receipt.account?.email && (
            <div className="sm:col-span-2">
              <dt className="text-sarrada-muted">Email</dt>
              <dd className="font-medium text-sarrada-black">{receipt.account.email}</dd>
            </div>
          )}
        </dl>

        {/* Rincian item */}
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-sarrada-black">
            Rincian {NAMA_PRODUK}
          </p>
          <ul className="divide-y divide-sarrada-border rounded-xl border border-sarrada-border">
            {receipt.items.map((item, idx) => (
              <li
                key={`${item.motifId}-${idx}`}
                className="flex items-center justify-between gap-2 px-4 py-3 text-xs sm:text-sm"
              >
                <div>
                  <p className="font-semibold text-sarrada-black">
                    {idx + 1}. {item.motifNama}
                  </p>
                  <p className="text-xs text-sarrada-muted">
                    {formatMotifSizes(item.ukuran)} ({item.jumlah} pcs)
                  </p>
                </div>
                <span className="font-semibold text-sarrada-black">
                  {formatRupiah(item.jumlah * HARGA_SATUAN)}
                </span>
              </li>
            ))}
          </ul>
          {receipt.catatan && (
            <p className="text-xs text-sarrada-muted">
              Catatan: <span className="text-sarrada-black">{receipt.catatan}</span>
            </p>
          )}
        </div>

        <div className="flex items-baseline justify-between border-t border-sarrada-border pt-4">
          <span className="text-xs text-sarrada-muted">
            Total ({receipt.totalPcs} pcs)
          </span>
          <span className="font-display text-xl font-extrabold text-sarrada-black">
            {formatRupiah(receipt.totalHarga)}
          </span>
        </div>

        {isUrlTooLong && (
          <p className="rounded-xl border border-sarrada-danger bg-sarrada-danger/5 p-3 text-xs text-sarrada-danger">
            Pesan cukup panjang (melebihi 2000 karakter URL). Gunakan tombol Salin Pesan jika teks WhatsApp terpotong.
          </p>
        )}

        <div className="space-y-3 pt-2">
          <button
            type="button"
            onClick={handleOpenWhatsApp}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-sarrada-black px-6 text-sm font-semibold text-white transition-opacity hover:opacity-85"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>Kirim via WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-sarrada-black bg-white px-6 text-xs font-semibold text-sarrada-black"
          >
            {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            <span>{copied ? 'Pesan Tersalin' : 'Salin Pesan WhatsApp'}</span>
          </button>

          <Link
            to="/"
            className="inline-flex min-h-[44px] w-full items-center justify-center text-xs font-semibold text-sarrada-muted hover:text-sarrada-black"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
