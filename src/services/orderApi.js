// Lapisan API pemesanan SARRADA (Google Sheets + Apps Script).
// Jika VITE_ORDER_API_URL belum diisi di .env, otomatis menggunakan penyimpanan
// lokal (localStorage) agar alur pemesanan, validasi kuota 19 pcs per nomor HP,
// nomor SRD-0001, WhatsApp, dan tab Catatan pembeli tetap bisa langsung dipakai.
import { DAFTAR_UKURAN, HARGA_SATUAN, MAX_ORDER_PCS, ORDER_API_URL } from '../config';

const LOCAL_ORDERS_KEY = 'sarrada_local_orders';
const DUPLICATE_WINDOW_MS = 2 * 60 * 1000;

function getEndpointUrl() {
  return String(ORDER_API_URL || '').trim();
}

export function isRemoteApiConfigured() {
  return Boolean(getEndpointUrl());
}

function normalizePhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

function readLocalOrders() {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalOrders(orders) {
  try {
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(orders));
  } catch {
    // Abaikan jika browser membatasi localStorage
  }
}

function sumSizes(ukuranObj = {}) {
  return DAFTAR_UKURAN.reduce((acc, sz) => acc + (Number(ukuranObj[sz]) || 0), 0);
}

function countOrderPcs(order) {
  return (order.items || []).reduce((sum, it) => sum + (Number(it.jumlah) || sumSizes(it.ukuran)), 0);
}

function formatWaktuSingkat(date = new Date()) {
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${date.getDate()} ${bulan[date.getMonth()]} ${hh}:${mm}`;
}

function buildRingkas(items) {
  return items
    .map((it) => {
      const szText = DAFTAR_UKURAN.filter((s) => (it.ukuran?.[s] || 0) > 0)
        .map((s) => `${s} x${it.ukuran[s]}`)
        .join(', ');
      return `${it.motifNama}: ${szText}`;
    })
    .join(' | ');
}

export function getLocalOrders() {
  return readLocalOrders();
}

export function updateLocalOrderStatus(orderId, nextStatus) {
  const orders = readLocalOrders();
  const updated = orders.map((o) =>
    o.orderId === orderId ? { ...o, status: nextStatus } : o
  );
  writeLocalOrders(updated);
  return updated;
}

// Mengambil sisa kuota pesanan aktif berdasarkan nomor HP
export async function getQuota(hp) {
  const normalizedHp = normalizePhone(hp);
  const url = getEndpointUrl();

  if (!url) {
    const orders = readLocalOrders();
    const usedPcs = orders
      .filter((o) => normalizePhone(o.noHp) === normalizedHp && o.status !== 'Dibatalkan')
      .reduce((sum, o) => sum + countOrderPcs(o), 0);
    return {
      ok: true,
      mode: 'local',
      maxOrderPcs: MAX_ORDER_PCS,
      usedPcs,
      remainingQuota: Math.max(0, MAX_ORDER_PCS - usedPcs),
    };
  }

  try {
    const res = await fetch(
      `${url}?action=quota&hp=${encodeURIComponent(normalizedHp)}`,
      { method: 'GET' }
    );
    if (!res.ok) {
      throw new Error(`Server merespons status ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'Gagal memeriksa sisa kuota ke server.',
    };
  }
}

