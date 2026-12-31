import {
  ambilBatasKabupaten,
  ambilIndexBatas,
  type IndexBatas,
  type KabupatenBatas,
  type KoleksiBatas,
  type PropertiBatas,
} from '@/lib/batas-wilayah'
import type { Region } from '@/types'

/** Level administrasi Area yang bisa dipilih pengguna di peta. */
export type LevelArea = 'desa' | 'kecamatan' | 'kabupaten'

/** Urutan level dari yang paling sempit ke paling luas. */
export const LEVEL_AREA: readonly LevelArea[] = ['desa', 'kecamatan', 'kabupaten']

export const LABEL_LEVEL_AREA: Record<LevelArea, string> = {
  desa: 'Desa',
  kecamatan: 'Kecamatan',
  kabupaten: 'Kabupaten',
}

const POLA_KODE_AREA = /^\d{2}(?:\.\d{2}){1,2}(?:\.\d{4})?$/

/**
 * Kode Area adalah kode Kemendagri bertitik pada level desa/kelurahan
 * (`51.04.02.2007`), kecamatan (`51.04.02`), atau kabupaten/kota (`51.04`).
 * Nilai di luar bentuk itu bukan Area yang sah.
 */
export function normalisasiKodeArea(nilai: string | null | undefined): string | null {
  const kode = nilai?.trim()
  return kode && POLA_KODE_AREA.test(kode) ? kode : null
}

/** Level administrasi suatu kode Area yang sah; null bila kode tidak valid. */
export function levelDariKodeArea(nilai: string | null | undefined): LevelArea | null {
  const kode = normalisasiKodeArea(nilai)
  if (!kode) return null
  const jumlahSegmen = kode.split('.').length
  if (jumlahSegmen === 2) return 'kabupaten'
  if (jumlahSegmen === 3) return 'kecamatan'
  return 'desa'
}

/**
 * Potong kode Area ke level yang diminta. Mengembalikan null bila kode tidak
 * sah atau tidak punya segmen yang cukup untuk level tujuan (mis. mempersempit
 * kode kabupaten menjadi desa).
 */
export function kodeAreaPadaLevel(
  nilai: string | null | undefined,
  level: LevelArea,
): string | null {
  const kode = normalisasiKodeArea(nilai)
  if (!kode) return null
  const segmen = kode.split('.')
  const butuh = level === 'kabupaten' ? 2 : level === 'kecamatan' ? 3 : 4
  if (segmen.length < butuh) return null
  return segmen.slice(0, butuh).join('.')
}

/**
 * True bila kode Region desa/kelurahan termasuk dalam Area (kode Area sama,
 * atau kode Area adalah leluhur kecamatan/kabupatennya).
 */
export function areaMencakupKode(
  area: string | null | undefined,
  kode: string | null | undefined,
): boolean {
  const areaSah = normalisasiKodeArea(area)
  const kodeSah = normalisasiKodeArea(kode)
  if (!areaSah || !kodeSah) return false
  return kodeSah === areaSah || kodeSah.startsWith(`${areaSah}.`)
}

/**
 * Wilayah yang dipilih saat pengguna mengklik satu polygon desa/kelurahan pada
 * level Area tertentu: desa memakai nama desa, kecamatan memakai nama kecamatan
 * fitur itu, kabupaten memakai nama kabupaten.
 */
export function pilihWilayahDariProperti(
  properti: PropertiBatas,
  level: LevelArea,
): Region | null {
  const kode = kodeAreaPadaLevel(properti.kode, level)
  if (!kode) return null
  const nama =
    level === 'desa'
      ? properti.nama
      : level === 'kecamatan'
        ? properti.kecamatan
        : properti.kabupaten
  return { kode, nama: nama?.trim() || kode }
}

/** Empat digit awal kode Area = kode kabupaten/kota pemilik file batas. */
export function kodeKabupatenDariArea(kode: string): string | null {
  const kodeSah = normalisasiKodeArea(kode)
  return kodeSah ? kodeSah.replace(/\./g, '').slice(0, 4) : null
}

/**
 * Nama wilayah untuk tampilan diambil dari fitur batas wilayah, bukan dari
 * daftar artikel. Level desa memakai nama desa, kecamatan memakai nama
 * kecamatan fitur yang termasuk Area, dan kabupaten memakai nama kabupaten.
 */
export function namaRegionDariKoleksi(kode: string, koleksi: KoleksiBatas): string | null {
  const kodeSah = normalisasiKodeArea(kode)
  if (!kodeSah) return null
  const level = levelDariKodeArea(kodeSah)
  const fitur = koleksi.features.find((f) =>
    level === 'desa'
      ? f.properties.kode === kodeSah
      : areaMencakupKode(kodeSah, f.properties.kode),
  )
  if (!fitur) return null
  if (level === 'desa') return fitur.properties.nama || null
  if (level === 'kecamatan') return fitur.properties.kecamatan || null
  return fitur.properties.kabupaten || null
}

export function kabupatenUntukArea(kode: string, index: IndexBatas): KabupatenBatas | null {
  const kodeKabupaten = kodeKabupatenDariArea(kode)
  if (!kodeKabupaten) return null
  return index.kabupaten.find((kabupaten) => kabupaten.kode === kodeKabupaten) ?? null
}

const cacheKoleksi = new Map<string, Promise<KoleksiBatas>>()

function muatKoleksiBerkas(berkas: string): Promise<KoleksiBatas> {
  let janji = cacheKoleksi.get(berkas)
  if (!janji) {
    janji = ambilBatasKabupaten(berkas)
    // Gagal jaringan tidak di-cache agar bisa dicoba lagi saat state berubah.
    janji.catch(() => cacheKoleksi.delete(berkas))
    cacheKoleksi.set(berkas, janji)
  }
  return janji
}

/**
 * Resolve nama wilayah untuk tampilan dari data batas wilayah: index hanya
 * berisi kabupaten, jadi untuk level kecamatan/desa file kabupaten (4 digit
 * awal kode) yang memuat fitur terkait yang dimuat. Mengembalikan null bila
 * kode tidak dikenal atau data gagal dimuat.
 */
export async function muatNamaRegion(kode: string): Promise<string | null> {
  const kodeSah = normalisasiKodeArea(kode)
  if (!kodeSah) return null
  try {
    const index = await ambilIndexBatas()
    const kabupaten = kabupatenUntukArea(kodeSah, index)
    if (!kabupaten) return null
    if (levelDariKodeArea(kodeSah) === 'kabupaten') return kabupaten.nama
    const koleksi = await muatKoleksiBerkas(kabupaten.berkas)
    return namaRegionDariKoleksi(kodeSah, koleksi)
  } catch {
    return null
  }
}
