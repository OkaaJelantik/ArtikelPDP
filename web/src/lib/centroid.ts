import type { Geometry, Position } from 'geojson'
import type { TitikLokasi } from '@/types'
import type { KoleksiBatas } from '@/lib/batas-wilayah'
import { areaMencakupKode } from '@/lib/area'

interface CentroidLuas {
  lng: number
  lat: number
  /** Luas planar dalam derajat²; 0 bila geometri tidak punya luas. */
  area: number
}

function derajatSama(a: Position, b: Position): boolean {
  return a[0] === b[0] && a[1] === b[1]
}

function ringTanpaPenutup(ring: readonly Position[]): readonly Position[] {
  if (ring.length > 1 && derajatSama(ring[0], ring[ring.length - 1])) {
    return ring.slice(0, -1)
  }
  return ring
}

function rataRataTitik(titik: readonly Position[]): CentroidLuas {
  return {
    lng: titik.reduce((total, p) => total + p[0], 0) / titik.length,
    lat: titik.reduce((total, p) => total + p[1], 0) / titik.length,
    area: 0,
  }
}

/**
 * Centroid ring planar dengan rumus shoelace; orientasi ring tidak berpengaruh.
 * Ring degeneratif (luas 0) jatuh ke rata-rata titik.
 */
function centroidRing(ring: readonly Position[]): CentroidLuas | null {
  const titik = ringTanpaPenutup(ring)
  if (titik.length === 0) return null
  if (titik.length < 3) return rataRataTitik(titik)

  let area2 = 0
  let jumlahX = 0
  let jumlahY = 0
  for (let i = 0; i < titik.length; i += 1) {
    const [x0, y0] = titik[i]
    const [x1, y1] = titik[(i + 1) % titik.length]
    const silang = x0 * y1 - x1 * y0
    area2 += silang
    jumlahX += (x0 + x1) * silang
    jumlahY += (y0 + y1) * silang
  }

  const area = Math.abs(area2) / 2
  if (area === 0) return rataRataTitik(titik)
  // 6A = 3 * area2 (bertanda), sehingga tanda pembilang dan penyebut saling meniadakan.
  return { lng: jumlahX / (3 * area2), lat: jumlahY / (3 * area2), area }
}

/** Centroid satu Polygon: ring pertama batas luar, sisanya lubang. */
function centroidPoligon(rings: readonly (readonly Position[])[]): CentroidLuas | null {
  const luar = rings[0]
  if (!luar) return null
  const centroidLuar = centroidRing(luar)
  if (!centroidLuar) return null
  if (centroidLuar.area === 0) return centroidLuar

  let luas = centroidLuar.area
  let jumlahX = centroidLuar.lng * centroidLuar.area
  let jumlahY = centroidLuar.lat * centroidLuar.area

  for (const lubang of rings.slice(1)) {
    const centroidLubang = centroidRing(lubang)
    if (!centroidLubang || centroidLubang.area === 0) continue
    luas -= centroidLubang.area
    jumlahX -= centroidLubang.lng * centroidLubang.area
    jumlahY -= centroidLubang.lat * centroidLubang.area
  }

  if (luas <= 0) return centroidLuar
  return { lng: jumlahX / luas, lat: jumlahY / luas, area: luas }
}

function gabungCentroid(daftar: readonly CentroidLuas[]): CentroidLuas | null {
  if (daftar.length === 0) return null
  const totalLuas = daftar.reduce((total, c) => total + c.area, 0)
  if (totalLuas > 0) {
    return {
      lng: daftar.reduce((total, c) => total + c.lng * c.area, 0) / totalLuas,
      lat: daftar.reduce((total, c) => total + c.lat * c.area, 0) / totalLuas,
      area: totalLuas,
    }
  }
  const rata = rataRataTitik(daftar.map((c) => [c.lng, c.lat]))
  return rata
}

function centroidBerbobot(geometri: Geometry): CentroidLuas | null {
  switch (geometri.type) {
    case 'Point':
      return { lng: geometri.coordinates[0], lat: geometri.coordinates[1], area: 0 }
    case 'MultiPoint':
      return geometri.coordinates.length > 0 ? rataRataTitik(geometri.coordinates) : null
    case 'LineString':
      return geometri.coordinates.length > 0 ? rataRataTitik(geometri.coordinates) : null
    case 'MultiLineString':
      return geometri.coordinates.length > 0
        ? rataRataTitik(geometri.coordinates.flat())
        : null
    case 'Polygon':
      return centroidPoligon(geometri.coordinates)
    case 'MultiPolygon':
      return gabungCentroid(
        geometri.coordinates
          .map((rings) => centroidPoligon(rings))
          .filter((c): c is CentroidLuas => c !== null),
      )
    case 'GeometryCollection':
      return gabungCentroid(
        geometri.geometries
          .map((g) => centroidBerbobot(g))
          .filter((c): c is CentroidLuas => c !== null),
      )
    default:
      return null
  }
}

/**
 * Centroid geometri GeoJSON dalam koordinat peta `{ lat, lng }`. Poligon memakai
 * centroid luas (bukan tengah bbox); lubang dikurangkan; MultiPolygon dan
 * GeometryCollection ditimbang dengan luas masing-masing (tanpa luas, mis.
 * Point/garis, dipakai rata-rata).
 */
export function centroidGeometri(geometri: Geometry | null | undefined): TitikLokasi | null {
  if (!geometri) return null
  const hasil = centroidBerbobot(geometri)
  if (!hasil) return null
  return { lat: hasil.lat, lng: hasil.lng }
}

/** Centroid Region berdasarkan kode di koleksi batas wilayah; null bila tidak ada. */
export function centroidRegionDariKoleksi(
  koleksi: KoleksiBatas,
  kode: string,
): TitikLokasi | null {
  const fitur = koleksi.features.find((f) => f.properties.kode === kode)
  if (!fitur?.geometry) return null
  return centroidGeometri(fitur.geometry)
}

/**
 * Centroid gabungan semua Region desa/kelurahan yang termasuk dalam Area
 * (level desa, kecamatan, atau kabupaten), ditimbang dengan luas masing-masing
 * polygon. Null bila tidak ada fitur yang cocok.
 */
export function centroidWilayahDariKoleksi(
  koleksi: KoleksiBatas,
  kodeArea: string,
): TitikLokasi | null {
  const fitur = koleksi.features.filter((f) => areaMencakupKode(kodeArea, f.properties.kode))
  if (fitur.length === 0) return null
  const hasil = gabungCentroid(
    fitur
      .map((f) => (f.geometry ? centroidBerbobot(f.geometry) : null))
      .filter((c): c is CentroidLuas => c !== null),
  )
  if (!hasil) return null
  return { lat: hasil.lat, lng: hasil.lng }
}
