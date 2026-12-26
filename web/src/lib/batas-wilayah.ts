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

export const URL_ATRIBUSI_BATAS = 'https://data.humdata.org/dataset/cod-ab-idn'
export const URL_LISENSI_ATRIBUSI = 'https://creativecommons.org/licenses/by/3.0/igo/'
export const URL_ATRIBUSI_OSM = 'https://www.openstreetmap.org/copyright'

export const ATRIBUSI_BATAS_SUMBER = 'OCHA/BPS — HDX COD-AB Indonesia (Admin 4)'
export const ATRIBUSI_BATAS_LISENSI = 'CC BY 3.0 IGO'
export const ATRIBUSI_OSM_NAMA = 'OpenStreetMap'

export const ATRIBUSI_BATAS = `Batas wilayah: ${ATRIBUSI_BATAS_SUMBER}, ${ATRIBUSI_BATAS_LISENSI}`
export const ATRIBUSI_OSM = `© ${ATRIBUSI_OSM_NAMA} contributors`

const TAUTAN_ATRIBUSI = 'target="_blank" rel="noopener noreferrer"'

/** HTML atribusi batas wilayah untuk kontrol atribusi Leaflet (tautan tetap aktif). */
export function atribusiBatasHtml(): string {
  return ATRIBUSI_BATAS
    .replace(
      ATRIBUSI_BATAS_SUMBER,
      `<a href="${URL_ATRIBUSI_BATAS}" ${TAUTAN_ATRIBUSI}>${ATRIBUSI_BATAS_SUMBER}</a>`,
    )
    .replace(
      ATRIBUSI_BATAS_LISENSI,
      `<a href="${URL_LISENSI_ATRIBUSI}" ${TAUTAN_ATRIBUSI}>${ATRIBUSI_BATAS_LISENSI}</a>`,
    )
}

/** HTML atribusi OpenStreetMap untuk kontrol atribusi Leaflet. */
export function atribusiOsmHtml(): string {
  return ATRIBUSI_OSM.replace(
    ATRIBUSI_OSM_NAMA,
    `<a href="${URL_ATRIBUSI_OSM}" ${TAUTAN_ATRIBUSI}>${ATRIBUSI_OSM_NAMA}</a>`,
  )
}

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
