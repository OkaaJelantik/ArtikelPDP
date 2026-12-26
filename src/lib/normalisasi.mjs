// Normalisasi teks bersama untuk pencocokan nama wilayah (geocode + parser batas).
// Huruf kecil, buang diakritik, non-alfanumerik jadi spasi, rapikan spasi.

export function norm(s) {
  return (s ?? '').toString().toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Nama kabupaten tanpa prefiks "Kabupaten/Kota" → bentuk kanonik. */
export function normKabupaten(s) {
  const k = norm(s).replace(/^(kabupaten|kab|kota) /, '');
  return k.replace(/karang asem/g, 'karangasem');
}

/** Bentuk rapat tanpa spasi untuk pencocokan nama yang longgar (mis. "Desa Uji" ↔ "desauji"). */
export function squash(s) {
  return norm(s).replace(/\s+/g, '');
}
