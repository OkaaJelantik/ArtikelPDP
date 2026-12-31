import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../src/lib/db.mjs';
import { exportWeb } from '../src/lib/export-web.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));

const KOSONG = { type: 'FeatureCollection', features: [] };

const kolom = ['id', 'kategori', 'judul', 'ringkasan', 'penulis', 'tanggal', 'status', 'sumber', 'url', 'kunci', 'diperbarui', 'lokasi'];

function buatDb(rows) {
  const dir = mkdtempSync(join(tmpdir(), 'artikelpdp-web-'));
  const dbPath = join(dir, 'artikel.db');
  const db = openDb(dbPath);
  const insert = db.prepare(`INSERT INTO artikel (${kolom.join(',')}) VALUES (${kolom.map(() => '?').join(',')})`);
  for (const row of rows) {
    insert.run(...kolom.map((k) => row[k] ?? null));
  }
  return { dir, dbPath, db };
}

function artikel(overrides) {
  const judul = overrides.judul ?? 'Judul Uji';
  return {
    id: 1,
    kategori: 'Pura',
    judul,
    ringkasan: 'Ringkasan uji.',
    penulis: 'Penulis Uji',
    tanggal: '2026-10-13',
    status: 'publish',
    sumber: 'budayabali.com',
    url: `https://budayabali.com/id/${encodeURIComponent(judul.toLowerCase().replace(/\s+/g, '-'))}`,
    kunci: judul.toLowerCase(),
    diperbarui: '2026-10-14 00:00:00',
    lokasi: 'Besakih, Karangasem',
    ...overrides,
  };
}

test('export-web menulis Artikel dan ringkasan ke JSON statis', (t) => {
  const { dir, db } = buatDb([
    artikel({ id: 7, judul: 'Pura Besakih', ringkasan: 'Ringkasan artikel uji.', penulis: 'Ni Made Uji', tanggal: '2026-10-13', lokasi: 'Besakih, Karangasem' }),
  ]);
  t.after(() => { db.close(); rmSync(dir, { recursive: true, force: true }); });

  const outFile = join(dir, 'web', 'src', 'data', 'artikel.json');
  const hasil = exportWeb(db, { outFile, geocoding: {}, wilayah: KOSONG });

  assert.equal(hasil.outFile, outFile);
  assert.equal(hasil.totalArtikel, 1);
  assert.equal(hasil.denganTitikLokasi, 0);
  assert.equal(hasil.tanpaTitikLokasi, 1);
  assert.ok(existsSync(outFile));

  const json = JSON.parse(readFileSync(outFile, 'utf8'));
  assert.ok(!Number.isNaN(Date.parse(json.dibuat)));
  assert.equal(json.totalArtikel, 1);
  assert.equal(json.denganTitikLokasi, 0);
  assert.equal(json.tanpaTitikLokasi, 1);
  assert.deepEqual(json.artikel, [{
    id: 7,
    kategori: 'Pura',
    judul: 'Pura Besakih',
    ringkasan: 'Ringkasan artikel uji.',
    penulis: 'Ni Made Uji',
    tanggal: '2026-10-13',
    lokasi: 'Besakih, Karangasem',
    url: 'https://budayabali.com/id/pura-besakih',
    titikLokasi: null,
    region: null,
  }]);
});

test('export-web menulis diperbarui dari timestamp artikel.diperbarui terbaru di database', (t) => {
  const { dir, db } = buatDb([
    artikel({ id: 1, judul: 'Artikel Lama', diperbarui: '2026-10-14 00:00:00' }),
    artikel({ id: 2, judul: 'Artikel Baru', diperbarui: '2026-12-08 05:19:58' }),
    artikel({ id: 3, judul: 'Artikel Tengah', diperbarui: '2026-11-23 06:28:48' }),
  ]);
  t.after(() => { db.close(); rmSync(dir, { recursive: true, force: true }); });

  const outFile = join(dir, 'artikel.json');
  exportWeb(db, { outFile, geocoding: {}, wilayah: KOSONG });
  const json = JSON.parse(readFileSync(outFile, 'utf8'));

  assert.equal(json.diperbarui, '2026-12-08T05:19:58.000Z');
  // Kontrak Artikel tidak berubah: field diperbarui tidak ditambahkan ke tiap Artikel.
  for (const a of json.artikel) {
    assert.equal(a.diperbarui, undefined);
  }
});

