import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
export const NOMINATIM_USER_AGENT = 'ArtikelPDP/0.1 (geocoding metadata Lokasi Artikel; https://budayabali.com)';
export const DEFAULT_GEOCODING_FILE = 'data/geocoding/lokasi.json';
export const DEFAULT_DELAY_MS = 1100;

// Nama kabupaten/kota Bali yang dikenal (dinormalisasi). `karangasem` dari situs
// Artikel ditulis "Karangasem"; HDX menulis "Karang Asem".
const KABUPATEN_BALI = new Set([
  'jembrana', 'tabanan', 'badung', 'gianyar', 'klungkung', 'bangli',
  'karangasem', 'karang asem', 'buleleng', 'denpasar', 'kota denpasar',
]);

const NORM = (s) => (s ?? '').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Nama kabupaten tanpa prefiks "Kabupaten/Kota" → bentuk kanonik. */
export function normKabupaten(s) {
  const k = NORM(s).replace(/^(kabupaten|kab|kota) /, '');
  return k === 'karang asem' ? 'karangasem' : k;
}

/**
 * Pecah nilai Lokasi menjadi jenis:
 * - `umum`: "Bali (Umum)" atau kosong
 * - `luar`: di luar Bali (mis. "Jawa Timur")
 * - `kabupaten`: hanya nama kabupaten ("Tabanan")
 * - `spesifik`: "Desa, Kabupaten"
 */
export function infoLokasi(nilai) {
  const teks = (nilai ?? '').trim();
  if (!teks || NORM(teks) === 'bali umum') return { jenis: 'umum' };
  const bagian = teks.split(',').map((s) => s.trim()).filter(Boolean);
  if (bagian.length >= 2) {
    const kab = normKabupaten(bagian[1]);
    if (!KABUPATEN_BALI.has(kab)) return { jenis: 'luar' };
    return { jenis: 'spesifik', nama: bagian[0], kab };
  }
  const kab = normKabupaten(teks);
  if (KABUPATEN_BALI.has(kab)) return { jenis: 'kabupaten', nama: teks, kab };
  return { jenis: 'luar' };
}

// Tingkatan kandidat Nominatim: desa/kelurahan dulu, lalu kampung, lalu pulau.
// Kecamatan (`town`) tidak dipakai sebagai titik karena region Artikel adalah
// desa/kelurahan; kandidat kecamatan saja ditandai ambigu.
const TINGKAT = [
  { nama: 'desa', tipe: ['village', 'suburb'] },
  { nama: 'kampung', tipe: ['hamlet', 'locality', 'isolated_dwelling', 'neighbourhood', 'quarter'] },
  { nama: 'pulau', tipe: ['island'] },
];
const TIPE_KECAMATAN = ['town', 'city', 'municipality'];

function kandidatDari(c) {
  return {
    nama: c.name ?? null,
    jenis: c.addresstype ?? null,
    kat: c.category ?? null,
    tipe: c.type ?? null,
    lat: Number(c.lat),
    lng: Number(c.lon),
    kecamatan: c.address?.town ?? c.address?.suburb ?? c.address?.city_district ?? null,
    kabupaten: c.address?.region ?? c.address?.county ?? c.address?.city ?? null,
    state: c.address?.state ?? null,
    osm: c.osm_type && c.osm_id ? `${c.osm_type}/${c.osm_id}` : null,
    display: c.display_name ?? null,
  };
}

function kelompokPerKecamatan(kandidat, info, tipe) {
  const cocok = kandidat.filter((c) => c.state === 'Bali'
    && info.kab === normKabupaten(c.kabupaten ?? '')
    && NORM(c.nama) === NORM(info.nama)
    && tipe.includes(c.jenis));
  const perKecamatan = new Map();
  for (const c of cocok) {
    const key = NORM(c.kecamatan ?? '');
    if (!perKecamatan.has(key)) perKecamatan.set(key, []);
    perKecamatan.get(key).push(c);
  }
  return [...perKecamatan.values()].map(
    (list) => list.find((c) => c.kat === 'boundary' && c.tipe === 'administrative') ?? list[0],
  );
}

/**
 * Klasifikasi murni kandidat Nominatim untuk satu nilai Lokasi.
 * `kandidatMentah` = respons `format=jsonv2` (array).
 * Aturan: satu desa/kelurahan dalam satu kecamatan → ok; beberapa kecamatan
 * dengan nama sama → ambigu; jika tak ada desa, coba kampung lalu pulau;
 * kecamatan saja → ambigu; tak ada yang cocok → gagal.
 */
