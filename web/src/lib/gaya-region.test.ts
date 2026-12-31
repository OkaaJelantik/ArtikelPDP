import { describe, expect, it } from 'vitest'
import {
  GAYA_REGION_HOVER,
  GAYA_SEBARAN_FILL_OPACITY,
  GAYA_SEBARAN_NETRAL_FILL_OPACITY,
  gayaRegion,
} from '@/lib/gaya-region'

const NORMAL = {
  color: '#B7AC99',
  weight: 0.7,
  opacity: 0.95,
  fillColor: '#F4F0E7',
  fillOpacity: 0.35,
}

const AREA_AKTIF = {
  color: '#8C361B',
  weight: 2,
  opacity: 1,
  fillColor: '#B44B2A',
  fillOpacity: 0.45,
}

const tanpaHover = { kodeHover: null, area: null, panelTerbuka: true }

describe('gaya Region', () => {
  it('Region biasa tanpa hover memakai gaya batas normal', () => {
    expect(gayaRegion({ ...tanpaHover, kode: '51.04.02.2007' })).toEqual(NORMAL)
  })

  it('Region yang di-hover memakai fill gelap transparan tipis + stroke lebih tegas tanpa glow', () => {
    const hover = gayaRegion({
      ...tanpaHover,
      kode: '51.04.02.2007',
      kodeHover: '51.04.02.2007',
    })

    expect(hover.fillColor).toBe('#1C1917')
    expect(hover.fillOpacity).toBeGreaterThanOrEqual(0.08)
    expect(hover.fillOpacity).toBeLessThanOrEqual(0.1)
    expect(hover.weight).toBeGreaterThan(NORMAL.weight)
    expect(hover.opacity).toBeGreaterThanOrEqual(NORMAL.opacity)
    expect(hover.color).not.toBe(NORMAL.color)
    expect(Object.keys(hover).sort()).toEqual(
      ['color', 'fillColor', 'fillOpacity', 'opacity', 'weight'].sort(),
    )
  })

  it('Area aktif memakai gaya terakota saat Panel Daftar terbuka, termasuk ketika di-hover', () => {
    const aktif = gayaRegion({
      kode: '51.04.02.2007',
      kodeHover: null,
      area: '51.04.02.2007',
      panelTerbuka: true,
    })
    expect(aktif).toEqual(AREA_AKTIF)

    const aktifDiHover = gayaRegion({
      kode: '51.04.02.2007',
      kodeHover: '51.04.02.2007',
      area: '51.04.02.2007',
      panelTerbuka: true,
    })
    expect(aktifDiHover).toEqual(AREA_AKTIF)
  })

  it('hover tidak bocor ke Region lain: hanya Region hover yang bergaya hover', () => {
    const hover = gayaRegion({
      kode: '51.04.02.2007',
      kodeHover: '51.04.02.2007',
      area: '51.04.05.2002',
      panelTerbuka: true,
    })
    const aktif = gayaRegion({
      kode: '51.04.05.2002',
      kodeHover: '51.04.02.2007',
      area: '51.04.05.2002',
      panelTerbuka: true,
    })
    const lain = gayaRegion({
      kode: '51.04.01.1001',
      kodeHover: '51.04.02.2007',
      area: '51.04.05.2002',
      panelTerbuka: true,
    })

    expect(hover.fillColor).not.toBe(NORMAL.fillColor)
    expect(aktif).toEqual(AREA_AKTIF)
    expect(lain).toEqual(NORMAL)
  })

  it('hover level kecamatan/kabupaten mencakup semua Region desa di bawahnya', () => {
    const kecamatan = {
      kodeHover: '51.04.02',
      area: null,
      panelTerbuka: true,
    }
    expect(gayaRegion({ ...kecamatan, kode: '51.04.02.2007' }).fillColor).toBe('#1C1917')
    expect(gayaRegion({ ...kecamatan, kode: '51.04.02.2008' }).fillColor).toBe('#1C1917')
    expect(gayaRegion({ ...kecamatan, kode: '51.04.05.2002' })).toEqual(NORMAL)

    const kabupaten = {
      kodeHover: '51.04',
      area: null,
      panelTerbuka: true,
    }
    expect(gayaRegion({ ...kabupaten, kode: '51.04.02.2007' }).fillColor).toBe('#1C1917')
    expect(gayaRegion({ ...kabupaten, kode: '51.04.05.2002' }).fillColor).toBe('#1C1917')
    expect(gayaRegion({ ...kabupaten, kode: '51.03.01.2001' })).toEqual(NORMAL)
  })

  it('saat Panel Daftar tertutup Area aktif memakai gaya normal, tetapi hover tetap tampil', () => {
    expect(
      gayaRegion({
        kode: '51.04.02.2007',
        kodeHover: null,
        area: '51.04.02.2007',
        panelTerbuka: false,
      }),
    ).toEqual(NORMAL)

    const hover = gayaRegion({
      kode: '51.04.02.2007',
      kodeHover: '51.04.02.2007',
      area: '51.04.02.2007',
      panelTerbuka: false,
    })
    expect(hover.fillColor).toBe('#1C1917')
    expect(hover.fillOpacity).toBeGreaterThanOrEqual(0.08)
  })

  it('kode Region kosong selalu bergaya normal', () => {
    expect(
      gayaRegion({
        kode: undefined,
        kodeHover: undefined,
        area: null,
        panelTerbuka: true,
      }),
    ).toEqual(NORMAL)
  })
})