test('export-web memilih timestamp valid terbaru walau ada baris tidak valid yang lebih besar secara leksikal', (t) => {
  const { dir, db } = buatDb([
    artikel({ id: 1, judul: 'Artikel Valid', diperbarui: '2026-12-08 05:19:58' }),
    artikel({ id: 2, judul: 'Artikel Rusak', diperbarui: 'zzzz-bukan-tanggal' }),
  ]);
  t.after(() => { db.close(); rmSync(dir, { recursive: true, force: true }); });

  const outFile = join(dir, 'artikel.json');
  exportWeb(db, { outFile, geocoding: {}, wilayah: KOSONG });
  const json = JSON.parse(readFileSync(outFile, 'utf8'));

  assert.equal(json.diperbarui, '2026-12-08T05:19:58.000Z');
});

test('export-web jatuh ke dibuat bila tidak ada timestamp artikel.diperbarui yang valid', (t) => {
  const { dir, db } = buatDb([
    artikel({ id: 1, judul: 'Artikel Tanpa Waktu', diperbarui: 'bukan-timestamp' }),
    artikel({ id: 2, judul: 'Artikel Kosong', diperbarui: '' }),
  ]);
  t.after(() => { db.close(); rmSync(dir, { recursive: true, force: true }); });

  const outFile = join(dir, 'artikel.json');
  exportWeb(db, { outFile, geocoding: {}, wilayah: KOSONG });
  const json = JSON.parse(readFileSync(outFile, 'utf8'));

  assert.equal(json.diperbarui, json.dibuat);
  assert.ok(!Number.isNaN(Date.parse(json.diperbarui)));
});

test('export-web jatuh ke dibuat bila tabel artikel kosong', (t) => {
  const { dir, db } = buatDb([]);
  t.after(() => { db.close(); rmSync(dir, { recursive: true, force: true }); });

  const outFile = join(dir, 'artikel.json');
  exportWeb(db, { outFile, geocoding: {}, wilayah: KOSONG });
  const json = JSON.parse(readFileSync(outFile, 'utf8'));

  assert.equal(json.diperbarui, json.dibuat);
});

test('export-web hanya mengekspor Artikel publish, urut tanggal terbaru, dan menghitung ringkasan', (t) => {
  const { dir, db } = buatDb([
    artikel({ id: 1, judul: 'Artikel Januari', tanggal: '2026-01-01' }),
    artikel({ id: 2, judul: 'Artikel Oktober', tanggal: '2026-10-13', lokasi: null }),
    artikel({ id: 3, judul: 'Artikel Draf Terbaru', tanggal: '2026-12-01', status: 'draft', lokasi: null }),
    artikel({ id: 4, judul: 'Artikel Mei', tanggal: '2025-05-05' }),
  ]);
  t.after(() => { db.close(); rmSync(dir, { recursive: true, force: true }); });

  const outFile = join(dir, 'artikel.json');
  const hasil = exportWeb(db, { outFile, geocoding: {}, wilayah: KOSONG });
  const json = JSON.parse(readFileSync(outFile, 'utf8'));

  assert.equal(hasil.totalArtikel, 3);
  assert.equal(hasil.denganTitikLokasi, 0);
  assert.equal(hasil.tanpaTitikLokasi, 3);
  assert.deepEqual(json.artikel.map((a) => a.id), [2, 1, 4]);
  assert.equal(json.artikel[0].lokasi, null);
  for (const a of json.artikel) {
    assert.equal(a.titikLokasi, null);
    assert.equal(a.region, null);
  }
});

