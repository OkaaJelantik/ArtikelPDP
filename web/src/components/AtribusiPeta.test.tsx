import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { AtribusiPeta } from '@/components/AtribusiPeta'
import {
  ATRIBUSI_BATAS,
  ATRIBUSI_OSM,
  URL_ATRIBUSI_BATAS,
  URL_ATRIBUSI_OSM,
  URL_LISENSI_ATRIBUSI,
} from '@/lib/batas-wilayah'

describe('AtribusiPeta', () => {
  it('menampilkan atribusi OCHA/BPS CC BY 3.0 IGO dan © OpenStreetMap contributors beserta tautannya', () => {
    const { container } = render(<AtribusiPeta />)

    expect(container).toHaveTextContent(ATRIBUSI_BATAS)
    expect(container).toHaveTextContent(ATRIBUSI_OSM)

    const tautanSumber = screen.getByRole('link', { name: /OCHA\/BPS/ })
    expect(tautanSumber).toHaveAttribute('href', URL_ATRIBUSI_BATAS)
    expect(tautanSumber).toHaveAttribute('target', '_blank')
    expect(tautanSumber).toHaveAttribute('rel', 'noopener noreferrer')

    const tautanLisensi = screen.getByRole('link', { name: 'CC BY 3.0 IGO' })
    expect(tautanLisensi).toHaveAttribute('href', URL_LISENSI_ATRIBUSI)

    const tautanOsm = screen.getByRole('link', { name: ATRIBUSI_OSM })
    expect(tautanOsm).toHaveAttribute('href', URL_ATRIBUSI_OSM)
    expect(tautanOsm).toHaveAttribute('target', '_blank')
    expect(tautanOsm).toHaveAttribute('rel', 'noopener noreferrer')
  })
})
