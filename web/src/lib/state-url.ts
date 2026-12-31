import { SORT_ARTIKEL, type SortArtikel } from '@/lib/katalog'
import { normalisasiKodeArea } from '@/lib/area'

export interface KatalogState {
  kategori: string[]
  q: string
  sort: SortArtikel
  /** Kode Kemendagri Region yang dipilih sebagai Area, atau null bila tidak ada. */
  area: string | null
  /** Mode tampilan peta; `sebaran` = Mode Sebaran aktif, null = peta biasa. */
  mode: 'sebaran' | null
  /** Parameter URL di luar state Katalog, dipertahankan apa adanya. */
  parameterLain: Array<[string, string]>
}

/** Buang kategori kosong/duplikat dan urutkan agar query string kanonik. */
export function normalisasiKategori(kategori: readonly string[]): string[] {
  const bersih = kategori.map((nama) => nama.trim()).filter((nama) => nama.length > 0)
  return [...new Set(bersih)].sort((a, b) => a.localeCompare(b, 'id-ID'))
}

export function parseStateUrl(search: string): KatalogState {
  const params = new URLSearchParams(search)
  const kategori = normalisasiKategori(
    params.getAll('kategori').flatMap((nilai) => nilai.split(',')),
  )
  const sort = params.get('sort')
  const area =
    params
      .getAll('area')
      .map((nilai) => normalisasiKodeArea(nilai))
      .find((nilai): nilai is string => nilai !== null) ?? null
  const mode = params.get('mode') === 'sebaran' ? 'sebaran' : null
  const parameterLain = [...params.entries()].filter(
    ([kunci]) =>
      kunci !== 'kategori' &&
      kunci !== 'q' &&
      kunci !== 'sort' &&
      kunci !== 'area' &&
      kunci !== 'mode',
  )
  return {
    kategori,
    q: params.get('q') ?? '',
    sort: sortSah(sort) ? sort : 'terbaru',
    area,
    mode,
    parameterLain,
  }
}

/**
 * State → query string kanonik (termasuk tanda `?`), atau string kosong bila semua default.
 * Urutan kanonik: `area`, `kategori`, `mode`, `q`, `sort`, lalu parameter lain.
 * Nilai default tidak ditulis ke URL.
 */
export function serializeStateUrl(state: KatalogState): string {
  const params = new URLSearchParams()
  const area = normalisasiKodeArea(state.area)
  if (area) params.set('area', area)
  const kategori = normalisasiKategori(state.kategori)
  if (kategori.length > 0) params.set('kategori', kategori.join(','))
  if (state.mode === 'sebaran') params.set('mode', 'sebaran')
  if (state.q !== '') params.set('q', state.q)
  if (state.sort !== 'terbaru') params.set('sort', state.sort)
  for (const [kunci, nilai] of state.parameterLain) params.append(kunci, nilai)
  const query = params.toString().replace(/%2C/g, ',')
  return query ? `?${query}` : ''
}

export function sortSah(nilai: string | null): nilai is SortArtikel {
  return nilai !== null && (SORT_ARTIKEL as readonly string[]).includes(nilai)
}
