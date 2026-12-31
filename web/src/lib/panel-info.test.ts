import { describe, expect, it } from 'vitest'
// @ts-expect-error tipe Node tidak dimuat di tsconfig.app (hanya vite/client).
import { readFileSync } from 'node:fs'
import {
  CELAH_PANEL_INFO,
  JARAK_PANEL_INFO_KE_TEPI,
  LEBAR_PANEL_INFO,
  RESERVASI_KANAN_PANEL_INFO,
  TOP_MIN_PANEL_INFO,
  topPanelInfoDesktop,
} from '@/lib/panel-info'

interface Kotak {
  kiri: number
  atas: number
  kanan: number
  bawah: number
}

const tumpang = (a: Kotak, b: Kotak) =>
  a.kiri < b.kanan && a.kanan > b.kiri && a.atas < b.bawah && a.bawah > b.atas

describe('tata letak Panel Info desktop', () => {
  // Lebar peta pada lebar viewport 1024 dan 1280 saat Panel Daftar (440px) dan
  // Panel Navigasi (56px) terbuka, dengan baris chip yang membungkus.
  const kasus = [
    {
      nama: '1024px (chip 2 baris)',
      lebarPeta: 1024 - 56 - 440,
      chip: { kiri: 12, atas: 12, kanan: 1024 - 56 - 440 - 64, bawah: 12 + 56 },
      kontrol: { kiri: 1024 - 56 - 440 - 60, atas: 56, kanan: 1024 - 56 - 440 - 12, bawah: 166 },
    },
    {
      nama: '1024px (chip 3 baris karena Area aktif)',
      lebarPeta: 1024 - 56 - 440,
      chip: { kiri: 12, atas: 12, kanan: 1024 - 56 - 440 - 64, bawah: 12 + 90 },
      kontrol: { kiri: 1024 - 56 - 440 - 60, atas: 56, kanan: 1024 - 56 - 440 - 12, bawah: 166 },
    },
    {
      nama: '1280px',
      lebarPeta: 1280 - 56 - 440,
      chip: { kiri: 12, atas: 12, kanan: 1280 - 56 - 440 - 64, bawah: 12 + 28 },
      kontrol: { kiri: 1280 - 56 - 440 - 60, atas: 56, kanan: 1280 - 56 - 440 - 12, bawah: 166 },
    },
  ] as const

  it.each(kasus)('tidak menimpa chip, kontrol zoom/Semua Bali, maupun atribusi di $nama', ({ lebarPeta, chip, kontrol }) => {
    const top = topPanelInfoDesktop(Math.max(chip.bawah, kontrol.bawah))
    const panel: Kotak = {
      kiri: lebarPeta - JARAK_PANEL_INFO_KE_TEPI - LEBAR_PANEL_INFO,
      atas: top,
      kanan: lebarPeta - JARAK_PANEL_INFO_KE_TEPI,
      bawah: 800,
    }
    const atribusiLeaflet: Kotak = {
      kiri: 0,
      atas: 780,
      kanan: lebarPeta - RESERVASI_KANAN_PANEL_INFO,
      bawah: 800,
    }
    const atribusiFooter: Kotak = { ...atribusiLeaflet }

    expect(panel.atas).toBeGreaterThanOrEqual(TOP_MIN_PANEL_INFO)
    expect(panel.atas).toBeGreaterThanOrEqual(chip.bawah + CELAH_PANEL_INFO)
    expect(panel.atas).toBeGreaterThanOrEqual(kontrol.bawah + CELAH_PANEL_INFO)
    expect(tumpang(panel, chip)).toBe(false)
    expect(tumpang(panel, kontrol)).toBe(false)
    expect(tumpang(panel, atribusiLeaflet)).toBe(false)
    expect(tumpang(panel, atribusiFooter)).toBe(false)
    expect(atribusiLeaflet.kanan).toBeLessThan(panel.kiri)
  })

  it('cincin/sisa ruang atribusi di index.css sejalan dengan lebar Panel Info', () => {
    const css = readFileSync('src/index.css', 'utf8')
    const aturan = css.match(
      /\[data-slot="slot-peta"\]\[data-panel-info-terbuka="true"\]\s+\.leaflet-control-attribution\s*\{([^}]*)\}/,
    )?.[1]
    expect(aturan).toContain('margin-right')
    expect(aturan).toContain('320px')
    // Reservasi 340px = 320px + 0.75rem (12px) + 0.5rem (8px).
    expect(RESERVASI_KANAN_PANEL_INFO).toBe(340)
  })
})
