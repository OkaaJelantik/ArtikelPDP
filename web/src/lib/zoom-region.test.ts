import { describe, expect, it } from 'vitest'
import { CEILING_ZOOM_KLIK_REGION, targetZoomKlikRegion } from '@/lib/zoom-region'

describe('target zoom saat klik Region', () => {
  it('menaikkan zoom maksimal 2 level dari zoom saat ini', () => {
    expect(targetZoomKlikRegion(9)).toBe(11)
  })

  it('membatasi zoom pada ceiling saat mendekati ceiling', () => {
    expect(targetZoomKlikRegion(11)).toBe(12)
    expect(targetZoomKlikRegion(10.5)).toBe(12)
  })

  it('tidak mengubah zoom bila sudah tepat di ceiling', () => {
    expect(targetZoomKlikRegion(12)).toBe(12)
  })

  it('tidak mengubah zoom bila sudah di atas ceiling', () => {
    expect(targetZoomKlikRegion(13)).toBe(13)
    expect(targetZoomKlikRegion(15)).toBe(15)
  })

  it('tidak pernah zoom out untuk semua level zoom', () => {
    for (let zoom = 8; zoom <= 17; zoom += 0.5) {
      expect(targetZoomKlikRegion(zoom)).toBeGreaterThanOrEqual(zoom)
    }
  })

  it('memakai ceiling bawaan 12 dan bisa menerima ceiling lain', () => {
    expect(CEILING_ZOOM_KLIK_REGION).toBe(12)
    expect(targetZoomKlikRegion(8)).toBe(10)
    expect(targetZoomKlikRegion(9, 10)).toBe(10)
    expect(targetZoomKlikRegion(11, 10)).toBe(11)
  })
})
