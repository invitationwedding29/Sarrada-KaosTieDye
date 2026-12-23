// Halaman penjual (/catatan) dengan 3 tab: Pesanan, Pembeli, dan Rekap produksi
import { useState } from 'react';
import { Link } from 'react-router-dom';
import motifsData from '../data/motifs.json';
import { DAFTAR_UKURAN, HARGA_SATUAN, MAX_ORDER_PCS, ORDER_STATUSES } from '../config';
import { formatMotifSizes } from '../utils/buildWhatsAppMessage';
import { formatRupiah } from '../utils/formatRupiah';
import {
  getLocalOrders,
  isRemoteApiConfigured,
  updateLocalOrderStatus,
} from '../services/orderApi';

export default function OrdersLogPage() {
  const [orders, setOrders] = useState(() => getLocalOrders());
  const [tab, setTab] = useState('pesanan');
  const remoteConfigured = isRemoteApiConfigured();

  const handleStatusChange = (orderId, nextStatus) => {
    const updated = updateLocalOrderStatus(orderId, nextStatus);
    setOrders(updated);
  };

  const liveOrders = orders.filter((o) => o.status !== 'Dibatalkan');
  const totalLivePcs = liveOrders.reduce((sum, o) => sum + (o.totalPcs || 0), 0);
  const totalLiveRev = totalLivePcs * HARGA_SATUAN;

  // Daftar pembeli unik berdasarkan nomor HP
  const buyersMap = new Map();
  for (const o of orders) {
    if (!buyersMap.has(o.noHp)) {
      buyersMap.set(o.noHp, {
        nama: o.nama,
        noHp: o.noHp,
        email: o.email || '',
        orderCount: 0,
        activePcs: 0,
      });
    }
    const b = buyersMap.get(o.noHp);
    b.orderCount += 1;
    if (o.status !== 'Dibatalkan') {
      b.activePcs += o.totalPcs || 0;
    }
  }
  const buyers = Array.from(buyersMap.values());

  return (
    <div className="mx-auto max-w-[1280px] px-5 pb-28 pt-10 sm:px-8 lg:px-14">
      <Link to="/" className="text-sm font-medium text-[#141414] hover:underline">
        ← Kembali ke toko
      </Link>

      <h1 className="mt-4 font-display text-[36px] font-semibold text-[#141414]">
        Halaman penjual
      </h1>
      <p className="mb-6 mt-2 max-w-[62ch] text-sarrada-muted">
        {remoteConfigured
          ? 'Terhubung ke Google Sheets melalui VITE_ORDER_API_URL. '
          : 'Contoh tampilan Google Sheet (mode lokal). '}
        Pesanan baru masuk dengan status Menunggu WA. Total {totalLivePcs} pcs ·{' '}
        {formatRupiah(totalLiveRev)} (tanpa pesanan batal).
      </p>

      {/* Tabs */}
      <div className="mb-5 flex flex-wrap gap-2">
        {[
          ['pesanan', 'Pesanan'],
          ['pembeli', 'Pembeli'],
          ['rekap', 'Rekap produksi'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              tab === key
                ? 'border-[#141414] bg-[#141414] text-white'
                : 'border-sarrada-border bg-white text-[#141414] hover:border-[#141414]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tabel */}
      <div className="overflow-x-auto">
        {tab === 'pesanan' && (
          <table className="w-full border-collapse whitespace-nowrap text-left text-sm">
            <thead className="bg-sarrada-gray">
              <tr>
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">ID</th>
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">Waktu</th>
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">Nama</th>
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">WhatsApp</th>
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">Motif dan ukuran</th>
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">Pcs</th>
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">Total</th>
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3.5 py-8 text-center text-sarrada-muted">
                    Belum ada pesanan tercatat di perangkat ini.
                  </td>
                </tr>
              ) : (
                orders.map((o) => {
                  const ringkas = (o.items || [])
                    .map((it) => `${it.motifNama}: ${formatMotifSizes(it.ukuran)}`)
                    .join(' | ');
                  return (
                    <tr key={o.orderId}>
                      <td className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">
                        {o.orderId}
                      </td>
                      <td className="border-b border-sarrada-border px-3.5 py-2.5 text-sarrada-muted">
                        {o.waktu}
                      </td>
                      <td className="border-b border-sarrada-border px-3.5 py-2.5">{o.nama}</td>
                      <td className="border-b border-sarrada-border px-3.5 py-2.5">{o.noHp}</td>
                      <td className="border-b border-sarrada-border px-3.5 py-2.5">{ringkas}</td>
                      <td className="border-b border-sarrada-border px-3.5 py-2.5">{o.totalPcs}</td>
                      <td className="border-b border-sarrada-border px-3.5 py-2.5">
                        {formatRupiah(o.totalHarga)}
                      </td>
                      <td className="border-b border-sarrada-border px-3.5 py-2.5">
                        <select
                          value={o.status}
                          aria-label={`Status pesanan ${o.orderId}`}
                          onChange={(e) => handleStatusChange(o.orderId, e.target.value)}
                          className="rounded-md border border-sarrada-border bg-white px-2 py-1 text-sm"
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}

        {tab === 'pembeli' && (
          <table className="w-full border-collapse whitespace-nowrap text-left text-sm">
            <thead className="bg-sarrada-gray">
              <tr>
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">Nama</th>
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">WhatsApp</th>
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">Email</th>
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">Pesanan</th>
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">Pcs</th>
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">Sisa kuota</th>
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold" />
              </tr>
            </thead>
            <tbody>
              {buyers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3.5 py-8 text-center text-sarrada-muted">
                    Belum ada data pembeli di perangkat ini.
                  </td>
                </tr>
              ) : (
                buyers.map((b) => (
                  <tr key={b.noHp}>
                    <td className="border-b border-sarrada-border px-3.5 py-2.5 font-medium">{b.nama}</td>
                    <td className="border-b border-sarrada-border px-3.5 py-2.5">{b.noHp}</td>
                    <td className="border-b border-sarrada-border px-3.5 py-2.5">{b.email || '-'}</td>
                    <td className="border-b border-sarrada-border px-3.5 py-2.5">{b.orderCount}</td>
                    <td className="border-b border-sarrada-border px-3.5 py-2.5">{b.activePcs}</td>
                    <td className="border-b border-sarrada-border px-3.5 py-2.5">
                      {Math.max(0, MAX_ORDER_PCS - b.activePcs)}
                    </td>
                    <td className="border-b border-sarrada-border px-3.5 py-2.5">
                      <a
                        href={`https://wa.me/${b.noHp}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-sarrada-muted"
                      >
                        Hubungi
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {tab === 'rekap' && (
          <table className="w-full border-collapse whitespace-nowrap text-left text-sm">
            <thead className="bg-sarrada-gray">
              <tr>
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">Motif</th>
                {DAFTAR_UKURAN.map((sz) => (
                  <th key={sz} className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">
                    {sz}
                  </th>
                ))}
                <th className="border-b border-sarrada-border px-3.5 py-2.5 font-semibold">Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {motifsData.map((m) => {
                const counts = DAFTAR_UKURAN.map((sz) =>
                  liveOrders.reduce((acc, o) => {
                    const found = (o.items || []).find((i) => i.motifId === m.id);
                    return acc + (found?.ukuran?.[sz] || 0);
                  }, 0)
                );
                const rowSum = counts.reduce((a, b) => a + b, 0);
                return (
                  <tr key={m.id}>
                    <td className="border-b border-sarrada-border px-3.5 py-2.5 font-medium">
                      {m.nama_tampil || m.nama}
                    </td>
                    {counts.map((c, idx) => (
                      <td key={DAFTAR_UKURAN[idx]} className="border-b border-sarrada-border px-3.5 py-2.5">
                        {c}
                      </td>
                    ))}
                    <td className="border-b border-sarrada-border px-3.5 py-2.5 font-bold">
                      {rowSum}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