test('perintah CLI export-web menulis data web dan mencetak ringkasan', (t) => {
  const { dir, dbPath, db } = buatDb([
    artikel({ id: 1, judul: 'Artikel Satu', tanggal: '2026-10-13' }),
    artikel({ id: 2, judul: 'Artikel Dua', tanggal: '2026-10-14', lokasi: null }),
    artikel({ id: 3, judul: 'Artikel Draf', tanggal: '2026-12-01', status: 'draft' }),
  ]);
  t.after(() => { db.close(); rmSync(dir, { recursive: true, force: true }); });

  const outFile = join(dir, 'web', 'artikel.json');
  const geocodingFile = join(dir, 'geocoding.json');
  const wilayahDir = join(dir, 'batas-wilayah');
  mkdirSync(wilayahDir, { recursive: true });
  writeFileSync(geocodingFile, JSON.stringify({ lokasi: {} }));
  writeFileSync(join(wilayahDir, 'uji.geojson'), JSON.stringify(KOSONG));
  const stdout = execFileSync(process.execPath, [
    'src/cli.mjs', 'export-web', '--db', dbPath, '--out', outFile,
    '--geocoding', geocodingFile, '--wilayah', wilayahDir,
  ], {
    cwd: root,
    encoding: 'utf8',
  });

  assert.match(stdout, /2 Artikel/);
  assert.match(stdout, /0 dengan Titik Lokasi/);
  assert.match(stdout, /2 tanpa Titik Lokasi/);
  assert.ok(existsSync(outFile));
  const json = JSON.parse(readFileSync(outFile, 'utf8'));
  assert.deepEqual(json.artikel.map((a) => a.id), [2, 1]);
});

function poligon(kode, nama, kabupaten, [barat, selatan, timur, utara]) {
  return {
    type: 'Feature',
    properties: { kode, nama, kabupaten, kecamatan: 'Kecamatan Uji' },
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [barat, selatan], [timur, selatan], [timur, utara], [barat, utara], [barat, selatan],
      ]],
    },
  };
}

test('export-web mengisi Titik Lokasi dan Region dari cache geocoding serta data wilayah uji', (t) => {
  const { dir, db } = buatDb([
    artikel({ id: 1, judul: 'Artikel Dalam Wilayah', tanggal: '2026-10-05', lokasi: 'Desa Uji, Jembrana' }),
    artikel({ id: 2, judul: 'Artikel Ambigu', tanggal: '2026-10-04', lokasi: 'Desa Ganda, Jembrana' }),
    artikel({ id: 3, judul: 'Artikel Umum', tanggal: '2026-10-03', lokasi: 'Bali (Umum)' }),
    artikel({ id: 4, judul: 'Artikel Kosong', tanggal: '2026-10-02', lokasi: null }),
    artikel({ id: 5, judul: 'Artikel Luar Bali', tanggal: '2026-10-01', lokasi: 'Jawa Timur' }),
    artikel({ id: 6, judul: 'Artikel Luar Wilayah', tanggal: '2026-09-30', lokasi: 'Desa Luar, Jembrana' }),
  ]);
  t.after(() => { db.close(); rmSync(dir, { recursive: true, force: true }); });

  const geocoding = {
    'Desa Uji, Jembrana': { status: 'ok', titik: { lat: -8.5, lng: 115.2 } },
    'Desa Ganda, Jembrana': { status: 'ambigu', titik: null, kandidat: [{ lat: -8.5, lng: 115.2 }] },
    'Desa Luar, Jembrana': { status: 'ok', titik: { lat: -8.5, lng: 120 } },
    'Bali (Umum)': { status: 'gagal', titik: null, alasan: 'umum' },
    'Jawa Timur': { status: 'gagal', titik: null, alasan: 'luar-bali' },
  };
  const wilayah = {
    type: 'FeatureCollection',
    features: [poligon('51.01.01.0001', 'Desa Uji', 'Kabupaten Jembrana', [115.1, -8.6, 115.3, -8.4])],
  };

  const outFile = join(dir, 'artikel.json');
  const hasil = exportWeb(db, { outFile, geocoding, wilayah });
  const json = JSON.parse(readFileSync(outFile, 'utf8'));

  assert.equal(hasil.totalArtikel, 6);
  assert.equal(hasil.denganTitikLokasi, 2);
  assert.equal(hasil.tanpaTitikLokasi, 4);
  assert.equal(json.totalArtikel, 6);
  assert.equal(json.denganTitikLokasi, 2);
  assert.equal(json.tanpaTitikLokasi, 4);

  const perId = Object.fromEntries(json.artikel.map((a) => [a.id, a]));
  assert.deepEqual(perId[1].titikLokasi, { lat: -8.5, lng: 115.2 });
  assert.deepEqual(perId[1].region, { kode: '51.01.01.0001', nama: 'Desa Uji' });

  for (const id of [2, 3, 4, 5]) {
    assert.equal(perId[id].titikLokasi, null, `Artikel ${id} tanpa Titik Lokasi`);
    assert.equal(perId[id].region, null, `Artikel ${id} tanpa Region`);
  }

  // Titik yang lolos geocoding tetapi di luar polygon Bali tetap punya Titik Lokasi, tanpa Region.
  assert.deepEqual(perId[6].titikLokasi, { lat: -8.5, lng: 120 });
  assert.equal(perId[6].region, null);
});

