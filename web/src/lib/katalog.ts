import type { Artikel } from '@/types'
import { urutkanArtikelTerbaru } from '@/lib/artikel'

export const SORT_ARTIKEL = ['terbaru', 'terlama', 'judul'] as const
export type SortArtikel = (typeof SORT_ARTIKEL)[number]

export interface FilterArtikel {
  kategori: readonly string[]
  q: string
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

/** Filter kategori (OR antar chip) dan pencarian teks judul/ringkasan. */
export function filterArtikel(artikel: readonly Artikel[], filter: FilterArtikel): Artikel[] {
  const kategori = new Set(filter.kategori.map((nama) => nama.trim()).filter(Boolean))
  const pakaiKategori = kategori.size > 0
  const q = filter.q.trim().toLocaleLowerCase('id-ID')
  return artikel.filter((a) => {
    const kategoriArtikel = a.kategori?.trim()
    if (pakaiKategori && !(kategoriArtikel && kategori.has(kategoriArtikel))) return false
    if (q.length > 0) {
      const judul = a.judul.toLocaleLowerCase('id-ID')
      const ringkasan = (a.ringkasan ?? '').toLocaleLowerCase('id-ID')
      if (!judul.includes(q) && !ringkasan.includes(q)) return false
    }
    return true
  })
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
