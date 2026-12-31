import type { Artikel } from '@/types'
import { urutkanArtikelTerbaru } from '@/lib/artikel'
import { kodeKabupatenDariArea } from '@/lib/area'
import type { IndexBatas } from '@/lib/batas-wilayah'
import { daftarKategori, type KategoriCount } from '@/lib/katalog'

/** Jumlah maksimum Artikel pada kartu Recent. */
export const MAKS_RECENT = 2

/** Label kelompok Artikel yang tidak punya Region (Bali Umum/luar Bali). */
export const LABEL_TANPA_REGION = 'Tanpa Region'

export interface KabupatenCount {
  /** Empat digit kode kabupaten/kota (tanpa titik), mis. `5104`. */
  kode: string
  nama: string
  jumlah: number
}

export interface StatistikKatalog {
  total: number
  perKategori: KategoriCount[]
  perKabupaten: KabupatenCount[]
  /** Artikel tanpa Region (atau dengan kode Region yang tidak bisa dipetakan). */
  tanpaRegion: number
  /** Maksimal 2 Artikel terbaru, urut tanggal terbaru lalu id terbesar. */
  recent: Artikel[]
}

function namaKabupaten(kode: string, index: IndexBatas | null | undefined): string {
  const kabupaten = index?.kabupaten.find(
    (item) => item.kode.replace(/\D/g, '') === kode,
  )
  const nama = kabupaten?.nama?.trim()
  return nama || `Kabupaten ${kode}`
}

/**
 * Statistik Katalog murni dari kumpulan Artikel tersaring:
 * - `total` jumlah seluruh Artikel;
 * - `perKategori` jumlah per kategori (kategori kosong dilewati, urut jumlah lalu nama);
 * - `perKabupaten` jumlah per kabupaten/kota dari prefix 4 digit kode Region,
 *   dengan nama dari `IndexBatas` bila tersedia (fallback `Kabupaten <kode>`);
 * - `tanpaRegion` Artikel tanpa Region dihitung terpisah;
 * - `recent` maksimal 2 Artikel, urut `tanggal` terbaru lalu `id` terbesar.
 */
export function statistikKatalog(
  artikel: readonly Artikel[],
  index?: IndexBatas | null,
): StatistikKatalog {
  const hitungKabupaten = new Map<string, number>()
  let tanpaRegion = 0

  for (const a of artikel) {
    const kode = kodeKabupatenDariArea(a.region?.kode ?? '')
    if (!kode) {
      tanpaRegion += 1
      continue
    }
    hitungKabupaten.set(kode, (hitungKabupaten.get(kode) ?? 0) + 1)
  }

  const perKabupaten = [...hitungKabupaten.entries()]
    .map(([kode, jumlah]) => ({
      kode,
      nama: namaKabupaten(kode, index),
      jumlah,
    }))
    .sort((a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama, 'id-ID'))

  return {
    total: artikel.length,
    perKategori: daftarKategori(artikel),
    perKabupaten,
    tanpaRegion,
    recent: urutkanArtikelTerbaru(artikel).slice(0, MAKS_RECENT),
  }
}
