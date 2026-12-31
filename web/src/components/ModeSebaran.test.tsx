import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Katalog } from '@/components/Katalog'
import { AreaPeta } from '@/components/AreaPeta'
import type { LevelArea } from '@/lib/area'
import {
  artikelBeduluPura,
  artikelBeduluTradisi,
  artikelMasPura,
  artikelUmumPura,
  buatDataWeb,
} from '@/test/fixtures'
import { buatAdapterUrl } from '@/test/adapter-url-palsu'
import { buatPetaPalsu } from '@/test/peta-palsu'
import { pasangFetchBatas } from '@/test/fetch-batas'
import { klikKategori } from '@/test/filter-kategori'

const dataArea = buatDataWeb([
  artikelUmumPura,
  artikelBeduluPura,
  artikelBeduluTradisi,
  artikelMasPura,
])

const PetaPalsu = buatPetaPalsu()

describe('Katalog: state Mode Sebaran dan URL', () => {
  beforeEach(() => {
    pasangFetchBatas()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('default tidak menulis mode ke URL; toggle menyalakan/mematikan ?mode=sebaran', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    const toggle = screen.getByRole('button', { name: 'Mode Sebaran' })
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('region', { name: 'Peta' })).toHaveAttribute(
      'data-mode-sebaran',
      'false',
    )
    expect(url.search()).toBe('')

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(url.search()).toBe('?mode=sebaran')
    expect(screen.getByRole('region', { name: 'Peta' })).toHaveAttribute(
      'data-mode-sebaran',
      'true',
    )

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(url.search()).toBe('')
  })

  it('menulis URL kanonik dengan urutan area, kategori, mode, q, sort, parameter lain', () => {
    const url = buatAdapterUrl(
      '?sort=judul&utm=abc&q=bedulu&mode=sebaran&kategori=Pura&area=51.04.02.2007',
    )
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    expect(url.search()).toBe(
      '?area=51.04.02.2007&kategori=Pura&mode=sebaran&q=bedulu&sort=judul&utm=abc',
    )
    expect(screen.getByRole('button', { name: 'Mode Sebaran' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('back/forward memulihkan Mode Sebaran dari URL', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    await user.click(screen.getByRole('button', { name: 'Mode Sebaran' }))
    expect(url.search()).toBe('?mode=sebaran')

    url.pindahKe(0)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Mode Sebaran' })).toHaveAttribute(
        'aria-pressed',
        'false',
      ),
    )
    expect(screen.getByRole('region', { name: 'Peta' })).toHaveAttribute(
      'data-mode-sebaran',
      'false',
    )

    url.pindahKe(1)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Mode Sebaran' })).toHaveAttribute(
        'aria-pressed',
        'true',
      ),
    )
    expect(screen.getByRole('region', { name: 'Peta' })).toHaveAttribute(
      'data-mode-sebaran',
      'true',
    )
  })

  it('filter kategori dan pencarian mengubah data sebaran tanpa mematikan mode', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?mode=sebaran')
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    const jumlahRegion = (nama: string) =>
      screen.getByRole('button', { name: `Region ${nama}` }).getAttribute('data-jumlah-artikel')
    expect(jumlahRegion('Bedulu')).toBe('2')
    expect(jumlahRegion('Mas')).toBe('1')

    await klikKategori(user, 'Pura')
    expect(url.search()).toBe('?kategori=Pura&mode=sebaran')
    expect(jumlahRegion('Bedulu')).toBe('1')
    expect(jumlahRegion('Mas')).toBe('1')

    await user.type(screen.getByRole('searchbox', { name: 'Cari Artikel' }), 'tradisi')
    expect(url.search()).toBe('?kategori=Pura&mode=sebaran&q=tradisi')
    expect(jumlahRegion('Bedulu')).toBe('0')
    expect(jumlahRegion('Mas')).toBe('0')
  })
})