// Mengambil status Pre-Order dari server
export async function getPoStatus() {
  const url = getEndpointUrl();
  if (!url) {
    return { ok: true, mode: 'local', poOpen: true };
  }

  try {
    const res = await fetch(`${url}?action=status`, { method: 'GET' });
    if (!res.ok) {
      throw new Error(`Server merespons status ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'Gagal memuat status PO dari server.',
    };
  }
}

// Mengirim pesanan ke Google Sheets bila VITE_ORDER_API_URL diisi,
// atau mencatat secara lokal (localStorage) dengan aturan validasi yang sama.
export async function submitOrder(payload) {
  const nama = payload.account?.nama?.trim() || '';
  const noHp = normalizePhone(payload.account?.noHp || '');
  const email = payload.account?.email?.trim() || '';
  const catatan = payload.catatan?.trim() || '';
  const cleanItems = (payload.items || [])
    .map((item) => {
      const ukuran = {};
      for (const sz of DAFTAR_UKURAN) {
        ukuran[sz] = Math.max(0, Math.floor(Number(item.ukuran?.[sz]) || 0));
      }
      const jumlah = sumSizes(ukuran);
      return {
        motifId: item.motifId,
        motifNama: item.motifNama,
        warna: item.warna || [],
        ukuran,
        jumlah,
      };
    })
    .filter((it) => it.jumlah > 0);

  const url = getEndpointUrl();

  if (!url) {
    if (!nama) return { ok: false, error: 'Isi nama lengkap.' };
    if (!/^62\d{8,13}$/.test(noHp)) {
      return { ok: false, error: 'Nomor WhatsApp tidak valid. Contoh: 08123456789.' };
    }
    const totalPcs = cleanItems.reduce((s, it) => s + it.jumlah, 0);
    if (totalPcs <= 0) return { ok: false, error: 'Pilih minimal 1 pcs ukuran.' };

    const orders = readLocalOrders();
    const usedPcs = orders
      .filter((o) => normalizePhone(o.noHp) === noHp && o.status !== 'Dibatalkan')
      .reduce((s, o) => s + countOrderPcs(o), 0);
    const remaining = Math.max(0, MAX_ORDER_PCS - usedPcs);

    if (usedPcs + totalPcs > MAX_ORDER_PCS) {
      return {
        ok: false,
        remainingQuota: remaining,
        error: `Nomor ini sudah memesan ${usedPcs} pcs. Sisa kuota ${remaining} pcs, kurangi pesananmu.`,
      };
    }

    const ringkas = buildRingkas(cleanItems);
    const now = Date.now();
    const isDuplicate = orders.some(
      (o) =>
        normalizePhone(o.noHp) === noHp &&
        o.status !== 'Dibatalkan' &&
        o.motifRingkas === ringkas &&
        o.totalPcs === totalPcs &&
        now - (o.timestampMs || 0) < DUPLICATE_WINDOW_MS
    );
    if (isDuplicate) {
      return {
        ok: false,
        error: 'Pesanan yang sama baru saja tercatat dalam 2 menit terakhir. Mohon tunggu sebentar.',
      };
    }

    let maxNum = 0;
    for (const o of orders) {
      if (String(o.orderId || '').startsWith('SRD-')) {
        const n = Number(o.orderId.slice(4));
        if (!Number.isNaN(n) && n > maxNum) maxNum = n;
      }
    }

    const orderId = `SRD-${String(maxNum + 1).padStart(4, '0')}`;
    const totalHarga = totalPcs * HARGA_SATUAN;
    const newOrder = {
      orderId,
      waktu: formatWaktuSingkat(new Date()),
      timestampMs: now,
      nama,
      noHp,
      email,
      motifRingkas: ringkas,
      items: cleanItems,
      totalPcs,
      totalHarga,
      catatan,
      status: 'Menunggu WA',
    };

    writeLocalOrders([...orders, newOrder]);

    return {
      ok: true,
      mode: 'local',
      orderId,
      status: 'Menunggu WA',
      totalPcs,
      totalHarga,
      remainingQuota: Math.max(0, MAX_ORDER_PCS - (usedPcs + totalPcs)),
    };
  }

  try {
    const body = JSON.stringify({
      nama,
      noHp,
      email,
      catatan,
      items: cleanItems,
    });

    const res = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body,
    });

    if (!res.ok) {
      throw new Error(`Server merespons status ${res.status}.`);
    }

    const contentType = res.headers.get('content-type') || '';
    const text = await res.text();
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        error:
          'Server pencatatan pesanan belum bisa diakses publik (mengarah ke halaman login Google). Pastikan deployment Apps Script diatur ke "Who has access: Anyone".',
      };
    }

    const data = JSON.parse(text);
    if (!data?.ok) {
      return {
        ok: false,
        error: data?.error || 'Pesanan ditolak oleh server.',
        remainingQuota: data?.remainingQuota,
      };
    }

    return data;
  } catch (err) {
    return {
      ok: false,
      error:
        err?.message ||
        'Tidak dapat terhubung ke server pencatatan pesanan. Periksa koneksi internet Anda lalu coba lagi.',
    };
  }
}
