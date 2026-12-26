import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { geocodeLokasi, NOMINATIM_USER_AGENT } from '../src/lib/geocode.mjs';

function lokasiDi(kab, nama, tipe, kec, lat, lng) {
  return {
    osm_type: 'relation', osm_id: 100, name: nama, addresstype: tipe, category: 'boundary', type: 'administrative',
    lat: String(lat), lon: String(lng),
    display_name: nama + ', ' + kec + ', ' + kab + ', Bali, Indonesia',
    address: { [tipe === 'hamlet' ? 'hamlet' : 'village']: nama, town: kec, region: kab, state: 'Bali', country: 'Indonesia' },
  };
}

test('geocodeLokasi memakai cache tanpa memanggil jaringan', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'artikelpdp-geocode-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cacheFile = join(dir, 'lokasi.json');
  writeFileSync(cacheFile, JSON.stringify({
    lokasi: {
      'Ubud, Gianyar': { status: 'ok', titik: { lat: -8.5, lng: 115.2 }, kandidat: [], sumber: 'nominatim' },
    },
  }));

  let panggilan = 0;
  const hasil = await geocodeLokasi(['Ubud, Gianyar'], {
    cacheFile,
    fetchImpl: async () => { panggilan++; throw new Error('tidak boleh memanggil jaringan'); },
    sleep: async () => {},
    log: () => {},
  });

  assert.equal(panggilan, 0);
  assert.equal(hasil.cacheHit, 1);
  assert.equal(hasil.request, 0);
  const cache = JSON.parse(readFileSync(cacheFile, 'utf8'));
  assert.equal(cache.lokasi['Ubud, Gianyar'].status, 'ok');
});

test('geocodeLokasi memanggil Nominatim dengan parameter & User-Agent benar, berjeda ≥1 detik, dan mengklasifikasikan hasil', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'artikelpdp-geocode-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cacheFile = join(dir, 'lokasi.json');

  const jawaban = {
    'Desa Uji, Badung': [
      lokasiDi('Badung', 'Desa Uji', 'village', 'Kecamatan Uji', -8.51, 115.21),
      lokasiDi('Badung', 'Desa Uji', 'village', 'Kecamatan Uji', -8.52, 115.22),
    ],
    'Desa Ganda, Badung': [
      lokasiDi('Badung', 'Desa Ganda', 'village', 'Kecamatan A', -8.6, 115.1),
      lokasiDi('Badung', 'Desa Ganda', 'village', 'Kecamatan B', -8.7, 115.2),
    ],
    'Kampung Uji, Badung': [
      lokasiDi('Badung', 'Kampung Uji', 'hamlet', 'Kecamatan Uji', -8.4, 115.3),
    ],
  };

  const panggilan = [];
  const tidur = [];
  const fetchImpl = async (url, init) => {
    panggilan.push({ url: String(url), init });
    const q = new URL(url).searchParams.get('q');
    const nama = q.replace(/, Bali, Indonesia$/, '');
    return {
      ok: true,
      status: 200,
      async json() { return jawaban[nama] ?? []; },
    };
  };

  const hasil = await geocodeLokasi(
    ['Desa Uji, Badung', 'Desa Ganda, Badung', 'Kampung Uji, Badung', 'Badung', 'Jawa Timur', 'Bali (Umum)'],
    { cacheFile, fetchImpl, sleep: async (ms) => { tidur.push(ms); }, delayMs: 1100, log: () => {} },
  );

  // Nilai kabupaten saja tidak dikirim ke Nominatim: langsung ditandai ambigu untuk review.
  assert.equal(hasil.request, 3, 'hanya 3 nilai spesifik yang dikirim ke Nominatim');
  assert.equal(panggilan.length, 3);
  assert.equal(tidur.length, 2, 'jeda di antara request, bukan sebelum request pertama');
  for (const ms of tidur) assert.ok(ms >= 1000, `jeda harus ≥1 detik, dapat ${ms}`);

  const first = new URL(panggilan[0].url);
  assert.equal(first.origin + first.pathname, 'https://nominatim.openstreetmap.org/search');
  assert.equal(first.searchParams.get('format'), 'jsonv2');
  assert.equal(first.searchParams.get('countrycodes'), 'id');
  assert.ok(Number(first.searchParams.get('limit')) >= 1);
  assert.equal(panggilan[0].init.headers['User-Agent'], NOMINATIM_USER_AGENT);

  const cache = JSON.parse(readFileSync(cacheFile, 'utf8'));
  const desa = cache.lokasi['Desa Uji, Badung'];
  assert.equal(desa.status, 'ok');
  assert.deepEqual(desa.titik, { lat: -8.51, lng: 115.21 });
  assert.ok(desa.kandidat.length >= 1);

  const ganda = cache.lokasi['Desa Ganda, Badung'];
  assert.equal(ganda.status, 'ambigu');
  assert.equal(ganda.titik, null);
  assert.equal(ganda.kandidat.length, 2);

  const kampung = cache.lokasi['Kampung Uji, Badung'];
  assert.equal(kampung.status, 'ok');

  const kab = cache.lokasi['Badung'];
  assert.equal(kab.status, 'ambigu', 'nama kabupaten saja ditandai ambigu');
  assert.equal(kab.titik, null);

  assert.equal(cache.lokasi['Jawa Timur'].status, 'gagal');
  assert.equal(cache.lokasi['Jawa Timur'].titik, null);
  assert.equal(cache.lokasi['Bali (Umum)'].status, 'gagal');
  assert.equal(cache.lokasi['Bali (Umum)'].titik, null);
});

test('geocodeLokasi dengan refresh meminta ulang tetapi tidak menimpa entri manual', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'artikelpdp-geocode-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cacheFile = join(dir, 'lokasi.json');
  writeFileSync(cacheFile, JSON.stringify({
    lokasi: {
      'Manual, Badung': { status: 'ok', titik: { lat: -8.1, lng: 115.1 }, kandidat: [], sumber: 'manual' },
      'Uji, Badung': { status: 'ok', titik: { lat: -8.2, lng: 115.2 }, kandidat: [], sumber: 'nominatim' },
    },
  }));

  const diminta = [];
  const fetchImpl = async (url) => {
    const q = new URL(url).searchParams.get('q');
    diminta.push(q);
    return {
      ok: true, status: 200,
      async json() { return [lokasiDi('Badung', 'Uji', 'village', 'Kecamatan Uji', -8.9, 115.9)]; },
    };
  };

  const hasil = await geocodeLokasi(['Manual, Badung', 'Uji, Badung'], {
    cacheFile, refresh: true, fetchImpl, sleep: async () => {}, log: () => {},
  });

  assert.equal(hasil.request, 1);
  assert.equal(diminta.length, 1);
  assert.match(diminta[0], /^Uji, Badung/);
  const cache = JSON.parse(readFileSync(cacheFile, 'utf8'));
  assert.deepEqual(cache.lokasi['Manual, Badung'].titik, { lat: -8.1, lng: 115.1 });
  assert.equal(cache.lokasi['Manual, Badung'].sumber, 'manual');
  assert.deepEqual(cache.lokasi['Uji, Badung'].titik, { lat: -8.9, lng: 115.9 });
});
