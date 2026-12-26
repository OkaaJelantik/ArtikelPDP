import type { Artikel } from '@/types'
import type { KatalogState } from '@/lib/state-url'
import { normalisasiKodeArea } from '@/lib/area'

/**
 * Aksi empty state "Atur Ulang Filter": kategori, pencarian, dan sort kembali
 * ke default; Area tetap terpasang.
 */
export function aksiAturUlangFilter(state: KatalogState): KatalogState {
  return { ...state, kategori: [], q: '', sort: 'terbaru' }
}

/**
 * Aksi empty state "Hapus Area & Lihat Semua": Area dihapus DAN filter
 * kategori/pencarian/sort direset, sehingga seluruh Artikel kembali terlihat.
 */
export function aksiHapusAreaLihatSemua(state: KatalogState): KatalogState {
  return { ...aksiAturUlangFilter(state), area: null }
}

/**
 * Jumlah Artikel untuk Badge Area: Artikel yang lolos filter aktif di Area.
 * Tanpa Area yang sah tidak ada badge, jadi hasilnya 0.
 */
export function hitungJumlahBadgeArea(
  artikelLolosFilter: readonly Artikel[],
  area: string | null,
): number {
  return normalisasiKodeArea(area) ? artikelLolosFilter.length : 0
}
