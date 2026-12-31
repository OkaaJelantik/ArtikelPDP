import { describe, expect, it } from 'vitest'
// @ts-expect-error tipe Node tidak dimuat di tsconfig.app (hanya vite/client).
import { readFileSync } from 'node:fs'
import {
  CELAH_PANEL_INFO,
  JARAK_PANEL_INFO_KE_TEPI,
  LEBAR_PANEL_INFO,
  RESERVASI_KANAN_BARIS_CHIP,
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
      chip: {
        kiri: 12,
        atas: 12,
        kanan: 1024 - 56 - 440 - RESERVASI_KANAN_BARIS_CHIP,
        bawah: 12 + 62,
      },
      kontrol: { kiri: 1024 - 56 - 440 - 122, atas: 12, kanan: 1024 - 56 - 440 - 56, bawah: 46 },
    },
    {
      nama: '1024px (chip 3 baris karena Area aktif)',
      lebarPeta: 1024 - 56 - 440,
      chip: {
        kiri: 12,
        atas: 12,
        kanan: 1024 - 56 - 440 - RESERVASI_KANAN_BARIS_CHIP,
        bawah: 12 + 96,
      },
      kontrol: { kiri: 1024 - 56 - 440 - 122, atas: 12, kanan: 1024 - 56 - 440 - 56, bawah: 46 },
    },
    {
      nama: '1280px (chip 1 baris)',
      lebarPeta: 1280 - 56 - 440,
      chip: {
        kiri: 12,
        atas: 12,
        kanan: 1280 - 56 - 440 - RESERVASI_KANAN_BARIS_CHIP,
        bawah: 12 + 28,
      },
      kontrol: { kiri: 1280 - 56 - 440 - 122, atas: 12, kanan: 1280 - 56 - 440 - 56, bawah: 46 },
    },
  ] as const

  it.each(kasus)('tidak menimpa chip, kontrol zoom horizontal, maupun atribusi di $nama', ({ lebarPeta, chip, kontrol }) => {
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

  it('reservasi atribusi di index.css hanya untuk desktop dan sejalan dengan lebar Panel Info', () => {
    const css = readFileSync('src/index.css', 'utf8')
    const tokenLebar = css.match(/--lebar-panel-info:\s*([^;]+);/)?.[1]?.trim()
    expect(tokenLebar).toBe(`${LEBAR_PANEL_INFO}px`)

    // Aturan reservasi harus berada di dalam media query desktop (>= 64rem).
    const mediaDesktop = css.match(/@media\s*\(min-width:\s*64rem\)\s*\{([\s\S]*)$/)?.[1]
    expect(mediaDesktop).toBeDefined()
    const aturan = mediaDesktop?.match(
      /\[data-slot="slot-peta"\]\[data-panel-info-terbuka="true"\]\s+\.leaflet-control-attribution\s*\{([^}]*)\}/,
    )?.[1]
    expect(aturan).toContain('margin-right')
    expect(aturan).toContain('var(--lebar-panel-info)')
    expect(aturan).not.toContain('320px')

    // Aturan untuk atribusi footer juga berada di blok desktop yang sama.
    expect(mediaDesktop).toMatch(
      /\[data-slot="slot-peta"\]\[data-panel-info-terbuka="true"\]\s+\[data-slot="atribusi-footer"\]\s*\{[^}]*var\(--lebar-panel-info\)/,
    )

    // Tidak ada aturan reservasi di luar media query desktop.
    const sebelumDesktop = css.slice(0, css.search(/@media\s*\(min-width:\s*64rem\)/))
    expect(sebelumDesktop).not.toContain('data-panel-info-terbuka')

    // Reservasi 340px = 320px + 0.75rem (12px) + 0.5rem (8px).
    expect(RESERVASI_KANAN_PANEL_INFO).toBe(340)
  })

  it('baris atas satu garis: reservasi chip 128px dan top minimum 56px', () => {
    expect(TOP_MIN_PANEL_INFO).toBe(56)
    expect(RESERVASI_KANAN_BARIS_CHIP).toBe(128)
    // Pada baris atas satu garis, panel mulai dekat atas (bawah kontrol + celah).
    expect(topPanelInfoDesktop(46)).toBe(58)
  })

  it('menyembunyikan scrollbar Panel Info lewat CSS tanpa menghilangkan overflow', () => {
    const css = readFileSync('src/index.css', 'utf8')
    const aturan = css.match(/\.tanpa-scrollbar\s*\{([^}]*)\}/)?.[1]
    expect(aturan).toContain('scrollbar-width: none')
    expect(css).toMatch(/\.tanpa-scrollbar::-webkit-scrollbar\s*\{[^}]*display:\s*none/)
  })
})
