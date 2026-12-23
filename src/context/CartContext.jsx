// Mengimpor createContext, useContext, useEffect, dan useState untuk keranjang lokal
import { createContext, useContext, useEffect, useState } from 'react';
// Mengimpor daftar ukuran, harga satuan, dan batas maksimal pcs per akun dari config.js
import { DAFTAR_UKURAN, HARGA_SATUAN, MAX_ORDER_PCS } from '../config';

const CART_STORAGE_KEY = 'sarrada_cart';
const RECEIPTS_STORAGE_KEY = 'sarrada_receipts';
const CartContext = createContext(null);

export function createEmptySizeMap() {
  const map = {};
  for (const sz of DAFTAR_UKURAN) {
    map[sz] = 0;
  }
  return map;
}

function sumSizes(ukuranObj) {
  return DAFTAR_UKURAN.reduce((acc, sz) => acc + (Number(ukuranObj[sz]) || 0), 0);
}

export function saveReceipt(receipt) {
  if (!receipt?.orderId) return;
  try {
    const raw = localStorage.getItem(RECEIPTS_STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const next = [receipt, ...list.filter((r) => r.orderId !== receipt.orderId)].slice(0, 20);
    localStorage.setItem(RECEIPTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Abaikan jika localStorage dibatasi browser
  }
}

export function getReceiptById(orderId) {
  try {
    const raw = localStorage.getItem(RECEIPTS_STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return list.find((r) => r.orderId === orderId) || null;
  } catch {
    return null;
  }
}

export function CartProvider({ children }) {
  const [storageError, setStorageError] = useState('');
  const [cartState, setCartState] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          items: Array.isArray(parsed.items) ? parsed.items : [],
          catatan: typeof parsed.catatan === 'string' ? parsed.catatan : '',
        };
      }
    } catch {
      // Abaikan jika browser membatasi localStorage
    }
    return { items: [], catatan: '' };
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartState));
      setStorageError('');
    } catch {
      setStorageError(
        'Penyimpanan browser diblokir. Keranjang akan hilang jika halaman dimuat ulang.'
      );
    }
  }, [cartState]);

  const totalPcs = cartState.items.reduce((sum, item) => sum + item.jumlah, 0);
  const totalHarga = totalPcs * HARGA_SATUAN;
  const remainingQuota = Math.max(0, MAX_ORDER_PCS - totalPcs);

  // Menambahkan motif ke keranjang dengan batasan awal UI 19 pcs per keranjang
  const addToCart = (motif, sizeCounts) => {
    const addedQty = sumSizes(sizeCounts);
    if (!motif || addedQty <= 0) {
      return { ok: false, error: 'Pilih minimal 1 ukuran.' };
    }

    if (totalPcs + addedQty > MAX_ORDER_PCS) {
      return {
        ok: false,
        error: `Batas pesanan 1 akun adalah kurang dari 20 pcs (maks. ${MAX_ORDER_PCS} pcs). Sisa kuota di keranjang: ${remainingQuota} pcs.`,
      };
    }

    const displayName = motif.nama_tampil || motif.nama;

    setCartState((prev) => {
      const existingIdx = prev.items.findIndex((i) => i.motifId === motif.id);
      if (existingIdx >= 0) {
        const updatedItems = prev.items.map((item, idx) => {
          if (idx !== existingIdx) return item;
          const mergedSizes = createEmptySizeMap();
          for (const sz of DAFTAR_UKURAN) {
            mergedSizes[sz] = (item.ukuran[sz] || 0) + (sizeCounts[sz] || 0);
          }
          return {
            ...item,
            motifNama: displayName,
            ukuran: mergedSizes,
            jumlah: sumSizes(mergedSizes),
          };
        });
        return { ...prev, items: updatedItems };
      }

      const cleanSizes = createEmptySizeMap();
      for (const sz of DAFTAR_UKURAN) {
        cleanSizes[sz] = Number(sizeCounts[sz]) || 0;
      }

      const newItem = {
        motifId: motif.id,
        motifNama: displayName,
        warna: motif.warna,
        ukuran: cleanSizes,
        jumlah: sumSizes(cleanSizes),
      };

      return { ...prev, items: [...prev.items, newItem] };
    });

    return { ok: true };
  };

  // Memperbarui jumlah per ukuran untuk motif tertentu sambil menjaga batas < 20 pcs
  const updateItemSizes = (motifId, newSizes) => {
    const cleanSizes = createEmptySizeMap();
    for (const sz of DAFTAR_UKURAN) {
      cleanSizes[sz] = Math.max(0, Number(newSizes[sz]) || 0);
    }
    const newItemQty = sumSizes(cleanSizes);
    const otherItemsQty = cartState.items
      .filter((item) => item.motifId !== motifId)
      .reduce((sum, item) => sum + item.jumlah, 0);

    if (otherItemsQty + newItemQty > MAX_ORDER_PCS) {
      return {
        ok: false,
        error: `Total pesanan 1 akun harus kurang dari 20 pcs (maks. ${MAX_ORDER_PCS} pcs).`,
      };
    }

    setCartState((prev) => {
      const nextItems = prev.items
        .map((item) => {
          if (item.motifId !== motifId) return item;
          return {
            ...item,
            ukuran: cleanSizes,
            jumlah: newItemQty,
          };
        })
        .filter((item) => item.jumlah > 0);
      return { ...prev, items: nextItems };
    });

    return { ok: true };
  };

  const removeItem = (motifId) => {
    setCartState((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.motifId !== motifId),
    }));
  };

  const setCatatan = (catatan) => {
    setCartState((prev) => ({ ...prev, catatan }));
  };

  const clearCart = () => {
    setCartState({ items: [], catatan: '' });
  };

  return (
    <CartContext.Provider
      value={{
        items: cartState.items,
        catatan: cartState.catatan,
        totalPcs,
        totalHarga,
        remainingQuota,
        storageError,
        addToCart,
        updateItemSizes,
        removeItem,
        setCatatan,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart harus digunakan di dalam CartProvider');
  }
  return ctx;
}
