import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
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
import { buatPetaPalsu, REGION_PALSU } from '@/test/peta-palsu'
import { pasangFetchBatas } from '@/test/fetch-batas'
import { klikKategori } from '@/test/filter-kategori'

const dataArea = buatDataWeb([
  artikelUmumPura,
  artikelLuarBaliPura,
  artikelBeduluPura,
  artikelBeduluTradisi,
  artikelMasPura,
])

const PetaPalsu = buatPetaPalsu()

const peta = () => screen.getByRole('region', { name: 'Peta' })
const panelDaftar = () => screen.queryByRole('region', { name: 'Panel Daftar' })
const sheetPonsel = () => screen.queryByRole('dialog', { name: 'Panel Daftar' })
const daftarArtikel = () => screen.getByRole('list', { name: 'Daftar Artikel' })
const judulKartu = () =>
  within(daftarArtikel())
    .getAllByRole('listitem')
    .map((li) => within(li).getByText(/^Artikel /).textContent)

/** Render Katalog dengan viewport sempit (ponsel) dan adapter peta palsu. */
function renderPonsel(
  url: ReturnType<typeof buatAdapterUrl> = buatAdapterUrl(),
  data: typeof dataArea = dataArea,
) {
  const viewport = buatAdapterViewport(true)
  render(
    <Katalog
      data={data}
      adapterPeta={PetaPalsu}
      adapterUrl={url.adapter}
      adapterViewport={viewport.adapter}
    />,
  )
  return { url, viewport }
}

