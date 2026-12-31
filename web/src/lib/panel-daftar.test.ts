import { describe, expect, it } from 'vitest'
import {
  aksiAturUlangFilter,
  aksiHapusAreaLihatSemua,
  hitungJumlahBadgeArea,
} from '@/lib/panel-daftar'
import type { KatalogState } from '@/lib/state-url'
import type { Artikel } from '@/types'

const state: KatalogState = {
  kategori: ['Pura'],
  q: 'tradisi',
  sort: 'judul',
  area: '51.04.02.2007',
  mode: null,
  parameterLain: [['utm', 'abc']],
}

const artikel = (id: number): Artikel => ({
  id,
  kategori: 'Pura',
  judul: `Artikel ${id}`,
  ringkasan: null,
  penulis: null,
  tanggal: null,
  lokasi: null,
  url: `https://budayabali.com/id/${id}`,
  titikLokasi: null,
  region: { kode: '51.04.02.2007', nama: 'Bedulu' },
})

describe('aksi empty state Panel Daftar', () => {
  it('Atur Ulang Filter mereset kategori/q/sort tetapi mempertahankan Area', () => {
    expect(aksiAturUlangFilter(state)).toEqual({
      ...state,
      kategori: [],
      q: '',
      sort: 'terbaru',
    })
  })

  it('Hapus Area & Lihat Semua menghapus Area dan mereset filter', () => {
    expect(aksiHapusAreaLihatSemua(state)).toEqual({
      ...state,
      area: null,
      kategori: [],
      q: '',
      sort: 'terbaru',
    })
  })
})

describe('jumlah Badge Area', () => {
  it('memakai jumlah Artikel yang lolos filter saat Area aktif, termasuk 0', () => {
    expect(hitungJumlahBadgeArea([artikel(1), artikel(2)], '51.04.02.2007')).toBe(2)
    expect(hitungJumlahBadgeArea([], '51.04.02.2007')).toBe(0)
  })

  it('tanpa Area yang sah tidak ada badge', () => {
    expect(hitungJumlahBadgeArea([artikel(1)], null)).toBe(0)
    expect(hitungJumlahBadgeArea([artikel(1)], 'bukan-kode')).toBe(0)
  })
})
