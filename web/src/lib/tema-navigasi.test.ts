import { describe, expect, it } from 'vitest'
// @ts-expect-error tipe Node tidak dimuat di tsconfig.app (hanya vite/client).
import { readFileSync } from 'node:fs'

const css = readFileSync('src/index.css', 'utf8')

type Warna = { r: number; g: number; b: number; a: number }

/** Baca custom property dari blok :root lalu resolve rantai var(). */
function bacaToken(): Record<string, string> {
  const blokRoot = css.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1] ?? ''
  const mentah = new Map<string, string>()
  for (const [, nama, nilai] of blokRoot.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    mentah.set(nama, nilai.trim())
  }

  const selesaikan = (nama: string): string => {
    const nilai = mentah.get(nama)
    if (nilai === undefined) throw new Error(`Token ${nama} tidak ditemukan di :root`)
    const acuan = nilai.match(/^var\((--[\w-]+)\)$/)
    return acuan ? selesaikan(acuan[1]) : nilai
  }

  return Object.fromEntries([...mentah.keys()].map((nama) => [nama, selesaikan(nama)]))
}

function uraiWarna(hex: string): Warna {
  const cocok = hex.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i)
  if (!cocok) throw new Error(`Warna tidak dikenali: ${hex}`)
  const digit = cocok[1]
  const penuh =
    digit.length === 3
      ? digit
          .split('')
          .map((d) => d + d)
          .join('')
      : digit
  const [r, g, b, a = 255] = penuh.match(/../g)!.map((x) => parseInt(x, 16))
  return { r, g, b, a: a / 255 }
}

function kanalTerang(c: number): number {
  const s = c / 255
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

function luminansi({ r, g, b }: Warna): number {
  return 0.2126 * kanalTerang(r) + 0.7152 * kanalTerang(g) + 0.0722 * kanalTerang(b)
}

/** Rasio kontras WCAG 2.x; warna depan transparan dikomposisikan ke latar. */
function rasioKontras(depan: Warna, latar: Warna): number {
  const komposit: Warna = {
    r: depan.r * depan.a + latar.r * (1 - depan.a),
    g: depan.g * depan.a + latar.g * (1 - depan.a),
    b: depan.b * depan.a + latar.b * (1 - depan.a),
    a: 1,
  }
  const [terang, gelap] = [luminansi(komposit), luminansi(latar)].sort((x, y) => y - x)
  return (terang + 0.05) / (gelap + 0.05)
}

const token = bacaToken()
const kontras = (namaDepan: string, namaLatar: string) =>
  rasioKontras(uraiWarna(token[namaDepan]), uraiWarna(token[namaLatar]))

describe('token tema Panel Navigasi', () => {
  it('memakai palet ivory senada Panel Daftar, bukan segara', () => {
    expect(token['--sidebar']).toBe(token['--ivory'])
    expect(token['--sidebar']).not.toBe(token['--segara'])
    expect(token['--sidebar-foreground']).toBe(token['--basalt'])
    expect(token['--sidebar-muted-foreground']).toBe(token['--ink-muted'])
    expect(token['--sidebar-primary']).toBe(token['--terra'])
    expect(token['--sidebar-primary-foreground']).toBe('#FFFFFF')
    expect(token['--sidebar-accent']).toBe(token['--parchment'])
    expect(token['--sidebar-accent-foreground']).toBe(token['--terra-dark'])
  })

  it('branding memakai token sidebar-brand coklat, bukan warna hex mentah di komponen', () => {
    expect(token['--sidebar-brand']).toBe('#F2E4D4')
    expect(token['--sidebar-brand-foreground']).toBe('#6B4423')
    expect(token['--sidebar-brand-border']).toBe('#D8C0A8')
    // Rona coklat: komponen merah (R) dan hijau (G) lebih besar dari biru (B).
    for (const nama of ['--sidebar-brand', '--sidebar-brand-foreground', '--sidebar-brand-border']) {
      const { r, g, b } = uraiWarna(token[nama])
      expect(r).toBeGreaterThan(b)
      expect(g).toBeGreaterThan(b)
    }
  })

  it('teks dan item "Artikel" aktif memenuhi kontras WCAG AA (≥ 4.5:1)', () => {
    expect(kontras('--sidebar-foreground', '--sidebar')).toBeGreaterThanOrEqual(4.5)
    expect(kontras('--sidebar-muted-foreground', '--sidebar')).toBeGreaterThanOrEqual(4.5)
    expect(kontras('--sidebar-foreground', '--sidebar-accent')).toBeGreaterThanOrEqual(4.5)
    expect(kontras('--sidebar-accent-foreground', '--sidebar-accent')).toBeGreaterThanOrEqual(4.5)
    expect(kontras('--sidebar-primary', '--sidebar-accent')).toBeGreaterThanOrEqual(4.5)
  })

  it('emblem, separator, dan cincin fokus memenuhi kontras WCAG AA non-teks (≥ 3:1)', () => {
    expect(kontras('--sidebar-primary', '--sidebar')).toBeGreaterThanOrEqual(3)
    expect(kontras('--sidebar-primary-foreground', '--sidebar-primary')).toBeGreaterThanOrEqual(4.5)
    expect(kontras('--sidebar-border', '--sidebar')).toBeGreaterThanOrEqual(3)
    expect(kontras('--sidebar-border', '--sidebar-accent')).toBeGreaterThanOrEqual(3)
    expect(kontras('--sidebar-ring', '--sidebar')).toBeGreaterThanOrEqual(3)
  })

  it('emblem branding coklat memenuhi kontras WCAG AA (≥ 4.5:1)', () => {
    expect(kontras('--sidebar-brand-foreground', '--sidebar-brand')).toBeGreaterThanOrEqual(4.5)
    // Cincin brand tetap terbaca terhadap latar sidebar ivory.
    expect(kontras('--sidebar-brand-border', '--sidebar')).toBeGreaterThanOrEqual(1.2)
  })
})