export function klasifikasiKandidat(nilai, kandidatMentah) {
  const info = infoLokasi(nilai);
  const teks = (nilai ?? '').trim();
  if (info.jenis === 'umum') {
    return { status: 'gagal', titik: null, kandidat: [], alasan: 'umum', sumber: 'atribut' };
  }
  if (info.jenis === 'luar') {
    return { status: 'gagal', titik: null, kandidat: [], alasan: 'luar-bali', sumber: 'atribut' };
  }
  if (info.jenis === 'kabupaten') {
    return { status: 'ambigu', titik: null, kandidat: [], alasan: 'kabupaten-saja', sumber: 'atribut' };
  }

  const kandidat = (Array.isArray(kandidatMentah) ? kandidatMentah : []).map(kandidatDari);

  for (const tingkat of TINGKAT) {
    const kelompok = kelompokPerKecamatan(kandidat, info, tingkat.tipe);
    // Pulau: jika ada pulau dan juga kecamatan bernama sama (mis. Nusa Penida),
    // biarkan ambigu agar direview, jangan pilih otomatis.
    if (tingkat.nama === 'pulau') {
      const kecamatan = kelompokPerKecamatan(kandidat, info, TIPE_KECAMATAN);
      if (kelompok.length > 0 && kecamatan.length > 0) {
        return {
          status: 'ambigu',
          titik: null,
          kandidat: [...kelompok, ...kecamatan],
          alasan: 'pulau-dan-kecamatan',
          sumber: 'nominatim',
        };
      }
    }
    if (kelompok.length === 1) {
      const pilih = kelompok[0];
      return {
        status: 'ok',
        titik: { lat: pilih.lat, lng: pilih.lng },
        kandidat: [pilih, ...kelompok.slice(1)],
        alasan: tingkat.nama,
        sumber: 'nominatim',
      };
    }
    if (kelompok.length > 1) {
      return {
        status: 'ambigu',
        titik: null,
        kandidat: kelompok,
        alasan: `beberapa-${tingkat.nama}`,
        sumber: 'nominatim',
      };
    }
  }

  const kecamatan = kelompokPerKecamatan(kandidat, info, TIPE_KECAMATAN);
  if (kecamatan.length > 0) {
    return {
      status: 'ambigu',
      titik: null,
      kandidat: kecamatan,
      alasan: 'kecamatan-saja',
      sumber: 'nominatim',
    };
  }
  return { status: 'gagal', titik: null, kandidat: [], alasan: 'tidak-ditemukan', sumber: 'nominatim' };
}

function muatCache(cacheFile) {
  if (!existsSync(cacheFile)) return { lokasi: {} };
  const json = JSON.parse(readFileSync(cacheFile, 'utf8'));
  return { lokasi: json.lokasi ?? {} };
}

function tulisCache(cacheFile, cache) {
  mkdirSync(dirname(cacheFile), { recursive: true });
  writeFileSync(cacheFile, JSON.stringify(cache, null, 2) + '\n');
}

/**
 * Isi cache geocoding untuk daftar nilai Lokasi.
 * - Cache hit (sudah ada & bukan refresh) tidak memanggil jaringan.
 * - Entri `sumber: 'manual'` tidak pernah ditimpa.
 * - Request berurutan dengan jeda `delayMs` (≥1000 ms sesuai kebijakan Nominatim).
 * `fetchImpl` & `sleep` dapat diinjeksi untuk test (tanpa jaringan).
 */
export async function geocodeLokasi(
  nilais,
  {
    cacheFile = DEFAULT_GEOCODING_FILE,
    refresh = false,
    fetchImpl = globalThis.fetch,
    sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
    delayMs = DEFAULT_DELAY_MS,
    log = () => {},
  } = {},
) {
  const cache = muatCache(cacheFile);
  const total = nilais.length;
  let request = 0;
  let cacheHit = 0;
  let sudahMinta = false;

  for (const mentah of nilais) {
    const nilai = (mentah ?? '').trim();
    if (!nilai) continue;
    const lama = cache.lokasi[nilai];
    const manual = lama?.sumber === 'manual';
    // Entri manual tidak pernah ditimpa; cache hit tidak memanggil jaringan.
    if (manual || (lama && !refresh)) {
      cacheHit += 1;
      continue;
    }

    let entri;

    const info = infoLokasi(nilai);
    if (info.jenis === 'umum' || info.jenis === 'luar' || info.jenis === 'kabupaten') {
      entri = klasifikasiKandidat(nilai, []);
    } else {
      if (sudahMinta) await sleep(delayMs);
      sudahMinta = true;
      request += 1;
      try {
        const url = new URL(NOMINATIM_URL);
        url.searchParams.set('format', 'jsonv2');
        url.searchParams.set('addressdetails', '1');
        url.searchParams.set('limit', '5');
        url.searchParams.set('countrycodes', 'id');
        url.searchParams.set('accept-language', 'id');
        url.searchParams.set('q', `${nilai}, Bali, Indonesia`);
        const res = await fetchImpl(url, {
          headers: { 'User-Agent': NOMINATIM_USER_AGENT, Accept: 'application/json' },
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        entri = klasifikasiKandidat(nilai, await res.json());
      } catch (e) {
        log(`geocode gagal jaringan untuk "${nilai}": ${e.message}`);
        if (lama && lama.status === 'ok') {
          // Jangan turunkan entri ok yang sudah ada karena gangguan jaringan.
          continue;
        }
        entri = { status: 'gagal', titik: null, kandidat: [], alasan: 'jaringan', sumber: 'nominatim' };
      }
    }
    cache.lokasi[nilai] = entri;
    tulisCache(cacheFile, cache);
    log(`geocode: "${nilai}" → ${entri.status}${entri.titik ? '' : ` (${entri.alasan})`}`);
  }

  const jumlah = { ok: 0, ambigu: 0, gagal: 0 };
  for (const nilai of nilais) {
    const entri = cache.lokasi[(nilai ?? '').trim()];
    if (entri) jumlah[entri.status] = (jumlah[entri.status] ?? 0) + 1;
  }
  return { total, request, cacheHit, ...jumlah, cacheFile };
}
