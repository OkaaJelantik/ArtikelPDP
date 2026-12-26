import type { Artikel } from '@/types'

export const LOKASI_UMUM = 'Bali (Umum)'

const FORMAT_TANGGAL_ID = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

/** Lokasi kosong ditampilkan sebagai pill netral "Bali (Umum)". */
export function lokasiTampil(lokasi: string | null | undefined): string {
  const bersih = lokasi?.trim()
  return bersih ? bersih : LOKASI_UMUM
}

/** Tanggal ISO (YYYY-MM-DD) → "13 Okt 2026"; string kosong bila tidak valid. */
export function formatTanggal(tanggal: string | null | undefined): string {
  if (!tanggal) return ''
  const date = new Date(tanggal)
  if (Number.isNaN(date.getTime())) return ''
  return FORMAT_TANGGAL_ID.format(date)
}

/** Urutan default Katalog: tanggal terbaru dulu, lalu id terbesar. */
export function urutkanArtikelTerbaru(artikel: readonly Artikel[]): Artikel[] {
  return [...artikel].sort((a, b) => {
    const tanggalA = a.tanggal ?? ''
    const tanggalB = b.tanggal ?? ''
    if (tanggalA !== tanggalB) return tanggalB.localeCompare(tanggalA)
    return b.id - a.id
  })
}

export type NadaKategori = 'terra' | 'segara' | 'netral'

const KATEGORI_TERRA = new Set(['Pura', 'Tradisi', 'Desa Adat'])
const KATEGORI_SEGARA = new Set(['Usadha', 'Alam Bali', 'Pantai'])

export function nadaKategori(kategori: string | null): NadaKategori {
  if (!kategori) return 'netral'
  if (KATEGORI_TERRA.has(kategori)) return 'terra'
  if (KATEGORI_SEGARA.has(kategori)) return 'segara'
  return 'netral'
}

/** Jumlah Artikel yang tampil sebagai "Bali (Umum)" (lokasi kosong atau umum). */
export function jumlahLokasiUmum(artikel: readonly Artikel[]): number {
  return artikel.filter((a) => lokasiTampil(a.lokasi) === LOKASI_UMUM).length
}
