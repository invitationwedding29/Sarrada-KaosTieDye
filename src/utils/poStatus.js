// Helper status Pre-Order otomatis berdasarkan tanggal & saklar manual PO_STATUS
import {
  PO_STATUS,
  PO_TANGGAL_BUKA_ISO,
  PO_TANGGAL_TUTUP_ISO,
} from '../config.js';

function parseLocalDate(isoDate, endOfDay = false) {
  if (!isoDate) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return null;
  return endOfDay
    ? new Date(y, m - 1, d, 23, 59, 59, 999)
    : new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function getPoScheduleState(now = new Date()) {
  const openDate = parseLocalDate(PO_TANGGAL_BUKA_ISO, false);
  const closeDate = parseLocalDate(PO_TANGGAL_TUTUP_ISO, true);

  if (PO_STATUS !== 'buka') {
    return { isOpen: false, reason: 'closed_manual', daysLeft: 0 };
  }

  if (openDate && now < openDate) {
    const msLeft = openDate.getTime() - now.getTime();
    const daysUntilOpen = Math.ceil(msLeft / (1000 * 60 * 60 * 24));
    return { isOpen: false, reason: 'not_started', daysLeft: daysUntilOpen };
  }

  if (closeDate && now > closeDate) {
    return { isOpen: false, reason: 'expired', daysLeft: 0 };
  }

  let daysLeft = 0;
  if (closeDate) {
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfClose = new Date(
      closeDate.getFullYear(),
      closeDate.getMonth(),
      closeDate.getDate()
    );
    daysLeft = Math.max(
      0,
      Math.round((startOfClose.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24))
    );
  }

  return { isOpen: true, reason: 'open', daysLeft };
}
