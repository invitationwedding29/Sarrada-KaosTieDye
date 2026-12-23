import data from './motifs.json';

// Tambahkan base path (mis. /Sarrada-KaosTieDye/) ke semua path gambar
const BASE = import.meta.env.BASE_URL;
const fix = (v) => {
  if (typeof v === 'string') return v.startsWith('/images/') ? BASE + v.slice(1) : v;
  if (Array.isArray(v)) return v.map(fix);
  if (v && typeof v === 'object')
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)]));
  return v;
};

export default fix(data);
