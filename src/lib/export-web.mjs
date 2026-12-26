import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const DEFAULT_WEB_DATA_FILE = 'web/src/data/artikel.json';

// Kontrak data web Katalog (lihat web/README.md). Field Artikel mengikuti nama
// kolom DB; field turunan memakai camelCase. `titikLokasi`/`region` diisi #5.
export function exportWeb(db, { outFile = DEFAULT_WEB_DATA_FILE } = {}) {
  const rows = db.prepare(
    `SELECT id, kategori, judul, ringkasan, penulis, tanggal, lokasi, url
     FROM artikel
     WHERE status = 'publish'
     ORDER BY tanggal IS NULL, tanggal DESC, id DESC`,
  ).all();
  const artikel = rows.map((r) => ({
    id: r.id,
    kategori: r.kategori,
    judul: r.judul,
    ringkasan: r.ringkasan,
    penulis: r.penulis,
    tanggal: r.tanggal,
    lokasi: r.lokasi,
    url: r.url,
    titikLokasi: null,
    region: null,
  }));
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
