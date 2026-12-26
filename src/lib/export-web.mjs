import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { DEFAULT_GEOCODING_FILE, DEFAULT_WILAYAH_DIR } from './paths.mjs';
import { infoLokasi } from './geocode.mjs';
import { bacaGeocoding, muatWilayah, regionUntukTitik } from './wilayah.mjs';

export const DEFAULT_WEB_DATA_FILE = 'web/src/data/artikel.json';

// Status cache geocoding yang menghasilkan Titik Lokasi. `ambigu` dan `gagal`
// sengaja tidak dipakai: nilai ambigu menunggu review manual.
const STATUS_BERI_TITIK = new Set(['ok']);

function titikDariEntri(lokasi, entri) {
  // Aturan null/"Bali (Umum)"/luar Bali ditegakkan di sini, tidak hanya lewat
  // status cache: entri manual yang keliru berstatus ok tetap tidak memberi titik.
  const jenis = infoLokasi(lokasi).jenis;
  if (jenis === 'umum' || jenis === 'luar') return null;
  if (!entri || !STATUS_BERI_TITIK.has(entri.status)) return null;
  const titik = entri.titik;
  if (!titik || typeof titik.lat !== 'number' || typeof titik.lng !== 'number') return null;
  if (!Number.isFinite(titik.lat) || !Number.isFinite(titik.lng)) return null;
  return { lat: titik.lat, lng: titik.lng };
}

// Kontrak data web Katalog (lihat web/README.md). Field Artikel mengikuti nama
// kolom DB; field turunan memakai camelCase. `titikLokasi`/`region` diisi #5.
export function exportWeb(
  db,
  {
    outFile = DEFAULT_WEB_DATA_FILE,
    geocoding = bacaGeocoding(DEFAULT_GEOCODING_FILE),
    wilayah = muatWilayah(DEFAULT_WILAYAH_DIR),
  } = {},
) {
  const fitur = Array.isArray(wilayah) ? wilayah : muatWilayah(wilayah);
  const rows = db.prepare(
    `SELECT id, kategori, judul, ringkasan, penulis, tanggal, lokasi, url
     FROM artikel
     WHERE status = 'publish'
     ORDER BY tanggal IS NULL, tanggal DESC, id DESC`,
  ).all();
  const artikel = rows.map((r) => {
    const titikLokasi = r.lokasi == null ? null : titikDariEntri(r.lokasi, geocoding[r.lokasi?.trim()]);
    const region = titikLokasi ? regionUntukTitik(titikLokasi, fitur) : null;
    return {
      id: r.id,
      kategori: r.kategori,
      judul: r.judul,
      ringkasan: r.ringkasan,
      penulis: r.penulis,
      tanggal: r.tanggal,
      lokasi: r.lokasi,
      url: r.url,
      titikLokasi,
      region,
    };
  });
  const denganTitikLokasi = artikel.filter((a) => a.titikLokasi !== null).length;
  const data = {
    dibuat: new Date().toISOString(),
    totalArtikel: artikel.length,
    denganTitikLokasi,
    tanpaTitikLokasi: artikel.length - denganTitikLokasi,
    artikel,
  };
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, JSON.stringify(data, null, 2) + '\n');
  return {
    outFile,
    totalArtikel: data.totalArtikel,
    denganTitikLokasi: data.denganTitikLokasi,
    tanpaTitikLokasi: data.tanpaTitikLokasi,
  };
}
