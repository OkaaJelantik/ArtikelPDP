import {
  ambilBatasKabupaten,
  ambilIndexBatas,
  type IndexBatas,
  type KabupatenBatas,
  type KoleksiBatas,
} from '@/lib/batas-wilayah'

const POLA_KODE_AREA = /^\d{2}\.\d{2}\.\d{2}\.\d{4}$/

/**
 * Kode Area adalah kode Kemendagri bertitik (provinsi.kabupaten.kecamatan.desa,
 * mis. `51.04.02.2007`). Nilai di luar bentuk itu bukan Area yang sah.
 */
export function normalisasiKodeArea(nilai: string | null | undefined): string | null {
  const kode = nilai?.trim()
  return kode && POLA_KODE_AREA.test(kode) ? kode : null
}

/** Empat digit awal kode desa/kelurahan = kode kabupaten/kota pemilik file batas. */
export function kodeKabupatenDariArea(kode: string): string | null {
  const kodeSah = normalisasiKodeArea(kode)
  return kodeSah ? kodeSah.replace(/\./g, '').slice(0, 4) : null
}

/** Nama Region untuk tampilan diambil dari fitur batas wilayah, bukan dari daftar artikel. */
export function namaRegionDariKoleksi(kode: string, koleksi: KoleksiBatas): string | null {
  return koleksi.features.find((fitur) => fitur.properties.kode === kode)?.properties.nama ?? null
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
 * Resolve nama Region untuk tampilan dari data batas wilayah: index hanya berisi
 * kabupaten, jadi file kabupaten (4 digit awal kode desa) yang memuat nama desa.
 * Mengembalikan null bila kode tidak dikenal atau data gagal dimuat.
 */
export async function muatNamaRegion(kode: string): Promise<string | null> {
  const kodeSah = normalisasiKodeArea(kode)
  if (!kodeSah) return null
  try {
    const index = await ambilIndexBatas()
    const kabupaten = kabupatenUntukArea(kodeSah, index)
    if (!kabupaten) return null
    const koleksi = await muatKoleksiBerkas(kabupaten.berkas)
    return namaRegionDariKoleksi(kodeSah, koleksi)
  } catch {
    return null
  }
}
