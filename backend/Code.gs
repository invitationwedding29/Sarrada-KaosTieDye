/**
 * SARRADA v2 — Backend Pencatatan Pre-Order (Google Sheets + Apps Script)
 * Deploy sebagai Web App:
 *   Execute as: Me
 *   Who has access: Anyone
 *
 * Struktur Sheet:
 *   1. Pesanan : order_id | waktu | nama | no_hp | email | motif | ukuran | total_pcs | total_harga | status
 *   2. Item    : order_id | motif_nama | ukuran | jumlah | status
 *   3. Rekap   : matriks SUMIFS 3 motif × ukuran (non-Dibatalkan) + ringkasan + 2 grafik visualisasi
 */

const HARGA_SATUAN = 120000;
const MAX_ORDER_PCS = 19;
const PO_STATUS = 'buka'; // 'buka' | 'tutup'
const PO_TANGGAL_BUKA_ISO = '2026-12-10';
const PO_TANGGAL_TUTUP_ISO = '2027-01-31';
const PO_ESTIMASI_PENGERJAAN = '7–10 hari kerja';

const DUPLICATE_WINDOW_MS = 2 * 60 * 1000; // 2 menit
const VALID_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const STATUS_INITIAL = 'Menunggu WA';
const STATUS_CANCELLED = 'Dibatalkan';
const ORDER_STATUSES = ['Menunggu WA', 'Dalam Proses', 'Selesai', 'Dibatalkan'];

const MOTIF_LIST = [
  'Merah Biru',
  'Maroon Putih',
  'Kuning Hijau',
];

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function normalizePhone(rawPhone) {
  var digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.indexOf('0') === 0) return '62' + digits.slice(1);
  return digits;
}

function parseIsoDate(iso, endOfDay) {
  var parts = String(iso || '').split('-');
  if (parts.length !== 3) return null;
  var y = Number(parts[0]);
  var m = Number(parts[1]) - 1;
  var d = Number(parts[2]);
  return endOfDay ? new Date(y, m, d, 23, 59, 59, 999) : new Date(y, m, d, 0, 0, 0, 0);
}

function checkPoOpen() {
  if (PO_STATUS !== 'buka') return { open: false, reason: 'Pre-Order sedang ditutup.' };
  var now = new Date();
  var openDate = parseIsoDate(PO_TANGGAL_BUKA_ISO, false);
  var closeDate = parseIsoDate(PO_TANGGAL_TUTUP_ISO, true);
  if (openDate && now < openDate) return { open: false, reason: 'Pre-Order belum dibuka.' };
  if (closeDate && now > closeDate) return { open: false, reason: 'Periode Pre-Order telah berakhir.' };
  return { open: true, reason: '' };
}

function ensureSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var pesanan = ss.getSheetByName('Pesanan');
  if (!pesanan) {
    pesanan = ss.insertSheet('Pesanan');
    pesanan.appendRow([
      'order_id',
      'waktu',
      'nama',
      'no_hp',
      'email',
      'motif',
      'ukuran',
      'total_pcs',
      'total_harga',
      'status',
    ]);
    pesanan.setFrozenRows(1);
  }

  var itemSheet = ss.getSheetByName('Item');
  if (!itemSheet) {
    itemSheet = ss.insertSheet('Item');
    itemSheet.appendRow(['order_id', 'motif_nama', 'ukuran', 'jumlah', 'status']);
    itemSheet.setFrozenRows(1);
  }

  var rekap = ss.getSheetByName('Rekap');
  if (!rekap) {
    rekap = ss.insertSheet('Rekap');
    buildRekapFormulas(rekap);
  }

  return { ss: ss, pesanan: pesanan, itemSheet: itemSheet, rekap: rekap };
}

