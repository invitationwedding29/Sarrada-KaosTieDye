# SARRADA v2 — Kaos Tie-Dye Pre-Order Store

Website e-commerce Pre-Order **SARRADA** (`React 19 + Vite 6 + Tailwind 3.4 + React Router 7`) dengan backend pencatatan pembeli berbasis **Google Sheets + Google Apps Script** (Web App) dan konfirmasi pesanan melalui **WhatsApp**.

---

## 1. Fitur Utama v2

### UI/UX & Aksesibilitas
- **Header Tipis Sticky (`src/components/Header.jsx`)**: Menampilkan logo SARRADA, tautan **Katalog** & **Cara Pesan**, tautan **Akun** (`/daftar`), dan ikon **Keranjang** (`/konfirmasi`) dengan badge jumlah pcs.
- **Tanpa Wajib Daftar di Awal**: Pembeli bebas memilih motif dan ukuran langsung dari Beranda maupun `/pesan`. Nama dan Nomor WhatsApp diminta di panel pesanan/konfirmasi, lalu disimpan otomatis ke `localStorage` agar terisi kembali pada kunjungan berikutnya.
- **Pemilih Ukuran Langsung di `MotifCard` (`src/components/MotifCard.jsx`)**: Stepper `S`–`XXL` dapat dibuka langsung di kartu tanpa harus masuk halaman detail. Di perangkat mobile, foto flat-lay dan foto model dapat diganti dengan **swipe** horizontal.
- **Progress Kuota (`src/components/QuotaBar.jsx`)**: Menampilkan `"x dari 19 pcs terpakai"` di panel pesanan, bar sticky mobile, dan halaman konfirmasi. Berubah menjadi `sarrada-danger` saat kuota penuh.
- **Countdown Pre-Order (`src/components/PreOrderBanner.jsx`)**: Menghitung sisa hari secara otomatis dari `PO_TANGGAL_TUTUP_ISO` (`"PO ditutup dalam N hari"` / `"Hari terakhir PO"` / `"Pre-Order Ditutup"`).
- **Nama Komersial Motif (`src/data/motifs.json`)**: Setiap motif mendukung field `nama_tampil` (mis. *Emerald Sunburst*, *Midnight Ember*) dan `stok_tersisa` opsional.
- **Halaman Struk (`/pesanan/:id`, `src/pages/ReceiptPage.jsx`)**: Setelah pesanan tercatat di server, keranjang dikosongkan otomatis dan pembeli diarahkan ke halaman struk yang menampilkan nomor pesanan (`SRD-0001`), status (`Menunggu WA`), rincian item, total, tombol **Kirim via WhatsApp**, dan tombol cadangan **Salin Pesan**.
- **Aksesibilitas & Reduced Motion**: Fokus keyboard `:focus-visible`, label terhubung `htmlFor`, `aria-label` pada seluruh stepper, area sentuh minimal `44px`, dan `@media (prefers-reduced-motion: reduce)`.

### Sistem Pembelian & Backend Google Sheets
- **Adapter API (`src/services/orderApi.js`)**: `submitOrder`, `getQuota`, `getPoStatus`. Mengirim `POST` dengan `Content-Type: text/plain;charset=utf-8` agar tidak memicu preflight CORS pada Google Apps Script. Lapisan ini siap diganti ke Supabase (`orders` & `order_items`) tanpa mengubah komponen UI.
- **Validasi Server (`backend/Code.gs`)**:
  - `LockService.getScriptLock()` mencegah race condition saat dua pesanan masuk bersamaan.
  - Kuota `19 pcs` dihitung per nomor HP yang dinormalisasi (`08…` → `62…`) dari seluruh pesanan aktif (status selain `Dibatalkan`).
  - Harga total dihitung ulang di server dari `HARGA_SATUAN`.
  - Nomor pesanan unik berformat `SRD-0001` diletakkan di **baris pertama** pesan WhatsApp.
  - Pencegahan pesanan ganda identik dari nomor sama dalam 2 menit.
  - Penutupan PO otomatis berdasarkan tanggal (`PO_TANGGAL_BUKA_ISO` / `PO_TANGGAL_TUTUP_ISO`) + saklar manual `PO_STATUS`.
  - Dukungan opsional `KUOTA_TOTAL_PO` dan `STOK_PER_MOTIF_UKURAN`.
  - `doGet` hanya mengembalikan sisa kuota nomor yang diminta (`?action=quota&hp=...`) dan status PO (`?action=status`), tidak pernah mengembalikan data pembeli lain.