describe('gaya Region pada Mode Sebaran', () => {
  const sebaran = { warna: '#B9895D', adaArtikel: true }
  const dasar = { kode: '51.04.02.2007', kodeHover: null, area: null, panelTerbuka: true }

  it('Region biasa memakai fill warna sebaran dengan stroke normal', () => {
    const gaya = gayaRegion({ ...dasar, sebaran })
    expect(gaya.fillColor).toBe(sebaran.warna)
    expect(gaya.fillOpacity).toBe(GAYA_SEBARAN_FILL_OPACITY)
    expect(gaya.color).toBe(NORMAL.color)
    expect(gaya.weight).toBe(NORMAL.weight)
  })

  it('Region tanpa Artikel memakai fill netral dan opacity lebih rendah', () => {
    const netral = gayaRegion({
      ...dasar,
      sebaran: { warna: '#F4F0E7', adaArtikel: false },
    })
    expect(netral.fillColor).toBe('#F4F0E7')
    expect(netral.fillOpacity).toBe(GAYA_SEBARAN_NETRAL_FILL_OPACITY)
  })

  it('hover mempertahankan fill sebaran tetapi menegaskan stroke', () => {
    const hover = gayaRegion({
      ...dasar,
      kodeHover: '51.04.02.2007',
      sebaran,
    })
    expect(hover.fillColor).toBe(sebaran.warna)
    expect(hover.fillOpacity).toBe(GAYA_SEBARAN_FILL_OPACITY)
    expect(hover.color).not.toBe(NORMAL.color)
    expect(hover.color).toBe(GAYA_REGION_HOVER.color)
    expect(hover.weight).toBeGreaterThan(NORMAL.weight)
    expect(hover.color).not.toBe(AREA_AKTIF.color)
  })

  it('Area aktif mempertahankan fill sebaran tetapi memakai stroke terakota tegas', () => {
    const aktif = gayaRegion({
      ...dasar,
      area: '51.04.02.2007',
      kodeHover: '51.04.02.2007',
      sebaran,
    })
    expect(aktif.fillColor).toBe(sebaran.warna)
    expect(aktif.fillOpacity).toBe(GAYA_SEBARAN_FILL_OPACITY)
    expect(aktif.color).toBe(AREA_AKTIF.color)
    expect(aktif.weight).toBe(AREA_AKTIF.weight)
  })

  it('hover tetap tampil saat Panel Daftar tertutup walau Area aktif disembunyikan', () => {
    const hover = gayaRegion({
      ...dasar,
      area: '51.04.02.2007',
      kodeHover: '51.04.02.2007',
      panelTerbuka: false,
      sebaran,
    })
    expect(hover.fillColor).toBe(sebaran.warna)
    expect(hover.color).not.toBe(NORMAL.color)
  })
})
