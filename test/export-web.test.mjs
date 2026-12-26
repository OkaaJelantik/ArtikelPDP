import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../src/lib/db.mjs';
import { exportWeb } from '../src/lib/export-web.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));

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
  const hasil = exportWeb(db, { outFile });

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

test('export-web hanya mengekspor Artikel publish, urut tanggal terbaru, dan menghitung ringkasan', (t) => {
  const { dir, db } = buatDb([
    artikel({ id: 1, judul: 'Artikel Januari', tanggal: '2026-01-01' }),
    artikel({ id: 2, judul: 'Artikel Oktober', tanggal: '2026-10-13', lokasi: null }),
    artikel({ id: 3, judul: 'Artikel Draf Terbaru', tanggal: '2026-12-01', status: 'draft', lokasi: null }),
    artikel({ id: 4, judul: 'Artikel Mei', tanggal: '2025-05-05' }),
  ]);
  t.after(() => { db.close(); rmSync(dir, { recursive: true, force: true }); });

  const outFile = join(dir, 'artikel.json');
  const hasil = exportWeb(db, { outFile });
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
  const stdout = execFileSync(process.execPath, ['src/cli.mjs', 'export-web', '--db', dbPath, '--out', outFile], {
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
