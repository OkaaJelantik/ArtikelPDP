#!/usr/bin/env node
// Bangun data batas wilayah turunan Bali dari HDX COD-AB Admin 4.
//
// Sumber:
//   - Geometri: HDX COD-AB Indonesia Admin 4 (OCHA/BPS), CC BY 3.0 IGO.
//     Unduh https://data.humdata.org/dataset/cod-ab-idn → idn_admin_boundaries.geojson.zip
//     → idn_admin4.geojson, lalu saring Bali:
//       npx --yes mapshaper -i idn_admin4.geojson -filter 'adm1_name=="Bali"' -o bali_admin4.geojson
//   - Kode & nama resmi desa/kelurahan: daftar kode Kemendagri
//     (cahyadsn/wilayah, db/wilayah.sql, Kepmendagri No 300.2.2-2138 Tahun 2025),
//     dicocokkan ke fitur HDX lewat nama desa + kecamatan + kabupaten.
//
// Hasil: <out>/<kodeKab>.geojson (satu file per kabupaten/kota) + <out>/index.json.
// Fitur hasil: properti { kode, nama, kabupaten, kecamatan, kodeSumber }.
// `kodeSumber` = adm4_srcid HDX tanpa prefiks "ID" (bukan kode Kemendagri resmi;
// HDX memakai penomoran sendiri).
//
// Pemakaian:
//   node scripts/bangun-batas-wilayah.mjs --hdx bali_admin4.geojson --kode wilayah.sql
//        [--out web/public/batas-wilayah] [--simplify 10%]

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
};
const HDX = arg('hdx');
const KODE = arg('kode');
const OUT = arg('out', 'web/public/batas-wilayah');
const SIMPLIFY = arg('simplify', '10%');
if (!HDX || !KODE) {
  console.error('Pemakaian: node scripts/bangun-batas-wilayah.mjs --hdx <bali_admin4.geojson> --kode <wilayah.sql> [--out dir] [--simplify 10%]');
  process.exit(1);
}

const norm = (s) => (s ?? '').toString().toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const alias = (s) => norm(s).replace(/^(kabupaten|kota|kab) /, '')
  .replace(/karang asem/g, 'karangasem').replace(/nusapenida/g, 'nusa penida');
const squash = (s) => alias(s).replace(/\s+/g, '');

// Variasi ejaan HDX <-> daftar Kemendagri (kode resmi). Kunci: namanama HDX
// dinormalkan (huruf kecil, spasi dibuang) di dalam kecamatan/kabupaten tsb.
const ALIAS = {
  '51.01.04.2003': 'Blimbingsari', // Belimbingsari
  '51.02.04.2001': 'Tibubiyu', // Tibubiu
  '51.02.07.2014': 'Dauh Puri', // Marga Dauh Puri
  '51.02.07.2013': 'Dajan Puri', // Marga Dajan Puri
  '51.02.08.2009': 'Mengeste', // Mengesta
  '51.02.08.2016': 'Tegalinggah', // Tegallinggah
  '51.03.03.2015': 'Mekar Bhuana', // Mekar Bhuwana
  '51.03.03.2016': 'Dauh Yeh Cani', // Abiansemal Dauh Yeh Cani
  '51.04.05.2003': 'Singekerta', // Singakerta
  '51.04.07.2009': 'Beresela', // Bresela
  '51.05.03.1013': 'Semarapura Kelod', // Semarapura Klod
  '51.05.03.1012': 'Semarapura Kelod Kangin', // Semarapura Klod Kangin
  '51.06.04.2030': 'Serahi', // Serai
  '51.06.04.2046': 'Siyakin', // Siakin
  '51.07.04.2010': 'Tegallinggah', // Tegalinggah
  '51.07.05.2010': 'Kerta Mandala', // Kertha Mandala
  '51.07.05.2009': 'Purwakerti', // Purwa Kerthi
  '51.08.03.2002': 'Tista', // Dapdap Putih (Desa Tista berganti nama 2023)
  '51.08.04.2001': 'Banyusri', // Banyuseri
  '51.71.02.2001': 'Dangin Puri Klod', // Dangin Puri Kelod
  '51.71.03.2001': 'Padangsambian Klod', // Padangsambian Kelod
  '51.71.03.2002': 'Pemecutan Klod', // Pemecutan Kelod
  '51.71.03.2004': 'Dauh Puri Klod', // Dauh Puri Kelod
};

