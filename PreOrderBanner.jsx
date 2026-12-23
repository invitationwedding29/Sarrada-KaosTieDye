// Banner informasi Pre-Order dengan countdown otomatis dari PO_TANGGAL_TUTUP_ISO
import {
  PO_TANGGAL_BUKA,
  PO_TANGGAL_TUTUP,
  PO_ESTIMASI_PENGERJAAN,
} from '../config';
import { getPoScheduleState } from '../utils/poStatus';

export default function PreOrderBanner() {
  const poState = getPoScheduleState();

  let statusLabel = 'Pre-Order Ditutup';
  let detailText = 'Pemesanan batch saat ini sedang ditutup.';

  if (poState.isOpen) {
    statusLabel = 'Pre-Order Dibuka';
    const countdown =
      poState.daysLeft === 0
        ? 'Hari terakhir PO'
        : `PO ditutup dalam ${poState.daysLeft} hari`;
    detailText = `${countdown} (${PO_TANGGAL_BUKA} – ${PO_TANGGAL_TUTUP}) • Estimasi ${PO_ESTIMASI_PENGERJAAN}`;
  } else if (poState.reason === 'not_started') {
    statusLabel = 'Segera Dibuka';
    detailText = `Dibuka dalam ${poState.daysLeft} hari (${PO_TANGGAL_BUKA} – ${PO_TANGGAL_TUTUP})`;
  } else if (poState.reason === 'expired') {
    statusLabel = 'Pre-Order Ditutup';
    detailText = `Periode PO berakhir pada ${PO_TANGGAL_TUTUP}.`;
  }

  return (
    <section
      aria-label="Informasi Pre-Order"
      className="border-b border-sarrada-border bg-sarrada-gray"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs sm:px-6 sm:text-sm lg:px-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-block rounded-full px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white ${
              poState.isOpen ? 'bg-sarrada-black' : 'bg-sarrada-danger'
            }`}
          >
            {statusLabel}
          </span>
          <span className="font-medium text-sarrada-black">{detailText}</span>
        </div>
      </div>
    </section>
  );
}