function buildRekapFormulas(rekap) {
  rekap.clear();
  rekap.getRange('A1:G1').setValues([['motif_nama', 'S', 'M', 'L', 'XL', 'XXL', 'Total Motif']]);

  for (var i = 0; i < MOTIF_LIST.length; i++) {
    var row = i + 2;
    var namaMotif = MOTIF_LIST[i];
    rekap.getRange(row, 1).setValue(namaMotif);

    for (var s = 0; s < VALID_SIZES.length; s++) {
      var colLetter = String.fromCharCode(66 + s); // B..F
      // SUMIFS motif_nama x ukuran untuk pesanan yang statusnya bukan Dibatalkan
      var formula =
        '=SUMIFS(Item!$D$2:$D, Item!$B$2:$B, $A' +
        row +
        ', Item!$C$2:$C, ' +
        colLetter +
        '$1, Item!$E$2:$E, "<>' +
        STATUS_CANCELLED +
        '")';
      rekap.getRange(row, 2 + s).setFormula(formula);
    }

    rekap.getRange(row, 7).setFormula('=SUM(B' + row + ':F' + row + ')');
  }

  var summaryStart = MOTIF_LIST.length + 4;
  rekap.getRange(summaryStart, 1).setValue('RINGKASAN (Status ≠ Dibatalkan)');
  rekap.getRange(summaryStart, 2).setValue('Nilai');
  rekap.getRange(summaryStart + 1, 1).setValue('Total Pesanan Aktif');
  rekap.getRange(summaryStart + 1, 2).setFormula('=COUNTIFS(Pesanan!A2:A,"<>",Pesanan!J2:J,"<>' + STATUS_CANCELLED + '")');
  rekap.getRange(summaryStart + 2, 1).setValue('Total Pcs Aktif');
  rekap.getRange(summaryStart + 2, 2).setFormula('=SUMIFS(Pesanan!H2:H,Pesanan!J2:J,"<>' + STATUS_CANCELLED + '")');
  rekap.getRange(summaryStart + 3, 1).setValue('Total Rupiah Aktif');
  rekap.getRange(summaryStart + 3, 2).setFormula('=SUMIFS(Pesanan!I2:I,Pesanan!J2:J,"<>' + STATUS_CANCELLED + '")');
  rekap.getRange(summaryStart + 3, 2).setNumberFormat('"Rp"#,##0');
}

function formatAllTables(pesanan, itemSheet, rekap) {
  var statusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(ORDER_STATUSES, true)
    .setAllowInvalid(false)
    .build();

  // Sheet Pesanan: header, border, mata uang, dropdown status
  pesanan.getRange(1, 1, 1, 10)
    .setBackground('#141414')
    .setFontColor('#ffffff')
    .setFontWeight('bold')
    .setHorizontalAlignment('center');
  pesanan.getRange(2, 9, 500, 1).setNumberFormat('"Rp"#,##0');
  pesanan.getRange(2, 10, 500, 1).setDataValidation(statusRule);
  pesanan.getRange(1, 1, Math.max(pesanan.getLastRow(), 2), 10)
    .setBorder(true, true, true, true, true, true, '#b3b3b3', SpreadsheetApp.BorderStyle.SOLID);

  // Sheet Item: header, border, dropdown status
  itemSheet.getRange(1, 1, 1, 5)
    .setBackground('#141414')
    .setFontColor('#ffffff')
    .setFontWeight('bold')
    .setHorizontalAlignment('center');
  itemSheet.getRange(2, 5, 500, 1).setDataValidation(statusRule);
  itemSheet.getRange(1, 1, Math.max(itemSheet.getLastRow(), 2), 5)
    .setBorder(true, true, true, true, true, true, '#b3b3b3', SpreadsheetApp.BorderStyle.SOLID);

  // Sheet Rekap: header, border, mata uang, grafik
  rekap.getRange('A1:G1')
    .setBackground('#141414')
    .setFontColor('#ffffff')
    .setFontWeight('bold')
    .setHorizontalAlignment('center');
  rekap.getRange(1, 1, MOTIF_LIST.length + 1, 7)
    .setBorder(true, true, true, true, true, true, '#b3b3b3', SpreadsheetApp.BorderStyle.SOLID);

  var summaryStart = MOTIF_LIST.length + 4;
  rekap.getRange(summaryStart, 1, 1, 2)
    .setBackground('#141414')
    .setFontColor('#ffffff')
    .setFontWeight('bold');
  rekap.getRange(summaryStart, 1, 4, 2)
    .setBorder(true, true, true, true, true, true, '#b3b3b3', SpreadsheetApp.BorderStyle.SOLID);
  rekap.getRange(summaryStart + 3, 2).setNumberFormat('"Rp"#,##0');

  // Hapus grafik lama agar tidak duplikat
  var oldCharts = rekap.getCharts();
  for (var ch = 0; ch < oldCharts.length; ch++) {
    rekap.removeChart(oldCharts[ch]);
  }

  // Grafik 1: Minat Pembeli per Model (Total Pcs)
  var chartModel = rekap.newChart()
    .setChartType(Charts.ChartType.COLUMN)
    .addRange(rekap.getRange(1, 1, MOTIF_LIST.length + 1, 1))
    .addRange(rekap.getRange(1, 7, MOTIF_LIST.length + 1, 1))
    .setOption('title', 'Minat Pembeli per Model (Total Pcs)')
    .setOption('legend', { position: 'none' })
    .setOption('colors', ['#141414'])
    .setOption('hAxis', { title: 'Model Kaos' })
    .setOption('vAxis', { title: 'Jumlah (pcs)', minValue: 0 })
    .setPosition(summaryStart + 6, 1, 0, 0)
    .build();
  rekap.insertChart(chartModel);

  // Grafik 2: Distribusi Ukuran per Model (S–XXL)
  var chartSizes = rekap.newChart()
    .setChartType(Charts.ChartType.COLUMN)
    .addRange(rekap.getRange(1, 1, MOTIF_LIST.length + 1, 6))
    .setOption('title', 'Distribusi Ukuran per Model (S–XXL)')
    .setOption('isStacked', true)
    .setOption('hAxis', { title: 'Model Kaos' })
    .setOption('vAxis', { title: 'Jumlah (pcs)', minValue: 0 })
    .setPosition(summaryStart + 6, 6, 0, 0)
    .build();
  rekap.insertChart(chartSizes);
}

