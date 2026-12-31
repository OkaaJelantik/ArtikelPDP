import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { PanelNavigasi } from '@/components/PanelNavigasi'

/** Cari emblem branding (pembungkus ikon Flower2) dari sebuah nav. */
function emblem(nav: HTMLElement): HTMLElement {
  const ikon = nav.querySelector('svg.lucide-flower-2')
  expect(ikon).not.toBeNull()
  return ikon!.parentElement as HTMLElement
}

describe.each([
  ['samping', false],
  ['sempit', true],
] as const)('Panel Navigasi tampilan %s', (tampilan, sempit) => {
  it('menampilkan branding coklat yang non-interaktif', () => {
    const { container } = render(<PanelNavigasi sempit={sempit} />)
    const nav = screen.getByRole('navigation', { name: 'Panel Navigasi' })
    expect(nav).toHaveAttribute('data-tampilan', tampilan)

    const brand = emblem(nav)
    // Warna coklat eksplisit pada latar dan ikon.
    expect(brand.className).toMatch(/#F2E4D4/)
    expect(brand.className).toMatch(/#6B4423/)
    expect(brand.className).not.toMatch(/sidebar-primary/)

    // Branding bukan link/tombol dan tidak bisa difokus atau diklik.
    expect(brand.closest('a')).toBeNull()
    expect(brand.closest('button')).toBeNull()
    expect(brand.closest('[role="link"]')).toBeNull()
    expect(brand.closest('[tabindex]')).toBeNull()
    expect(brand.className).not.toMatch(/cursor-pointer|focus-visible|hover:/)

    // Hanya link "Artikel" yang menjadi navigasi.
    const links = within(nav).getAllByRole('link')
    expect(links).toHaveLength(1)
    expect(links[0]).toHaveAccessibleName('Artikel')
    expect(links[0]).toHaveAttribute('aria-current', 'page')
    expect(container.querySelectorAll('nav a')).toHaveLength(1)
  })
})

describe('Panel Navigasi: teks brand tampilan sempit', () => {
  it('tetap menampilkan "Katalog Budaya Bali" sebagai teks non-klik', () => {
    render(<PanelNavigasi sempit />)
    const nav = screen.getByRole('navigation', { name: 'Panel Navigasi' })
    const teks = within(nav).getByText('Katalog Budaya Bali')
    expect(teks).toBeVisible()
    expect(teks.closest('a')).toBeNull()
    expect(teks.closest('button')).toBeNull()
    expect(teks.closest('[role="link"]')).toBeNull()
    expect(teks.className).not.toMatch(/cursor-pointer|focus-visible|hover:/)
  })

  it('tampilan samping tidak menampilkan teks brand dan tetap punya tombol Artikel', () => {
    render(<PanelNavigasi />)
    const nav = screen.getByRole('navigation', { name: 'Panel Navigasi' })
    expect(within(nav).queryByText('Katalog Budaya Bali')).not.toBeInTheDocument()
    const artikel = within(nav).getByRole('link', { name: 'Artikel' })
    expect(artikel).toHaveAttribute('href', '/')
    expect(artikel).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByTitle('Artikel')).toBe(artikel)
  })
})
