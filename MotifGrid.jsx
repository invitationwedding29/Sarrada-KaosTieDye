// Mengimpor komponen MotifCard untuk merender setiap motif tie-dye
import MotifCard from './MotifCard';

// Grid responsif daftar motif (nyaman dari 360px hingga desktop dengan stepper di dalam kartu)
export default function MotifGrid({ motifs }) {
  return (
    <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {motifs.map((motif) => (
        <MotifCard key={motif.id} motif={motif} />
      ))}
    </div>
  );
}