// --- baca daftar kode Kemendagri ---
const sql = readFileSync(KODE, 'utf8');
const rows = [...sql.matchAll(/\('([0-9.]+)','((?:[^'\\]|\\.)*)'\)/g)]
  .map((m) => ({ kode: m[1], nama: m[2].replace(/\\'/g, "'").replace(/\\\\/g, '\\') }));
const namaByKode = new Map(rows.map((r) => [r.kode, r.nama]));
const desaResmi = rows.filter((r) => r.kode.startsWith('51.') && r.kode.split('.').length === 4);
const petaKode = new Map(); // hindari duplikat nama dalam kecamatan
for (const r of desaResmi) petaKode.set(r.kode, r);

function cariKodeResmi(adm2, adm3, adm4) {
  const kab = alias(adm2);
  const kec = alias(adm3);
  for (const r of desaResmi) {
    const parts = r.kode.split('.');
    const kabR = alias(namaByKode.get(parts.slice(0, 2).join('.')));
    const kecR = alias(namaByKode.get(parts.slice(0, 3).join('.')));
    if (kabR !== kab || kecR !== kec) continue;
    if (squash(r.nama) === squash(adm4) || (ALIAS[r.kode] && squash(ALIAS[r.kode]) === squash(adm4))) {
      return r;
    }
  }
  return null;
}

const NAMA_KAB = {
  Jembrana: { kode: '5101', nama: 'Kabupaten Jembrana' },
  Tabanan: { kode: '5102', nama: 'Kabupaten Tabanan' },
  Badung: { kode: '5103', nama: 'Kabupaten Badung' },
  Gianyar: { kode: '5104', nama: 'Kabupaten Gianyar' },
  Klungkung: { kode: '5105', nama: 'Kabupaten Klungkung' },
  Bangli: { kode: '5106', nama: 'Kabupaten Bangli' },
  'Karang Asem': { kode: '5107', nama: 'Kabupaten Karangasem' },
  Buleleng: { kode: '5108', nama: 'Kabupaten Buleleng' },
  'Kota Denpasar': { kode: '5171', nama: 'Kota Denpasar' },
};

// --- ekstrak + sederhanakan + pecah per kabupaten lewat mapshaper ---
const tmp = mkdtempSync(join(tmpdir(), 'batas-wilayah-'));
try {
  execFileSync('npx', [
    '--yes', 'mapshaper',
    '-i', HDX,
    '-filter-fields', 'adm4_srcid,adm4_name,adm3_name,adm2_name,adm2_srcid',
    '-simplify', SIMPLIFY, 'keep-shapes',
    '-split', 'adm2_srcid',
    '-o', 'format=geojson', 'precision=0.00001', `${tmp}/`,
  ], { stdio: 'inherit' });

  mkdirSync(OUT, { recursive: true });
  const kabupaten = [];
  const dipakai = new Set();
  let total = 0;

  for (const file of readdirSync(tmp).filter((f) => f.endsWith('.json')).sort()) {
    const fc = JSON.parse(readFileSync(join(tmp, file), 'utf8'));
    const fitur = [];
    let kab;
    for (const f of fc.features) {
      const p = f.properties;
      const kabIni = NAMA_KAB[p.adm2_name];
      if (!kabIni) throw new Error(`Kabupaten tidak dikenal: ${p.adm2_name}`);
      if (kab && kab.kode !== kabIni.kode) throw new Error(`File ${file} mencampur kabupaten`);
      kab = kabIni;
      const kabNama = kab.nama;
      const resmi = cariKodeResmi(p.adm2_name, p.adm3_name, p.adm4_name);
      if (!resmi) throw new Error(`Tidak ada kode Kemendagri untuk ${p.adm4_name}, ${p.adm3_name}, ${p.adm2_name}`);
      if (dipakai.has(resmi.kode)) throw new Error(`Kode ganda: ${resmi.kode}`);
      dipakai.add(resmi.kode);
      fitur.push({
        type: 'Feature',
        properties: {
          kode: resmi.kode,
          nama: resmi.nama,
          kabupaten: kabNama,
          kecamatan: namaByKode.get(resmi.kode.split('.').slice(0, 3).join('.')) ?? p.adm3_name,
          kodeSumber: p.adm4_srcid.replace(/^ID/, ''),
        },
        geometry: f.geometry,
      });
    }
    // bbox [barat, selatan, timur, utara]
    let w = Infinity; let s = Infinity; let e = -Infinity; let n = -Infinity;
    const telusur = (c) => {
      if (typeof c[0] === 'number') {
        if (c[0] < w) w = c[0]; if (c[0] > e) e = c[0];
        if (c[1] < s) s = c[1]; if (c[1] > n) n = c[1];
      } else for (const x of c) telusur(x);
    };
    for (const f of fitur) telusur(f.geometry.coordinates);

    const kodeKab = kab.kode;
    const kabNama = kab.nama;
    const berkas = `${kodeKab}.geojson`;
    writeFileSync(join(OUT, berkas), JSON.stringify({ type: 'FeatureCollection', features: fitur }));
    kabupaten.push({ kode: kodeKab, nama: kabNama, berkas, jumlah: fitur.length, bbox: [w, s, e, n] });
    total += fitur.length;
    console.log(`${berkas}: ${fitur.length} wilayah`);
  }

  if (total !== 716) throw new Error(`Jumlah desa/kelurahan ${total}, harus 716`);
  kabupaten.sort((a, b) => a.kode.localeCompare(b.kode));
  const index = {
    versi: 1,
    sumber: 'HDX COD-AB Indonesia Admin 4 (OCHA/BPS) — ekstrak Bali; kode & nama wilayah mengikuti Kepmendagri (daftar kode Kemendagri, cahyadsn/wilayah 2026)',
    sumberGeometri: 'HDX COD-AB Indonesia Admin 4 (OCHA/BPS)',
    sumberKode: 'Kode Kemendagri, Kepmendagri No 300.2.2-2138 Tahun 2025 (cahyadsn/wilayah)',
    url: 'https://data.humdata.org/dataset/cod-ab-idn',
    lisensi: 'CC BY 3.0 IGO',
    atribusi: 'Batas wilayah: OCHA/BPS — HDX COD-AB Indonesia (Admin 4), CC BY 3.0 IGO',
    disederhanakan: SIMPLIFY,
    total,
    kabupaten,
  };
  writeFileSync(join(OUT, 'index.json'), JSON.stringify(index, null, 2) + '\n');
  console.log(`index.json: ${kabupaten.length} kabupaten/kota, ${total} desa/kelurahan`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
