import type { Artikel } from '@/types'
import { urutkanArtikelTerbaru } from '@/lib/artikel'
import { areaMencakupKode, normalisasiKodeArea } from '@/lib/area'

export const SORT_ARTIKEL = ['terbaru', 'terlama', 'judul'] as const
export type SortArtikel = (typeof SORT_ARTIKEL)[number]

export interface FilterArtikel {
  kategori: readonly string[]
  q: string
  /** Kode Area aktif; bila ada, hanya Artikel dengan `region.kode` itu yang lolos. */
  area?: string | null
}

export interface KategoriCount {
  nama: string
  jumlah: number
}

/** Kategori yang benar-benar ada di data, diurutkan dari yang paling banyak lalu nama A-Z. */
export function daftarKategori(artikel: readonly Artikel[]): KategoriCount[] {
  const hitung = new Map<string, number>()
  for (const a of artikel) {
    const nama = a.kategori?.trim()
    if (!nama) continue
    hitung.set(nama, (hitung.get(nama) ?? 0) + 1)
  }
  return [...hitung.entries()]
    .map(([nama, jumlah]) => ({ nama, jumlah }))
    .sort((a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama, 'id-ID'))
}

/**
 * Filter kategori (OR antar chip), pencarian teks judul/ringkasan, dan Area.
 * Area aktif menyaring ke Artikel dengan Region yang sama; Artikel tanpa Region
 * (`region: null`, termasuk "Bali (Umum)"/luar Bali) hanya lolos saat tidak ada Area.
 */
export function filterArtikel(artikel: readonly Artikel[], filter: FilterArtikel): Artikel[] {
  const kategori = new Set(filter.kategori.map((nama) => nama.trim()).filter(Boolean))
  const pakaiKategori = kategori.size > 0
  const q = filter.q.trim().toLocaleLowerCase('id-ID')
  const area = normalisasiKodeArea(filter.area)
  return artikel.filter((a) => {
    const kategoriArtikel = a.kategori?.trim()
    if (pakaiKategori && !(kategoriArtikel && kategori.has(kategoriArtikel))) return false
    if (area !== null && !areaMencakupKode(area, a.region?.kode)) return false
    if (q.length > 0) {
      const judul = a.judul.toLocaleLowerCase('id-ID')
      const ringkasan = (a.ringkasan ?? '').toLocaleLowerCase('id-ID')
      if (!judul.includes(q) && !ringkasan.includes(q)) return false
    }
    return true
  })
}

/**
 * Jumlah Artikel per Region sesuai filter kategori dan pencarian. Area aktif
 * sengaja diabaikan agar Label Region bisa menampilkan calon jumlah Artikel
 * untuk Region yang sedang di-hover. Artikel tanpa Region dilewati; Region yang
 * tidak punya Artikel cocok tidak masuk ke map.
 */
export function hitungArtikelPerRegion(
  artikel: readonly Artikel[],
  filter: FilterArtikel,
): Record<string, number> {
  const cocok = filterArtikel(artikel, { kategori: filter.kategori, q: filter.q })
  const jumlah: Record<string, number> = {}
  for (const a of cocok) {
    const kode = a.region?.kode
    if (!kode) continue
    jumlah[kode] = (jumlah[kode] ?? 0) + 1
  }
  return jumlah
}

/**
 * Jumlah Artikel di bawah satu cakupan Area (desa/kecamatan/kabupaten) dengan
 * menjumlahkan hitungan per Region yang kodenya termasuk cakupan tersebut.
 * Cakupan tidak sah atau null menghasilkan 0.
 */
export function jumlahArtikelDalamCakupan(
  jumlahPerRegion: Record<string, number>,
  cakupan: string | null | undefined,
): number {
  const area = normalisasiKodeArea(cakupan)
  if (!area) return 0
  let total = 0
  for (const [kode, jumlah] of Object.entries(jumlahPerRegion)) {
    if (areaMencakupKode(area, kode)) total += jumlah
  }
  return total
}

export const LABEL_SORT: Record<SortArtikel, string> = {
  terbaru: 'Terbaru',
  terlama: 'Terlama',
  judul: 'Judul A–Z',
}

/** Urutkan Artikel sesuai pilihan sort; default terbaru. */
export function sortArtikel(artikel: readonly Artikel[], sort: SortArtikel): Artikel[] {
  if (sort === 'terbaru') return urutkanArtikelTerbaru(artikel)
  if (sort === 'terlama') {
    return [...artikel].sort((a, b) => {
      const tanggalA = a.tanggal ?? ''
      const tanggalB = b.tanggal ?? ''
      if (!tanggalA || !tanggalB) {
        if (!tanggalA && !tanggalB) return a.id - b.id
        return tanggalA ? -1 : 1
      }
      if (tanggalA !== tanggalB) return tanggalA.localeCompare(tanggalB)
      return a.id - b.id
    })
  }
  return [...artikel].sort(
    (a, b) => a.judul.localeCompare(b.judul, 'id-ID', { sensitivity: 'base' }) || b.id - a.id,
  )
}
