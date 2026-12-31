import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AreaPeta } from '@/components/AreaPeta'
import type { LevelArea } from '@/lib/area'
import { pasangFetchBatas } from '@/test/fetch-batas'

function HarnessAreaPeta({ area = null }: { area?: string | null }) {
  const [level, setLevel] = useState<LevelArea>('desa')
  return (
    <AreaPeta
      area={area}
      namaArea={area ? 'Bedulu' : null}
      panelTerbuka
      levelArea={level}
      onLevelChange={setLevel}
      jumlahArtikelArea={0}
      jumlahArtikelPerRegion={{}}
      sinyalTampilkanSemuaBali={0}
      onPilihRegion={() => {}}
      onHapusArea={() => {}}
      onBukaPanel={() => {}}
    />
  )
}

describe('AreaPeta: wadah segmented control Level Area', () => {
  beforeEach(() => {
    pasangFetchBatas()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('membungkus ketiga chip level dalam satu wadah berpembatas jelas', () => {
    render(<HarnessAreaPeta />)

    const grup = screen.getByRole('group', { name: 'Level Area' })
    expect(grup).toHaveAttribute('data-slot', 'segmented-level')
    expect(grup).toHaveClass('rounded-lg', 'bg-white', 'ring-1', 'shadow-md', 'p-0.5')

    const tombolLevel = within(grup).getAllByRole('button')
    expect(tombolLevel.map((tombol) => tombol.textContent)).toEqual([
      'Desa',
      'Kecamatan',
      'Kabupaten',
    ])
    expect(within(grup).getByRole('button', { name: 'Desa' })).toHaveAttribute(
      'title',
      'Pilih Area level Desa',
    )
    expect(within(grup).getByRole('button', { name: 'Kecamatan' })).toHaveAttribute(
      'title',
      'Pilih Area level Kecamatan',
    )
    expect(within(grup).getByRole('button', { name: 'Kabupaten' })).toHaveAttribute(
      'title',
      'Pilih Area level Kabupaten',
    )
    expect(within(grup).getByRole('button', { name: 'Desa' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(within(grup).getByRole('button', { name: 'Kecamatan' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    // Mode Sebaran tetap chip terpisah di luar wadah.
    expect(within(grup).queryByRole('button', { name: 'Mode Sebaran' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mode Sebaran' })).toBeVisible()

    // Baris chip menyisihkan ruang kanan untuk toggle + kontrol zoom horizontal.
    const barisChip = document.querySelector('[data-slot="baris-chip"]')
    expect(barisChip).toHaveClass('top-3', 'right-32')
    expect(barisChip).not.toHaveClass('right-28')
  })

  it('tidak menyerap chip Area aktif/Hapus Area dan tetap bisa berganti level', async () => {
    const user = userEvent.setup()
    render(<HarnessAreaPeta area="51.04.02.2007" />)

    const grup = screen.getByRole('group', { name: 'Level Area' })
    expect(within(grup).queryByText(/Area aktif/)).not.toBeInTheDocument()
    expect(within(grup).queryByRole('button', { name: 'Hapus Area' })).not.toBeInTheDocument()
    expect(screen.getByText(/Area aktif/)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Hapus Area' })).toBeVisible()

    await user.click(within(grup).getByRole('button', { name: 'Kecamatan' }))
    expect(within(grup).getByRole('button', { name: 'Desa' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(within(grup).getByRole('button', { name: 'Kecamatan' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await user.click(within(grup).getByRole('button', { name: 'Kabupaten' }))
    expect(within(grup).getByRole('button', { name: 'Kecamatan' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(within(grup).getByRole('button', { name: 'Kabupaten' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})