/**
 * Jalankan fungsi ini SEKALI di Apps Script (tombol Run)
 * untuk membuat ulang tabel Rekap, border, format mata uang,
 * dropdown status manual, dan grafik visualisasi.
 */
function setupSheetsAndFormat() {
  var sheets = ensureSheets();
  buildRekapFormulas(sheets.rekap);
  formatAllTables(sheets.pesanan, sheets.itemSheet, sheets.rekap);
}

function getActiveUsage(pesananSheet, normalizedPhone) {
  var pRows = pesananSheet.getDataRange().getValues();
  var usedByPhone = 0;
  var maxOrderNum = 0;
  var recentOrders = [];

  for (var i = 1; i < pRows.length; i++) {
    var row = pRows[i];
    var orderId = String(row[0] || '').trim();
    var waktuRaw = row[1];
    var hp = normalizePhone(row[3]);
    var motifStr = String(row[5] || '');
    var ukuranStr = String(row[6] || '');
    var pcs = Number(row[7]) || 0;
    var status = String(row[9] || '').trim();

    if (orderId.indexOf('SRD-') === 0) {
      var num = Number(orderId.slice(4));
      if (!isNaN(num) && num > maxOrderNum) maxOrderNum = num;
    }

    if (status !== STATUS_CANCELLED && orderId) {
      if (normalizedPhone && hp === normalizedPhone) {
        usedByPhone += pcs;
        recentOrders.push({
          waktu: waktuRaw instanceof Date ? waktuRaw.getTime() : new Date(waktuRaw).getTime(),
          motif: motifStr,
          ukuran: ukuranStr,
          pcs: pcs,
        });
      }
    }
  }

  return {
    usedByPhone: usedByPhone,
    nextOrderNum: maxOrderNum + 1,
    recentOrders: recentOrders,
  };
}

function formatOrderId(num) {
  var padded = String(num);
  while (padded.length < 4) padded = '0' + padded;
  return 'SRD-' + padded;
}

