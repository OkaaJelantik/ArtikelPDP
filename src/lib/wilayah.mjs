import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const DEFAULT_GEOCODING_FILE = 'data/geocoding/lokasi.json';
export const DEFAULT_WILAYAH_DIR = 'web/public/batas-wilayah';

/** Baca cache geocoding `{ lokasi: { status, titik, ... } }`. Mengembalikan map nilai Lokasi → entri. */
export function bacaGeocoding(file = DEFAULT_GEOCODING_FILE) {
  const json = JSON.parse(readFileSync(file, 'utf8'));
  return json.lokasi ?? {};
}

function fiturDari(arg) {
  if (!arg) return [];
  if (arg.type === 'FeatureCollection') return arg.features ?? [];
  if (arg.type === 'Feature') return [arg];
  if (Array.isArray(arg)) return arg.flatMap(fiturDari);
  return [];
}

/**
 * Baca data batas wilayah dari:
 * - array/FeatureCollection Feature (langsung, dipakai test), atau
 * - path direktori berisi `*.geojson` per kabupaten, atau satu file GeoJSON.
 */
export function muatWilayah(arg = DEFAULT_WILAYAH_DIR) {
  if (typeof arg !== 'string') return fiturDari(arg);
  const stats = statSync(arg);
  if (stats.isDirectory()) {
    const files = readdirSync(arg).filter((f) => f.endsWith('.geojson')).sort();
    return files.flatMap((f) => fiturDari(JSON.parse(readFileSync(join(arg, f), 'utf8'))));
  }
  return fiturDari(JSON.parse(readFileSync(arg, 'utf8')));
}

/** Ray casting; titik di tepi cincin dianggap di dalam. */
function diDalamCincin(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (diSegmen(x, y, xi, yi, xj, yj)) return true;
    const potong = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (potong) inside = !inside;
  }
  return inside;
}

function diSegmen(x, y, x1, y1, x2, y2) {
  const len2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  if (len2 === 0) return x === x1 && y === y1;
  const cross = (x - x1) * (y2 - y1) - (y - y1) * (x2 - x1);
  if (Math.abs(cross) > 1e-12) return false;
  const dot = (x - x1) * (x2 - x1) + (y - y1) * (y2 - y1);
  return dot >= 0 && dot <= len2;
}

function diDalamPolygon({ lat, lng }, rings) {
  if (!rings.length || !diDalamCincin(lng, lat, rings[0])) return false;
  for (let i = 1; i < rings.length; i++) {
    if (diDalamCincin(lng, lat, rings[i])) return false;
  }
  return true;
}

/** Titik berada di dalam Feature Polygon/MultiPolygon (termasuk tepi)? */
export function titikDiDalamFitur(titik, feature) {
  const g = feature?.geometry;
  if (!g) return false;
  if (g.type === 'Polygon') return diDalamPolygon(titik, g.coordinates);
  if (g.type === 'MultiPolygon') return g.coordinates.some((rings) => diDalamPolygon(titik, rings));
  return false;
}

/**
 * Cari Region (desa/kelurahan) yang memuat titik. `fitur` = array Feature HDX
 * dengan properti `kode` (Kemendagri), `nama`, `kabupaten`.
 */
export function regionUntukTitik(titik, fitur) {
  for (const f of fitur) {
    if (!titikDiDalamFitur(titik, f)) continue;
    const p = f.properties ?? {};
    const kode = p.kode ?? p.adm4_srcid ?? null;
    const nama = p.nama ?? p.adm4_name ?? null;
    if (!kode || !nama) continue;
    return { kode: String(kode), nama: String(nama) };
  }
  return null;
}
