// Komponen progress bar kuota pesanan ("x dari 19 pcs terpakai")
import { MAX_ORDER_PCS } from '../config';

export default function QuotaBar({ usedPcs = 0, maxPcs = MAX_ORDER_PCS, compact = false }) {
  const safeUsed = Math.max(0, Number(usedPcs) || 0);
  const ratio = Math.min(100, Math.round((safeUsed / maxPcs) * 100));
  const isFull = safeUsed >= maxPcs;

  return (
    <div className={compact ? 'w-full space-y-1' : 'w-full space-y-1.5'}>
      <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
        <span className={isFull ? 'font-bold text-sarrada-danger' : 'text-sarrada-muted'}>
          {safeUsed} dari {maxPcs} pcs terpakai
        </span>
        {isFull && (
          <span className="font-bold text-sarrada-danger">Penuh</span>
        )}
      </div>
      <div
        role="progressbar"
        aria-valuenow={safeUsed}
        aria-valuemin={0}
        aria-valuemax={maxPcs}
        aria-label={`${safeUsed} dari ${maxPcs} pcs kuota terpakai`}
        className="h-1.5 w-full overflow-hidden rounded-full bg-sarrada-gray"
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isFull ? 'bg-sarrada-danger' : 'bg-sarrada-black'
          }`}
          style={{ width: `${ratio}%` }}
        />
      </div>
    </div>
  );
}