function doGet(e) {
  var params = (e && e.parameter) || {};
  var action = String(params.action || '').toLowerCase();

  if (action === 'status') {
    var po = checkPoOpen();
    return jsonResponse({
      ok: true,
      poOpen: po.open,
      poStatus: PO_STATUS,
      tanggalBuka: PO_TANGGAL_BUKA_ISO,
      tanggalTutup: PO_TANGGAL_TUTUP_ISO,
      estimasi: PO_ESTIMASI_PENGERJAAN,
      reason: po.reason,
    });
  }

  if (action === 'quota') {
    var hp = normalizePhone(params.hp || '');
    if (!hp || hp.length < 9 || hp.length > 15) {
      return jsonResponse({ ok: false, error: 'Nomor HP tidak valid.' });
    }
    var sheets = ensureSheets();
    var usage = getActiveUsage(sheets.pesanan, hp);
    return jsonResponse({
      ok: true,
      maxOrderPcs: MAX_ORDER_PCS,
      usedPcs: usage.usedByPhone,
      remainingQuota: Math.max(0, MAX_ORDER_PCS - usage.usedByPhone),
    });
  }

  return jsonResponse({ ok: false, error: 'Action tidak dikenali.' });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: 'Server sedang sibuk memproses pesanan lain. Silakan coba lagi dalam beberapa detik.',
    });
  }

  try {
    var po = checkPoOpen();
    if (!po.open) return jsonResponse({ ok: false, error: po.reason });

    var rawBody = (e && e.postData && e.postData.contents) || '{}';
    var payload = JSON.parse(rawBody);

    var nama = String(payload.nama || '').trim();
    var noHp = normalizePhone(payload.noHp || '');
    var email = String(payload.email || '').trim();
    var items = Array.isArray(payload.items) ? payload.items : [];

    if (!nama) return jsonResponse({ ok: false, error: 'Nama pembeli wajib diisi.' });
    if (!noHp || noHp.length < 9 || noHp.length > 15 || noHp.indexOf('62') !== 0) {
      return jsonResponse({ ok: false, error: 'Nomor HP tidak valid. Gunakan awalan 08 atau 62.' });
    }
    if (!email) return jsonResponse({ ok: false, error: 'Email wajib diisi.' });
    if (items.length === 0) return jsonResponse({ ok: false, error: 'Keranjang pesanan tidak boleh kosong.' });

    var cleanItems = [];
    var totalPcs = 0;

    for (var i = 0; i < items.length; i++) {
      var rawItem = items[i];
      var motifNama = String(rawItem.motifNama || rawItem.motifId || '').trim();
      var ukuranObj = rawItem.ukuran || {};
      var itemSizes = {};
      var itemSum = 0;

      for (var s = 0; s < VALID_SIZES.length; s++) {
        var sz = VALID_SIZES[s];
        var q = Math.floor(Number(ukuranObj[sz]) || 0);
        if (q < 0) q = 0;
        itemSizes[sz] = q;
        itemSum += q;
      }

      if (itemSum > 0) {
        totalPcs += itemSum;
        cleanItems.push({ motifNama: motifNama, ukuran: itemSizes, jumlah: itemSum });
      }
    }

    if (totalPcs <= 0) return jsonResponse({ ok: false, error: 'Pilih minimal 1 pcs ukuran.' });

    var sheets = ensureSheets();
    var usage = getActiveUsage(sheets.pesanan, noHp);
    var remaining = Math.max(0, MAX_ORDER_PCS - usage.usedByPhone);

    if (usage.usedByPhone + totalPcs > MAX_ORDER_PCS) {
      return jsonResponse({
        ok: false,
        remainingQuota: remaining,
        error:
          'Kuota pesanan untuk nomor ini tidak mencukupi. Anda sudah memesan ' +
          usage.usedByPhone +
          ' pcs (sisa kuota: ' +
          remaining +
          ' pcs dari maks. ' +
          MAX_ORDER_PCS +
          ' pcs).',
      });
    }

    var motifStr = cleanItems.map(function (it) { return it.motifNama; }).join(', ');
    var ukuranStr = cleanItems
      .map(function (it) {
        var szList = VALID_SIZES.filter(function (s) { return (it.ukuran[s] || 0) > 0; })
          .map(function (s) { return s + ' x' + it.ukuran[s]; })
          .join(', ');
        return it.motifNama + ': ' + szList;
      })
      .join(' | ');

    var nowMs = Date.now();
    for (var r = 0; r < usage.recentOrders.length; r++) {
      var prev = usage.recentOrders[r];
      if (
        prev.motif === motifStr &&
        prev.ukuran === ukuranStr &&
        prev.pcs === totalPcs &&
        nowMs - prev.waktu < DUPLICATE_WINDOW_MS
      ) {
        return jsonResponse({
          ok: false,
          error: 'Pesanan yang sama baru saja tercatat dalam 2 menit terakhir. Mohon tunggu sebentar.',
        });
      }
    }

    var totalHarga = totalPcs * HARGA_SATUAN;
    var orderId = formatOrderId(usage.nextOrderNum);

    var pRow = sheets.pesanan.getLastRow() + 1;
    sheets.pesanan.getRange(pRow, 1, 1, 10).setValues([[
      orderId,
      new Date(),
      nama,
      noHp,
      email,
      motifStr,
      ukuranStr,
      totalPcs,
      totalHarga,
      STATUS_INITIAL,
    ]]);
    sheets.pesanan.getRange(pRow, 9).setNumberFormat('"Rp"#,##0');
    sheets.pesanan.getRange(pRow, 1, 1, 10)
      .setBorder(true, true, true, true, true, true, '#b3b3b3', SpreadsheetApp.BorderStyle.SOLID);

    var itemRows = [];
    for (var m = 0; m < cleanItems.length; m++) {
      var it = cleanItems[m];
      for (var z = 0; z < VALID_SIZES.length; z++) {
        var u = VALID_SIZES[z];
        var qItem = it.ukuran[u] || 0;
        if (qItem > 0) {
          itemRows.push([orderId, it.motifNama, u, qItem, STATUS_INITIAL]);
        }
      }
    }

    if (itemRows.length > 0) {
      var iRow = sheets.itemSheet.getLastRow() + 1;
      sheets.itemSheet.getRange(iRow, 1, itemRows.length, 5).setValues(itemRows);
      sheets.itemSheet.getRange(iRow, 1, itemRows.length, 5)
        .setBorder(true, true, true, true, true, true, '#b3b3b3', SpreadsheetApp.BorderStyle.SOLID);
    }

    return jsonResponse({
      ok: true,
      orderId: orderId,
      status: STATUS_INITIAL,
      totalPcs: totalPcs,
      totalHarga: totalHarga,
      remainingQuota: Math.max(0, MAX_ORDER_PCS - (usage.usedByPhone + totalPcs)),
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: 'Terjadi kesalahan saat memproses pesanan di server.',
    });
  } finally {
    lock.releaseLock();
  }
}
