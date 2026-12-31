import { describe, expect, it } from 'vitest'
import { gayaRegion } from '@/lib/gaya-region'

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
