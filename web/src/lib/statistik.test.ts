import { describe, expect, it } from 'vitest'
import type { Artikel } from '@/types'
import type { IndexBatas } from '@/lib/batas-wilayah'
import {
  LABEL_TANPA_REGION,
  MAKS_RECENT,
  statistikKatalog,
} from '@/lib/statistik'
import {
  artikelBeduluPura,
  artikelBeduluTradisi,
  artikelMasPura,
  artikelUmumPura,
  artikelLuarBaliPura,
} from '@/test/fixtures'

const indexContoh: IndexBatas = {
  versi: 1,
  sumber: 'uji',
  lisensi: 'uji',
  atribusi: 'uji',
  total: 2,
  kabupaten: [
    {
      kode: '5104',
      nama: 'Kabupaten Gianyar',
      berkas: '5104.geojson',
      jumlah: 1,
      bbox: [0, 0, 0, 0],
    },
    {
      kode: '5101',
      nama: 'Kabupaten Jembrana',
      berkas: '5101.geojson',
      jumlah: 1,
      bbox: [0, 0, 0, 0],
    },
  ],
}

function artikelUji(id: number, tanggal: string | null, ekstra: Partial<Artikel> = {}): Artikel {
  return {
    id,
    kategori: 'Pura',
    judul: `Artikel Uji ${id}`,
    ringkasan: null,
    penulis: null,
    tanggal,
    lokasi: null,
    url: `https://budayabali.com/id/uji-${id}`,
    titikLokasi: null,
    region: null,
    ...ekstra,
  }
}

describe('statistikKatalog', () => {
  it('menghitung total, per kategori, dan per kabupaten dari prefix kode Region', () => {
    const data = [
      artikelUmumPura,
      artikelLuarBaliPura,
      artikelBeduluPura,
      artikelBeduluTradisi,
      artikelMasPura,
    ]
    const hasil = statistikKatalog(data, indexContoh)

    expect(hasil.total).toBe(5)
    expect(hasil.perKategori).toEqual([
      { nama: 'Pura', jumlah: 4 },
      { nama: 'Tradisi', jumlah: 1 },
    ])
    expect(hasil.perKabupaten).toEqual([
      { kode: '5104', nama: 'Kabupaten Gianyar', jumlah: 3 },
    ])
    // Artikel tanpa Region dihitung terpisah.
    expect(hasil.tanpaRegion).toBe(2)
  })

  it('memisahkan beberapa kabupaten dan mengurutkan jumlah lalu nama', () => {
    const data = [
      artikelUji(1, '2026-01-01', {
        region: { kode: '51.04.02.2007', nama: 'Bedulu' },
      }),
      artikelUji(2, '2026-01-02', {
        region: { kode: '51.04.05.2002', nama: 'Mas' },
      }),
      artikelUji(3, '2026-01-03', {
        region: { kode: '51.01.01.2001', nama: 'Gilimanuk' },
      }),
      artikelUji(4, '2026-01-04', { region: null }),
    ]
    const hasil = statistikKatalog(data, indexContoh)

    expect(hasil.perKabupaten).toEqual([
      { kode: '5104', nama: 'Kabupaten Gianyar', jumlah: 2 },
      { kode: '5101', nama: 'Kabupaten Jembrana', jumlah: 1 },
    ])
    expect(hasil.tanpaRegion).toBe(1)
  })

  it('memakai fallback nama Kabupaten <kode> saat index tidak tersedia', () => {
    const data = [artikelBeduluPura, artikelBeduluTradisi]
    const hasil = statistikKatalog(data)
    expect(hasil.perKabupaten).toEqual([
      { kode: '5104', nama: 'Kabupaten 5104', jumlah: 2 },
    ])
  })

  it('menghitung Region dengan kode tidak sah sebagai tanpa Region', () => {
    const data = [
      artikelUji(1, '2026-01-01', { region: { kode: 'bukan-kode', nama: 'X' } }),
    ]
    const hasil = statistikKatalog(data, indexContoh)
    expect(hasil.perKabupaten).toEqual([])
    expect(hasil.tanpaRegion).toBe(1)
  })

  it('Recent maksimal 2 Artikel, urut tanggal terbaru lalu id terbesar', () => {
    const data = [
      artikelUji(1, '2026-01-01'),
      artikelUji(2, '2026-03-01'),
      artikelUji(3, '2026-02-01'),
      artikelUji(4, '2026-05-01'),
      artikelUji(5, '2026-03-01'),
      artikelUji(6, '2026-01-15'),
      artikelUji(7, '2026-07-01'),
      artikelUji(8, '2026-04-01'),
      artikelUji(9, '2026-06-01'),
      artikelUji(10, '2025-12-01'),
      artikelUji(11, '2026-07-01'),
    ]
    const hasil = statistikKatalog(data)

    expect(MAKS_RECENT).toBe(2)
    expect(hasil.recent).toHaveLength(MAKS_RECENT)
    expect(hasil.recent.map((a) => a.id)).toEqual([11, 7])
    // id lebih besar menang saat tanggal sama.
    expect(hasil.recent[0].id).toBe(11)
  })

  it('mengembalikan Statistik Katalog kosong untuk kumpulan Artikel kosong', () => {
    const hasil = statistikKatalog([])
    expect(hasil).toEqual({
      total: 0,
      perKategori: [],
      perKabupaten: [],
      tanpaRegion: 0,
      recent: [],
    })
    expect(LABEL_TANPA_REGION).toBe('Tanpa Region')
  })
})