- **Sheet Otomatis**: `Pesanan`, `Item`, dan `Rekap` (rumus `SUMIFS` motif × ukuran yang mengecualikan status `Dibatalkan`).
- **Status Pesanan**: `Menunggu WA`, `Dikonfirmasi`, `Lunas`, `Dibatalkan`.

---

## 2. Alur Pemesanan Wajib

1. Pembeli memilih motif & ukuran di Beranda (`MotifCard`), Detail Motif (`/motif/:id`), atau `/pesan`.
2. Pembeli mengisi **Nama** dan **Nomor WhatsApp** (plus **Email** opsional) di `/pesan` atau `/konfirmasi`.
3. Klien memanggil `submitOrder()` ke backend Google Apps Script.
   - **Jika gagal** (jaringan, kuota penuh, duplikat, PO tutup, atau `VITE_ORDER_API_URL` belum diisi): tampil pesan error jelas + tombol **Coba Lagi**. Keranjang **tidak** dikosongkan dan WhatsApp **tidak** dibuka.
   - **Jika sukses**: server mengembalikan `{ ok: true, orderId: "SRD-0001", status: "Menunggu WA" }`. Struk disimpan ke `localStorage`, keranjang dikosongkan otomatis, dan pembeli diarahkan ke `/pesanan/SRD-0001`.
4. Di halaman struk, pembeli menekan **Kirim via WhatsApp** untuk membuka `https://wa.me/6289657302899?text=...` dengan `Order ID : SRD-0001` di baris pertama pesan.

---

## 3. Format Pesan WhatsApp

```text
Order ID : SRD-0001
Halo, saya ingin memesan:

Nama     : Budi Santoso
No. HP   : 6281234567890
Email    : budi@email.com        <- hanya muncul jika diisi

Produk   : Kaos Tie-Dye
1. Emerald Sunburst  : M x1, L x2 (3 pcs)
2. Midnight Ember  : S x1, XXL x2 (3 pcs)

Jumlah   : 6 pcs
Catatan  : -
Harga    : Rp 120.000 x 6 = Rp 720.000

Mohon info ketersediaan dan cara pembayarannya. Terima kasih.
```

---

## 4. Instalasi, Deploy Backend, & Menjalankan

### Frontend
```powershell
npm install
Copy-Item .env.example .env
# Isi VITE_ORDER_API_URL di .env dengan URL Web App Apps Script
npm run dev
npm run build
```

### Backend (Google Sheets + Apps Script)
Ikuti langkah lengkap di [`backend/README-backend.md`](./backend/README-backend.md).

---

## 5. Keterbatasan
- **Ketergantungan URL API**: Selama `VITE_ORDER_API_URL` belum diisi di `.env`, tombol pencatatan pesanan di `/konfirmasi` akan menampilkan peringatan dan tidak membuka WhatsApp agar tidak ada pesanan yang tidak tercatat.
- **Konfirmasi Manual**: Pesanan yang masuk tercatat dengan status `Menunggu WA`. Penjual tetap harus memverifikasi chat WhatsApp dan mengubah kolom `status` di Sheet `Pesanan` secara manual (`Dikonfirmasi`, `Lunas`, atau `Dibatalkan`).
- **Riwayat Struk Lokal**: Halaman `/pesanan/:id` membaca snapshot struk dari `localStorage` perangkat pembeli (`sarrada_receipts`). Jika pembeli membuka tautan `/pesanan/SRD-0001` dari perangkat lain atau setelah menghapus data browser, struk tidak ditampilkan (tapi datanya tetap aman di Google Sheet penjual).
- **Skala Google Sheets**: Cocok untuk satu periode Pre-Order skala kecil–menengah. Untuk trafik tinggi atau multi-periode, migrasikan adapter `src/services/orderApi.js` ke Supabase.
- **Keterbatasan `wa.me`**: Jika pesan sangat panjang (URL > ~2000 karakter), browser dapat memotong teks; gunakan tombol **Salin Pesan WhatsApp** sebagai cadangan.
