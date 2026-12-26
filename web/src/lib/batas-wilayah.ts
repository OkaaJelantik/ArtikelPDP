import type { FeatureCollection, Geometry } from 'geojson'

export interface PropertiBatas {
  kode: string
  nama: string
  kabupaten: string
  kecamatan: string
  kodeSumber?: string
}

export type KoleksiBatas = FeatureCollection<Geometry, PropertiBatas>

/** [barat, selatan, timur, utara] dalam derajat. */
export type Bbox = readonly [number, number, number, number]

export interface KabupatenBatas {
  kode: string
  nama: string
  berkas: string
  jumlah: number
  bbox: Bbox
}

export interface IndexBatas {
  versi: number
  sumber: string
  sumberGeometri?: string
  sumberKode?: string
  url?: string
  lisensi: string
  atribusi: string
  disederhanakan?: string
  total: number
  kabupaten: KabupatenBatas[]
}

export const ATRIBUSI_BATAS =
  'Batas wilayah: OCHA/BPS — HDX COD-AB Indonesia (Admin 4), CC BY 3.0 IGO'
export const ATRIBUSI_OSM = '© OpenStreetMap contributors'

/** Perkiraan bbox Bali (termasuk Nusa Penida) untuk tampilan awal peta. */
export const BBOX_BALI: Bbox = [114.43, -8.85, 115.72, -8.06]

function urlBatas(berkas: string): string {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`
  return `${base}batas-wilayah/${berkas}`
}

async function ambilJson<T>(url: string): Promise<T> {
  if (typeof fetch !== 'function') throw new Error('fetch tidak tersedia')
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status} untuk ${url}`)
  return (await res.json()) as T
}

export function ambilIndexBatas(): Promise<IndexBatas> {
  return ambilJson<IndexBatas>(urlBatas('index.json'))
}

/** Satu file GeoJSON per kabupaten/kota, dimuat saat wilayahnya terlihat di peta. */
export function ambilBatasKabupaten(berkas: string): Promise<KoleksiBatas> {
  return ambilJson<KoleksiBatas>(urlBatas(berkas))
}

export function bboxBerpotongan(a: Bbox | readonly number[], b: Bbox | readonly number[]): boolean {
  return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1]
}
