import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Katalog } from '@/components/Katalog'
import {
  artikelBeduluPura,
  artikelBeduluTradisi,
  artikelLuarBaliPura,
  artikelMasPura,
  artikelUmumPura,
  buatDataWeb,
} from '@/test/fixtures'
import { buatAdapterUrl } from '@/test/adapter-url-palsu'
import { buatAdapterViewport } from '@/test/adapter-viewport-palsu'
import { buatPetaPalsu } from '@/test/peta-palsu'
import { pasangFetchBatas } from '@/test/fetch-batas'

const dataArea = buatDataWeb([
  artikelUmumPura,
  artikelLuarBaliPura,
  artikelBeduluPura,
  artikelBeduluTradisi,
  artikelMasPura,
])

const PetaPalsu = buatPetaPalsu()

const peta = () => screen.getByRole('region', { name: 'Peta' })
const sinyalReset = () => peta().getAttribute('data-sinyal-tampilkan-semua-bali')
const sheetPonsel = () => screen.queryByRole('dialog', { name: 'Panel Daftar' })
const daftarArtikel = () => screen.getByRole('list', { name: 'Daftar Artikel' })
const judulKartu = () =>
  within(daftarArtikel())
    .getAllByRole('listitem')
    .map((li) => within(li).getByText(/^Artikel /).textContent)

describe('Katalog: Escape melepas Area dan mengembalikan peta ke seluruh Bali', () => {
  beforeEach(() => {
    pasangFetchBatas()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('Escape melepas Area aktif tanpa mereset kategori/q/sort/parameter lain dan menaikkan sinyal reset peta', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl(
      '?area=51.04.02.2007&kategori=Pura&q=bedulu&sort=judul&utm=abc',
    )
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(sinyalReset()).toBe('0')

    await user.keyboard('{Escape}')

    // Area dilepas lewat jalur yang sama dengan Hapus Area: hanya `area` yang hilang.
    expect(url.search()).toBe('?kategori=Pura&q=bedulu&sort=judul&utm=abc')
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.getByText('Tanpa Area')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Pura' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('searchbox', { name: 'Cari Artikel' })).toHaveValue('bedulu')
    expect(screen.getByRole('combobox', { name: 'Urutkan Artikel' })).toHaveTextContent('Judul A–Z')
    // q=bedulu + kategori Pura tetap aktif setelah Area dilepas.
    expect(judulKartu()).toEqual(['Artikel Bedulu Pura'])
    // Sinyal reset tampilan diteruskan ke adapter peta.
    expect(sinyalReset()).toBe('1')
  })

  it('Escape tanpa Area aktif tetap meminta peta kembali ke seluruh Bali', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?kategori=Pura')
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    expect(sinyalReset()).toBe('0')

    await user.keyboard('{Escape}')
    expect(sinyalReset()).toBe('1')
    expect(url.search()).toBe('?kategori=Pura')

    await user.keyboard('{Escape}')
    expect(sinyalReset()).toBe('2')
  })

  it('Escape di dalam kolom pencarian diabaikan: Area tetap dan sinyal reset tidak berubah', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?area=51.04.02.2007')
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    const cari = screen.getByRole('searchbox', { name: 'Cari Artikel' })
    await user.click(cari)
    await user.keyboard('{Escape}')

    expect(url.search()).toBe('?area=51.04.02.2007')
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(sinyalReset()).toBe('0')
  })

  it('Escape dari elemen contenteditable/input/textarea/select diabaikan', () => {
    const url = buatAdapterUrl('?area=51.04.02.2007')
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    const area: HTMLElement = document.createElement('div')
    area.setAttribute('contenteditable', 'true')
    document.body.appendChild(area)
    const textarea = document.createElement('textarea')
    document.body.appendChild(textarea)
    const select = document.createElement('select')
    document.body.appendChild(select)
    const input = document.createElement('input')
    document.body.appendChild(input)

    try {
      for (const el of [area, textarea, select, input]) {
        fireEvent.keyDown(el, { key: 'Escape' })
      }
      expect(url.search()).toBe('?area=51.04.02.2007')
      expect(sinyalReset()).toBe('0')
    } finally {
      area.remove()
      textarea.remove()
      select.remove()
      input.remove()
    }
  })

  it('di ponsel saat sheet Panel Daftar terbuka, Escape menutup sheet dan Area tetap aktif', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?area=51.04.02.2007')
    const viewport = buatAdapterViewport(true)
    render(
      <Katalog
        data={dataArea}
        adapterPeta={PetaPalsu}
        adapterUrl={url.adapter}
        adapterViewport={viewport.adapter}
      />,
    )

    expect(sheetPonsel()).toBeInTheDocument()
    expect(sinyalReset()).toBe('0')

    await user.keyboard('{Escape}')

    expect(sheetPonsel()).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Buka Panel Daftar' })).toBeVisible()
    // Area tetap tersimpan dan badge tetap tampil setelah sheet ditutup.
    expect(url.search()).toBe('?area=51.04.02.2007')
    expect(screen.getByRole('button', { name: 'Badge Area: 2 artikel' })).toBeVisible()
    // Escape hanya menutup sheet: tidak ada reset tampilan peta.
    expect(sinyalReset()).toBe('0')
  })

  it('di ponsel saat sheet tertutup, Escape melepas Area dan menaikkan sinyal reset', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?area=51.04.02.2007')
    const viewport = buatAdapterViewport(true)
    render(
      <Katalog
        data={dataArea}
        adapterPeta={PetaPalsu}
        adapterUrl={url.adapter}
        adapterViewport={viewport.adapter}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Tutup Panel Daftar' }))
    expect(sheetPonsel()).not.toBeInTheDocument()

    await user.keyboard('{Escape}')

    expect(url.search()).toBe('')
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(sinyalReset()).toBe('1')
  })

  it('tombol Hapus Area tidak menaikkan sinyal reset tampilan peta', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?area=51.04.02.2007')
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    await user.click(screen.getByRole('button', { name: 'Hapus Area' }))

    expect(url.search()).toBe('')
    expect(sinyalReset()).toBe('0')
  })
})
