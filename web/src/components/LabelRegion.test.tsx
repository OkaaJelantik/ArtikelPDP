import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { LabelRegion } from '@/components/LabelRegion'

describe('LabelRegion', () => {
  it('menampilkan nama Region sebagai baris utama serta jumlah Artikel sebagai baris sekunder', () => {
    render(
      <LabelRegion nama="Bedulu" jumlahArtikel={2} posisi={{ x: 120, y: 48 }} />,
    )

    const label = screen.getByRole('tooltip')
    expect(label).toHaveTextContent('Bedulu')
    expect(label).toHaveTextContent('2 Artikel')

    const [utama, sekunder] = Array.from(label.querySelectorAll('p'))
    expect(utama).toHaveTextContent(/^Bedulu$/)
    expect(sekunder).toHaveTextContent(/^2 Artikel$/)
  })

  it('menampilkan 0 Artikel untuk Region tanpa Artikel yang cocok', () => {
    render(<LabelRegion nama="Bedulu" jumlahArtikel={0} posisi={{ x: 10, y: 20 }} />)

    const [utama, sekunder] = Array.from(screen.getByRole('tooltip').querySelectorAll('p'))
    expect(utama).toHaveTextContent(/^Bedulu$/)
    expect(sekunder).toHaveTextContent(/^0 Artikel$/)
  })

  it('diposisikan sesuai koordinat tampilan relatif wadah peta tanpa menghalangi pointer', () => {
    render(
      <LabelRegion nama="Gilimanuk" jumlahArtikel={3} posisi={{ x: 240, y: 96 }} />,
    )

    const label = screen.getByRole('tooltip')
    expect(label).toHaveStyle({ left: '240px', top: '96px' })
    expect(label).toHaveClass('pointer-events-none')
    // Harus di atas kontrol Leaflet (z-index 1000) dan tombol peta (z-[500]).
    expect(label).toHaveClass('z-[1100]')
  })

  it('mengikuti perubahan posisi kursor saat dirender ulang', () => {
    const { rerender } = render(
      <LabelRegion nama="Bedulu" jumlahArtikel={2} posisi={{ x: 10, y: 20 }} />,
    )
    expect(screen.getByRole('tooltip')).toHaveStyle({ left: '10px', top: '20px' })

    rerender(<LabelRegion nama="Bedulu" jumlahArtikel={2} posisi={{ x: 180, y: 130 }} />)
    expect(screen.getByRole('tooltip')).toHaveStyle({ left: '180px', top: '130px' })
  })
})
