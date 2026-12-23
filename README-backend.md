# Panduan Deploy Backend SARRADA (Google Sheets + Apps Script)

Backend ini gratis, aman untuk skala satu periode Pre-Order, dan memungkinkan penjual memantau serta mengubah status pesanan langsung dari Google Sheets.

## 1. Membuat Google Sheet
1. Buka [Google Sheets](https://sheets.google.com) dan buat spreadsheet baru, misalnya beri nama **`SARRADA Pre-Order`**.
2. Tidak perlu membuat tab manual — `Code.gs` akan otomatis membuat 3 sheet saat request pertama masuk:
   - **`Pesanan`**: `order_id, waktu, nama, no_hp, email, motif_ringkas, total_pcs, total_harga, catatan, status`
   - **`Item`**: `order_id, motif_id, motif_nama, ukuran, jumlah`
   - **`Rekap`**: Matriks motif × ukuran (mengabaikan status `Dibatalkan`) + ringkasan total pesanan aktif, total pcs, dan total rupiah.

## 2. Memasang Google Apps Script
1. Di spreadsheet, klik menu **Extensions → Apps Script**.
2. Hapus isi default di editor (`Code.gs`), lalu salin dan tempel seluruh isi file [`backend/Code.gs`](./Code.gs).
3. Sesuaikan konstanta di bagian atas `Code.gs` bila perlu:
   - `HARGA_SATUAN` (wajib sama dengan `src/config.js`)
   - `MAX_ORDER_PCS` (default `19`)
   - `PO_STATUS`, `PO_TANGGAL_BUKA_ISO`, `PO_TANGGAL_TUTUP_ISO`
   - `KUOTA_TOTAL_PO` (opsional, default `null`)
   - `STOK_PER_MOTIF_UKURAN` (opsional, default `null`)
4. Tekan **Save** (`Ctrl+S`).

## 3. Deploy sebagai Web App
1. Klik tombol **Deploy → New deployment**.
2. Pilih jenis **Web app**.
3. Isi pengaturan berikut:
   - **Description**: `SARRADA Order API v2`
   - **Execute as**: **Me**
   - **Who has access**: **Anyone**
4. Klik **Deploy**, lalu selesaikan proses izin (*Authorize access*) dengan akun Google pemilik Sheet.
5. Salin **Web app URL** yang muncul (berakhiran `/exec`).

## 4. Menghubungkan ke Frontend
1. Di root proyek frontend, salin `.env.example` menjadi `.env`.
2. Tempel URL Web App ke variabel:
   ```env
   VITE_ORDER_API_URL=https://script.google.com/macros/s/XXXXXXXXXXXX/exec
   ```
3. Jalankan ulang `npm run dev` atau `npm run build` agar Vite membaca variabel environment baru tersebut.

## 5. Cara Mengelola Status Pesanan
Pada sheet **`Pesanan`**, ubah kolom `status` secara manual menggunakan salah satu nilai resmi:
- `Menunggu WA` (otomatis saat pesanan tercatat dari web)
- `Dikonfirmasi`
- `Lunas`
- `Dibatalkan` *(pesanan dengan status ini otomatis dikecualikan dari kuota 19 pcs per nomor HP maupun perhitungan di sheet `Rekap`)*

## 6. Pengujian Cepat Endpoint GET
- Cek status PO:
  `https://script.google.com/macros/s/XXXX/exec?action=status`
- Cek sisa kuota nomor HP (tidak pernah mengembalikan data pembeli lain):
  `https://script.google.com/macros/s/XXXX/exec?action=quota&hp=081234567890`

## 7. Catatan Migrasi ke Supabase
Jika skala bisnis membesar, Anda dapat mengganti isi [`src/services/orderApi.js`](../src/services/orderApi.js) saja tanpa mengubah komponen UI:
- Tabel `orders` ↔ Sheet `Pesanan`
- Tabel `order_items` ↔ Sheet `Item`