function HarnessAreaPeta({ jumlah }: { jumlah: Record<string, number> }) {
  const [level, setLevel] = useState<LevelArea>('desa')
  const [mode, setMode] = useState(false)
  return (
    <AreaPeta
      area={null}
      namaArea={null}
      panelTerbuka
      levelArea={level}
      onLevelChange={setLevel}
      modeSebaran={mode}
      onModeSebaranChange={setMode}
      jumlahArtikelArea={0}
      jumlahArtikelPerRegion={jumlah}
      sinyalTampilkanSemuaBali={0}
      onPilihRegion={() => {}}
      onHapusArea={() => {}}
      onBukaPanel={() => {}}
    />
  )
}

const jumlahMultiLevel = {
  '51.04.02.2007': 5,
  '51.04.02.2008': 1,
  '51.04.05.2002': 4,
}

const legenda = () => document.querySelector('[data-slot="legenda-sebaran"]') as HTMLElement | null

describe('AreaPeta: chip toggle dan legenda Mode Sebaran', () => {
  beforeEach(() => {
    pasangFetchBatas()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('toggle chip ber-aria-pressed dan legenda hanya tampil saat mode aktif', async () => {
    const user = userEvent.setup()
    render(<HarnessAreaPeta jumlah={jumlahMultiLevel} />)

    const toggle = screen.getByRole('button', { name: 'Mode Sebaran' })
    expect(toggle).toHaveAttribute('data-slot', 'toggle-sebaran')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(legenda()).toBeNull()

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(legenda()).not.toBeNull()
    expect(legenda()).toHaveClass('pointer-events-none')
    expect(within(legenda()!).getByText('5 Artikel')).toBeVisible()
    expect(within(legenda()!).getByText('0 Artikel')).toBeVisible()

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(legenda()).toBeNull()
  })

  it('mengganti level Area mengubah agregasi dan skala legenda', async () => {
    const user = userEvent.setup()
    render(<HarnessAreaPeta jumlah={jumlahMultiLevel} />)

    await user.click(screen.getByRole('button', { name: 'Mode Sebaran' }))
    expect(within(legenda()!).getByText('5 Artikel')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Kecamatan' }))
    expect(within(legenda()!).getByText('6 Artikel')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Kabupaten' }))
    expect(within(legenda()!).getByText('10 Artikel')).toBeVisible()
  })

  it('menampilkan "0 Artikel" saat tidak ada Artikel yang cocok', async () => {
    const user = userEvent.setup()
    render(<HarnessAreaPeta jumlah={{}} />)

    await user.click(screen.getByRole('button', { name: 'Mode Sebaran' }))
    expect(legenda()).not.toBeNull()
    expect(within(legenda()!).getByText('0 Artikel')).toBeVisible()
    expect(within(legenda()!).queryByText(/^\d+ Artikel$/)).toHaveTextContent('0 Artikel')
  })

  it('legenda memisahkan netral untuk 0 Artikel dan gradasi terang→gelap untuk jumlah > 0', async () => {
    const user = userEvent.setup()
    render(<HarnessAreaPeta jumlah={jumlahMultiLevel} />)

    await user.click(screen.getByRole('button', { name: 'Mode Sebaran' }))
    const netral = legenda()!.querySelector('[data-slot="legenda-netral"]') as HTMLElement
    const gradasi = legenda()!.querySelector('[data-slot="legenda-gradasi"]') as HTMLElement
    expect(netral).not.toBeNull()
    expect(gradasi).not.toBeNull()
    expect(gradasi.getAttribute('style')).toContain('linear-gradient')
    expect(gradasi.getAttribute('style')).not.toContain('#F4F0E7')
  })

  it('legenda di layar sempit diangkat di atas atribusi kanan bawah Leaflet', async () => {
    render(
      <AreaPeta
        area={null}
        namaArea={null}
        tampilan="sempit"
        panelTerbuka
        modeSebaran
        jumlahArtikelArea={0}
        jumlahArtikelPerRegion={jumlahMultiLevel}
        sinyalTampilkanSemuaBali={0}
        onPilihRegion={() => {}}
        onHapusArea={() => {}}
        onBukaPanel={() => {}}
      />,
    )
    expect(legenda()).toHaveClass('bottom-12')
    expect(legenda()).not.toHaveClass('bottom-3')
  })
})
