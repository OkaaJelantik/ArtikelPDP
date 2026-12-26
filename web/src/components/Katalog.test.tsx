import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { Katalog } from '@/components/Katalog'
import { artikelBaru, artikelLama, artikelTengah, buatDataWeb } from '@/test/fixtures'

const data = buatDataWeb([artikelLama, artikelBaru, artikelTengah])

const daftarArtikel = () => screen.getByRole('list', { name: 'Daftar Artikel' })

describe('Katalog', () => {
  it('menampilkan kartu Artikel dengan field lengkap dan urutan tanggal terbaru', () => {
    render(<Katalog data={data} />)

    const kartu = within(daftarArtikel()).getAllByRole('listitem')
    expect(kartu).toHaveLength(3)

    // fixture diinjeksi dengan urutan acak; tampilan harus terbaru dulu
    expect(kartu.map((li) => within(li).getByText(/^Artikel /).textContent)).toEqual([
      'Artikel Baru',
      'Artikel Tengah',
      'Artikel Lama',
    ])

    const baru = within(kartu[0])
    expect(baru.getByText('Artikel Baru')).toBeVisible()
    expect(baru.getByText('Ringkasan artikel baru yang cukup panjang untuk ditampilkan sebagai cuplikan.')).toBeVisible()
    expect(baru.getByText('Tradisi')).toBeVisible()
    expect(baru.getByText('13 Okt 2026')).toBeVisible()
    expect(baru.getByText('Penulis Baru')).toBeVisible()
    // lokasi null tampil sebagai pill netral "Bali (Umum)"
    expect(baru.getByText('Bali (Umum)')).toBeVisible()

    expect(within(kartu[1]).getByText('Ubud, Gianyar')).toBeVisible()
    expect(within(kartu[2]).getByText('Besakih, Karangasem')).toBeVisible()
  })

  it('membuka URL asli budayabali.com di tab baru dari kartu Artikel', () => {
    render(<Katalog data={data} />)

    const tautan = within(daftarArtikel()).getByRole('link', { name: /Artikel Baru/ })
    expect(tautan).toHaveAttribute('href', 'https://budayabali.com/id/artikel-baru')
    expect(tautan).toHaveAttribute('target', '_blank')
    expect(tautan).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('menampilkan Panel Navigasi dengan item Artikel aktif', () => {
    render(<Katalog data={data} />)

    const nav = screen.getByRole('navigation', { name: 'Panel Navigasi' })
    expect(within(nav).getByText('Budaya')).toBeVisible()
    const aktif = within(nav).getByRole('link', { name: 'Artikel' })
    expect(aktif).toHaveAttribute('aria-current', 'page')
  })
})