test('export-web menegakkan aturan null/umum/luar Bali walau cache manual berstatus ok', (t) => {
  const { dir, db } = buatDb([
    artikel({ id: 1, judul: 'Artikel Umum Palsu', tanggal: '2026-10-04', lokasi: 'Bali (Umum)' }),
    artikel({ id: 2, judul: 'Artikel Luar Bali Palsu', tanggal: '2026-10-03', lokasi: 'Jawa Timur' }),
    artikel({ id: 3, judul: 'Artikel Kabupaten Manual', tanggal: '2026-10-02', lokasi: 'Tabanan' }),
    artikel({ id: 4, judul: 'Artikel Spesifik Manual', tanggal: '2026-10-01', lokasi: 'Desa Uji, Jembrana' }),
  ]);
  t.after(() => { db.close(); rmSync(dir, { recursive: true, force: true }); });

  // Cache manual yang keliru menandai semuanya ok: export-web tetap memeriksa infoLokasi.
  const geocoding = {
    'Bali (Umum)': { status: 'ok', titik: { lat: -8.5, lng: 115.2 }, sumber: 'manual' },
    'Jawa Timur': { status: 'ok', titik: { lat: -8.5, lng: 115.2 }, sumber: 'manual' },
    Tabanan: { status: 'ok', titik: { lat: -8.5, lng: 115.2 }, sumber: 'manual' },
    'Desa Uji, Jembrana': { status: 'ok', titik: { lat: -8.5, lng: 115.2 }, sumber: 'manual' },
  };
  const wilayah = {
    type: 'FeatureCollection',
    features: [poligon('51.01.01.0001', 'Desa Uji', 'Kabupaten Jembrana', [115.1, -8.6, 115.3, -8.4])],
  };

  const outFile = join(dir, 'artikel.json');
  const hasil = exportWeb(db, { outFile, geocoding, wilayah });
  const json = JSON.parse(readFileSync(outFile, 'utf8'));
  const perId = Object.fromEntries(json.artikel.map((a) => [a.id, a]));

  for (const id of [1, 2]) {
    assert.equal(perId[id].titikLokasi, null, `Artikel ${id} tidak boleh punya Titik Lokasi`);
    assert.equal(perId[id].region, null, `Artikel ${id} tidak boleh punya Region`);
  }
  // jenis kabupaten/spesifik boleh memakai cache ok.
  assert.deepEqual(perId[3].titikLokasi, { lat: -8.5, lng: 115.2 });
  assert.deepEqual(perId[3].region, { kode: '51.01.01.0001', nama: 'Desa Uji' });
  assert.deepEqual(perId[4].titikLokasi, { lat: -8.5, lng: 115.2 });
  assert.deepEqual(perId[4].region, { kode: '51.01.01.0001', nama: 'Desa Uji' });
  assert.equal(hasil.denganTitikLokasi, 2);
  assert.equal(hasil.tanpaTitikLokasi, 2);
});
