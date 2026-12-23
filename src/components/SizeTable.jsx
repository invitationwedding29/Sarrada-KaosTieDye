// Mengimpor ikon informasi dan data tabel ukuran universal dari config.js
import { Info } from 'lucide-react';
import { TABEL_UKURAN } from '../config';

// Tabel panduan ukuran universal (S-XXL) dengan keterangan baca sebelum memesan
export default function SizeTable({ ukuranList = TABEL_UKURAN }) {
  if (!ukuranList || ukuranList.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2.5 rounded-xl border border-sarrada-border bg-sarrada-gray p-3.5 text-xs text-sarrada-black sm:text-sm">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sarrada-black" />
        <p className="leading-relaxed">
          <span className="font-semibold">Mohon dibaca terlebih dahulu sebelum memesan:</span>{' '}
          Periksa detail ukuran di bawah ini dalam satuan sentimeter (cm) agar ukuran yang dipilih sesuai.
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-sarrada-border">
        <table className="w-full min-w-[460px] text-left text-xs sm:text-sm">
          <thead className="bg-sarrada-gray text-sarrada-black">
            <tr>
              <th className="px-4 py-3 font-semibold">Ukuran</th>
              <th className="px-4 py-3 font-semibold">Lebar Bahu</th>
              <th className="px-4 py-3 font-semibold">Lingkar Dada</th>
              <th className="px-4 py-3 font-semibold">Panjang Baju</th>
              <th className="px-4 py-3 font-semibold">Panjang Lengan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sarrada-border bg-white">
            {ukuranList.map((row) => (
              <tr key={row.size} className="hover:bg-sarrada-gray/60">
                <td className="px-4 py-2.5 font-bold text-sarrada-black">{row.size}</td>
                <td className="px-4 py-2.5 text-neutral-700">{row.lebarBahu}</td>
                <td className="px-4 py-2.5 text-neutral-700">{row.lingkarDada}</td>
                <td className="px-4 py-2.5 text-neutral-700">{row.panjangBaju}</td>
                <td className="px-4 py-2.5 text-neutral-700">{row.panjangLengan}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