describe('Katalog: tata letak ponsel dan bottom sheet Panel Daftar', () => {
  beforeEach(() => {
    pasangFetchBatas()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('viewport sempit menampilkan peta di atas dan Panel Daftar sebagai bottom sheet pada top bar', () => {
    const { url } = renderPonsel()

    expect(peta()).toBeVisible()
    const sheet = sheetPonsel()
    expect(sheet).toBeInTheDocument()
    expect(sheet).toHaveAttribute('data-side', 'bottom')
    expect(within(sheet!).getByRole('region', { name: 'Panel Daftar' })).toBeVisible()
    // Peta mendahului sheet dalam urutan dokumen (peta di atas, panel di bawah).
    expect(peta().compareDocumentPosition(sheet!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByRole('main')).toHaveClass('flex-col')
    // Area peta dipadatkan di atas bottom sheet, jadi pusat wadah peta = area terlihat.
    expect(screen.getByRole('main')).toHaveClass('pb-[var(--tinggi-sheet-ponsel)]')

    const nav = screen.getByRole('navigation', { name: 'Panel Navigasi' })
    expect(nav).toHaveAttribute('data-tampilan', 'sempit')
    expect(within(nav).getByText('Katalog Budaya Bali')).toBeVisible()
    expect(within(nav).getByRole('link', { name: 'Artikel' })).toHaveAttribute('aria-current', 'page')
    expect(url.search()).toBe('')
  })

  it('menampilkan Last Updated di baris chip peta tanpa membuka Panel Daftar', async () => {
    const user = userEvent.setup()
    const viewport = buatAdapterViewport(true)
    render(
      <Katalog
        data={{ ...dataArea, diperbarui: '2026-12-08T05:19:58.000Z' }}
        adapterUrl={buatAdapterUrl().adapter}
        adapterViewport={viewport.adapter}
      />,
    )

    const nav = screen.getByRole('navigation', { name: 'Panel Navigasi' })
    expect(nav).toHaveAttribute('data-tampilan', 'sempit')
    const chipBar = screen
      .getByRole('region', { name: 'Area Peta' })
      .querySelector('[data-slot="baris-chip"]') as HTMLElement | null
    expect(chipBar).not.toBeNull()
    expect(chipBar).toHaveClass('flex')
    expect(within(chipBar!).getByText('Last Updated')).toBeVisible()
    const waktu = chipBar!.querySelector('time')
    expect(waktu).toHaveAttribute('dateTime', '2026-12-08T05:19:58.000Z')
    expect(waktu?.textContent).toBe('8 Des 2026, 13.19')
    // Top bar tetap setinggi 48px (h-12).
    expect(nav.querySelector(':scope > div')).toHaveClass('h-12')

    // Menutup Panel Daftar tidak menyembunyikan label.
    await user.click(screen.getByRole('button', { name: 'Tutup Panel Daftar' }))
    expect(sheetPonsel()).not.toBeInTheDocument()
    expect(within(chipBar!).getByText('Last Updated')).toBeVisible()
    expect(within(chipBar!).getByText('8 Des 2026, 13.19')).toBeVisible()
  })

  it('AreaPeta tetap dirender di layar sempit (tidak lagi hidden lg:block)', () => {
    const url = buatAdapterUrl()
    const viewport = buatAdapterViewport(true)
    render(
      <Katalog data={dataArea} adapterUrl={url.adapter} adapterViewport={viewport.adapter} />,
    )

    const areaPeta = screen.getByRole('region', { name: 'Area Peta' })
    expect(areaPeta).toBeVisible()
    expect(areaPeta).not.toHaveClass('hidden')
    expect(screen.getByLabelText('Peta batas desa dan kelurahan Bali')).toBeInTheDocument()
  })

  it('menutup sheet menampilkan badge Area + bilah Buka Panel Daftar; membukanya kembali menampilkan highlight', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?area=51.04.02.2007')
    renderPonsel(url)

    expect(await screen.findByText('Area aktif · Bedulu')).toBeVisible()
    expect(sheetPonsel()).toBeInTheDocument()
    expect(panelDaftar()).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await user.click(screen.getByRole('button', { name: 'Tutup Panel Daftar' }))

    expect(sheetPonsel()).not.toBeInTheDocument()
    expect(panelDaftar()).not.toBeInTheDocument()
    expect(peta()).toBeVisible()
    expect(screen.getByRole('main')).toHaveClass('pb-[var(--tinggi-bilah-buka)]')
    expect(screen.getByRole('button', { name: 'Buka Panel Daftar' })).toBeVisible()
    const badge = screen.getByRole('button', { name: 'Badge Area: 2 artikel' })
    expect(badge).toBeVisible()
    expect(badge).toHaveAttribute(
      'data-centroid',
      `${REGION_PALSU.bedulu.centroid.lat},${REGION_PALSU.bedulu.centroid.lng}`,
    )
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    // Area tetap tersimpan di URL saat panel ditutup.
    expect(url.search()).toBe('?area=51.04.02.2007')

    await user.click(badge)

    expect(sheetPonsel()).toBeInTheDocument()
    expect(within(sheetPonsel()!).getByRole('region', { name: 'Panel Daftar' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.queryByRole('button', { name: /^Badge Area: / })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Buka Panel Daftar' })).not.toBeInTheDocument()
    expect(url.search()).toBe('?area=51.04.02.2007')
    expect(judulKartu()).toEqual(['Artikel Bedulu Pura', 'Artikel Bedulu Tradisi'])
  })

  it('tanpa Area: menutup sheet tidak menampilkan badge, bilah Buka Panel Daftar tetap ada', async () => {
    const user = userEvent.setup()
    const { url } = renderPonsel()

    await user.click(screen.getByRole('button', { name: 'Tutup Panel Daftar' }))

    expect(sheetPonsel()).not.toBeInTheDocument()
    expect(panelDaftar()).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Badge Area: / })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Buka Panel Daftar' })).toBeVisible()
    expect(url.search()).toBe('')

    await user.click(screen.getByRole('button', { name: 'Buka Panel Daftar' }))

    expect(sheetPonsel()).toBeInTheDocument()
    expect(within(sheetPonsel()!).getByRole('region', { name: 'Panel Daftar' })).toBeVisible()
    expect(screen.queryByRole('button', { name: /^Badge Area: / })).not.toBeInTheDocument()
    expect(url.search()).toBe('')
  })
})

describe('Katalog: pemilihan Region via sentuhan/tap di layar sempit', () => {
  beforeEach(() => {
    pasangFetchBatas()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('tap Region saat sheet terbuka memilih Area, memfilter daftar, dan sheet tetap terbuka', async () => {
    const user = userEvent.setup()
    const { url } = renderPonsel()

    expect(sheetPonsel()).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Region Bedulu' }))

    expect(url.search()).toBe('?area=51.04.02.2007')
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(sheetPonsel()).toBeInTheDocument()
    expect(within(sheetPonsel()!).getByRole('region', { name: 'Panel Daftar' })).toBeVisible()
    expect(judulKartu()).toEqual(['Artikel Bedulu Pura', 'Artikel Bedulu Tradisi'])

    // Tap Region lain menggantikan Area.
    await user.click(screen.getByRole('button', { name: 'Region Mas' }))
    expect(url.search()).toBe('?area=51.04.05.2002')
    expect(judulKartu()).toEqual(['Artikel Mas Pura'])
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    // Tap Region yang sama menghapus Area.
    await user.click(screen.getByRole('button', { name: 'Region Mas' }))
    expect(url.search()).toBe('')
    expect(judulKartu()).toHaveLength(5)
    expect(screen.getByRole('button', { name: 'Region Mas' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(sheetPonsel()).toBeInTheDocument()
  })

  it('tap Region saat sheet tertutup memilih Area dan langsung menampilkan badge', async () => {
    const user = userEvent.setup()
    const { url } = renderPonsel()

    await user.click(screen.getByRole('button', { name: 'Tutup Panel Daftar' }))
    expect(sheetPonsel()).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Region Bedulu' }))

    expect(url.search()).toBe('?area=51.04.02.2007')
    expect(screen.getByRole('button', { name: 'Badge Area: 2 artikel' })).toBeVisible()
    expect(sheetPonsel()).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Badge Area: 2 artikel' }))
    expect(sheetPonsel()).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(judulKartu()).toEqual(['Artikel Bedulu Pura', 'Artikel Bedulu Tradisi'])
  })

  it('tombol Hapus Area tetap menghapus Area di layar sempit', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?area=51.04.02.2007')
    renderPonsel(url)

    await user.click(screen.getByRole('button', { name: 'Hapus Area' }))

    expect(url.search()).toBe('')
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(sheetPonsel()).toBeInTheDocument()
  })
})

describe('Katalog: filter, pencarian, sort, dan empty state di layar sempit', () => {
  beforeEach(() => {
    pasangFetchBatas()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('filter kategori, pencarian, sort, dan reset empty state tetap tersimpan di URL', async () => {
    const user = userEvent.setup()
    const { url } = renderPonsel()
    const sheet = () => sheetPonsel()!

    await klikKategori(user, 'Pura', sheet())
    expect(url.search()).toBe('?kategori=Pura')

    const cari = within(sheet()).getByRole('searchbox', { name: 'Cari Artikel' })
    await user.type(cari, 'mas')
    expect(judulKartu()).toEqual(['Artikel Mas Pura'])
    expect(url.search()).toBe('?kategori=Pura&q=mas')

    await user.click(within(sheet()).getByRole('button', { name: 'Hapus pencarian' }))
    expect(url.search()).toBe('?kategori=Pura')

    const urut = within(sheet()).getByRole('combobox', { name: 'Urutkan Artikel' })
    await user.click(urut)
    await user.click(screen.getByRole('option', { name: 'Terlama' }))
    expect(url.search()).toBe('?kategori=Pura&sort=terlama')
    expect(judulKartu()).toEqual([
      'Artikel Bedulu Pura',
      'Artikel Luar Bali Pura',
      'Artikel Mas Pura',
      'Artikel Umum Pura',
    ])

    await user.type(cari, 'tidak-ada')
    expect(screen.getByRole('heading', { name: 'Tidak ada Artikel yang cocok' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Atur Ulang Filter' })).toBeVisible()
    expect(url.search()).toBe('?kategori=Pura&q=tidak-ada&sort=terlama')

    await user.click(screen.getByRole('button', { name: 'Atur Ulang Filter' }))
    expect(url.search()).toBe('')
    expect(judulKartu()).toHaveLength(5)
    expect(within(sheet()).getByRole('searchbox', { name: 'Cari Artikel' })).toHaveValue('')
    expect(sheetPonsel()).toBeInTheDocument()
  })

  it('empty state dengan Area tetap menyediakan reset filter (Area tetap) dan hapus Area & Lihat Semua', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?area=51.04.02.2007&kategori=Pura&q=tradisi&sort=judul')
    renderPonsel(url)

    expect(screen.getByRole('heading', { name: 'Tidak ada Artikel yang cocok' })).toBeVisible()
    const pesan = screen.getByRole('status')
    expect(within(pesan).getByRole('button', { name: 'Atur Ulang Filter' })).toBeVisible()
    expect(within(pesan).getByRole('button', { name: 'Hapus Area & Lihat Semua' })).toBeVisible()

    await user.click(within(pesan).getByRole('button', { name: 'Atur Ulang Filter' }))
    expect(url.search()).toBe('?area=51.04.02.2007')
    expect(judulKartu()).toEqual(['Artikel Bedulu Pura', 'Artikel Bedulu Tradisi'])

    await user.type(screen.getByRole('searchbox', { name: 'Cari Artikel' }), 'zzz')
    expect(screen.getByRole('heading', { name: 'Tidak ada Artikel yang cocok' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Hapus Area & Lihat Semua' }))

    expect(url.search()).toBe('')
    expect(judulKartu()).toHaveLength(5)
    expect(sheetPonsel()).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })
})

describe('Katalog: seam viewport', () => {
  beforeEach(() => {
    pasangFetchBatas()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('viewport lebar tetap menampilkan panel samping tanpa sheet, dan berubahan viewport memindahkan panel', () => {
    const url = buatAdapterUrl()
    const viewport = buatAdapterViewport(false)
    render(
      <Katalog
        data={dataArea}
        adapterPeta={PetaPalsu}
        adapterUrl={url.adapter}
        adapterViewport={viewport.adapter}
      />,
    )

    expect(sheetPonsel()).not.toBeInTheDocument()
    expect(panelDaftar()).toBeVisible()
    const nav = screen.getByRole('navigation', { name: 'Panel Navigasi' })
    expect(nav).toHaveAttribute('data-tampilan', 'samping')
    expect(within(nav).queryByText('Budaya')).not.toBeInTheDocument()
    expect(within(nav).queryByText('Artikel')).not.toBeInTheDocument()
    expect(nav).toHaveClass('w-14')

    act(() => viewport.aturSempit(true))

    expect(sheetPonsel()).toBeInTheDocument()
    expect(within(sheetPonsel()!).getByRole('region', { name: 'Panel Daftar' })).toBeVisible()
    expect(screen.getByRole('navigation', { name: 'Panel Navigasi' })).toHaveAttribute(
      'data-tampilan',
      'sempit',
    )
    expect(url.search()).toBe('')
  })
})
