import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Katalog } from '@/components/Katalog'
import { AreaPeta } from '@/components/AreaPeta'
import type { Artikel } from '@/types'
import { pasangFetchBatas } from '@/test/fetch-batas'
import { buatAdapterUrl } from '@/test/adapter-url-palsu'
import { buatAdapterViewport } from '@/test/adapter-viewport-palsu'
import { buatPetaPalsu } from '@/test/peta-palsu'
import {
  CELAH_PANEL_INFO,
  TOP_MIN_PANEL_INFO,
} from '@/lib/panel-info'
import {
  artikelBeduluPura,
  artikelBeduluTradisi,
  artikelLuarBaliPura,
  artikelMasPura,
  artikelUmumPura,
  buatDataWeb,
} from '@/test/fixtures'

const dataArea = buatDataWeb([
  artikelUmumPura,
  artikelLuarBaliPura,
  artikelBeduluPura,
  artikelBeduluTradisi,
  artikelMasPura,
])

const PetaPalsu = buatPetaPalsu()

const panelInfo = () => screen.queryByRole('region', { name: 'Panel Info' })
const toggleInfo = () =>
  screen.getByRole('button', { name: /(Tampilkan|Sembunyikan) Panel Info/ })
const dialogInfo = () => screen.queryByRole('dialog', { name: 'Panel Info' })

function renderDesktop(
  url = buatAdapterUrl(),
  data: typeof dataArea = dataArea,
) {
  const viewport = buatAdapterViewport(false)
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

function renderPonsel(url = buatAdapterUrl()) {
  const viewport = buatAdapterViewport(true)
  render(
    <Katalog
      data={dataArea}
      adapterPeta={PetaPalsu}
      adapterUrl={url.adapter}
      adapterViewport={viewport.adapter}
    />,
  )
  return { url, viewport }
}

describe('Panel Info: toggle, default viewport, dan collapse', () => {
  beforeEach(() => {
    pasangFetchBatas()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('desktop default terbuka; toggle menutup/membuka dengan aria-pressed dan label dinamis tanpa mengubah URL', async () => {
    const user = userEvent.setup()
    const { url } = renderDesktop()

    expect(panelInfo()).toBeInTheDocument()
    expect(toggleInfo()).toHaveAttribute('aria-pressed', 'true')
    expect(toggleInfo()).toHaveAccessibleName('Sembunyikan Panel Info')
    expect(url.search()).toBe('')

    await user.click(toggleInfo())
    expect(panelInfo()).not.toBeInTheDocument()
    expect(toggleInfo()).toHaveAttribute('aria-pressed', 'false')
    expect(toggleInfo()).toHaveAccessibleName('Tampilkan Panel Info')
    expect(url.search()).toBe('')

    await user.click(toggleInfo())
    expect(panelInfo()).toBeInTheDocument()
    expect(toggleInfo()).toHaveAttribute('aria-pressed', 'true')
    expect(url.search()).toBe('')
  })

  it('tombol collapse memakai ikon chevron, bukan X, dan menutup panel', async () => {
    const user = userEvent.setup()
    renderDesktop()

    const panel = panelInfo()!
    expect(panel.querySelector('.lucide-x')).toBeNull()

    const collapse = within(panel).getByRole('button', { name: 'Tutup Panel Info' })
    expect(collapse.querySelector('.lucide-chevron-right')).not.toBeNull()
    expect(collapse.querySelector('.lucide-x')).toBeNull()

    await user.click(collapse)
    expect(panelInfo()).not.toBeInTheDocument()
    expect(toggleInfo()).toHaveAttribute('aria-pressed', 'false')
  })

  it('ponsel default tertutup; dibuka sebagai bottom sheet dan collapse tetap chevron', async () => {
    const user = userEvent.setup()
    const { url } = renderPonsel()

    expect(panelInfo()).not.toBeInTheDocument()
    expect(toggleInfo()).toHaveAttribute('aria-pressed', 'false')
    expect(toggleInfo()).toHaveAccessibleName('Tampilkan Panel Info')

    await user.click(toggleInfo())

    const dialog = dialogInfo()
    expect(dialog).toBeInTheDocument()
    expect(dialog).toHaveAttribute('data-side', 'bottom')
    expect(within(dialog!).getByRole('region', { name: 'Panel Info' })).toBeVisible()
    expect(toggleInfo()).toHaveAttribute('aria-pressed', 'true')
    expect(url.search()).toBe('')

    const panel = within(dialog!).getByRole('region', { name: 'Panel Info' })
    expect(panel.querySelector('.lucide-x')).toBeNull()
    const recent = within(panel).getByRole('region', { name: 'Recent' })
    const statistik = within(panel).getByRole('region', { name: 'Statistik' })
    expect(recent).toBeVisible()
    expect(statistik).toBeVisible()
    expect(recent.parentElement).toBe(statistik.parentElement)
    expect(recent.parentElement).toHaveClass('gap-3')
    const wadahGulir = panel.querySelector(':scope > .tanpa-scrollbar')
    expect(wadahGulir).not.toBeNull()
    expect(wadahGulir).toHaveClass(
      'overflow-y-auto',
      'tanpa-scrollbar',
    )
    expect(within(panel).queryByRole('tablist')).not.toBeInTheDocument()
    expect(within(panel).queryByRole('tab')).not.toBeInTheDocument()
    const collapse = within(dialog!).getByRole('button', { name: 'Tutup Panel Info' })
    expect(collapse.querySelector('.lucide-chevron-right')).not.toBeNull()

    await user.click(collapse)
    expect(dialogInfo()).not.toBeInTheDocument()
    expect(toggleInfo()).toHaveAttribute('aria-pressed', 'false')
  })

  it('mengubah viewport ke sempit menutup Panel Info dan kembali terbuka saat kembali desktop', async () => {
    const { viewport, url } = renderDesktop()
    expect(panelInfo()).toBeInTheDocument()

    act(() => viewport.aturSempit(true))
    await waitFor(() => expect(dialogInfo()).not.toBeInTheDocument())
    expect(toggleInfo()).toHaveAttribute('aria-pressed', 'false')

    act(() => viewport.aturSempit(false))
    await waitFor(() => expect(panelInfo()).toBeInTheDocument())
    expect(toggleInfo()).toHaveAttribute('aria-pressed', 'true')
    expect(url.search()).toBe('')
  })

  it('Escape di ponsel menutup bottom sheet Panel Info terlebih dahulu', async () => {
    const user = userEvent.setup()
    const { url } = renderPonsel()

    await user.click(toggleInfo())
    expect(dialogInfo()).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(dialogInfo()).not.toBeInTheDocument()
    expect(url.search()).toBe('')

    await user.click(toggleInfo())
    await user.keyboard('{Escape}')
    expect(dialogInfo()).not.toBeInTheDocument()
  })

  it('di ponsel Panel Info dan Panel Daftar saling eksklusif; badge Area tetap membuka Panel Daftar', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?area=51.04.02.2007')
    renderPonsel(url)
    const sheetDaftar = () => screen.queryByRole('dialog', { name: 'Panel Daftar' })

    expect(sheetDaftar()).toBeInTheDocument()
    expect(dialogInfo()).not.toBeInTheDocument()

    // Membuka Panel Info menutup bottom sheet Panel Daftar.
    await user.click(toggleInfo())
    expect(dialogInfo()).toBeInTheDocument()
    expect(sheetDaftar()).not.toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveClass('pb-[var(--tinggi-sheet-ponsel)]')
    expect(screen.queryByRole('button', { name: 'Buka Panel Daftar' })).not.toBeInTheDocument()
    // Area tetap aktif dan badge Area tetap tersedia di peta.
    expect(url.search()).toBe('?area=51.04.02.2007')
    const badge = screen.getByRole('button', { name: 'Badge Area: 2 artikel' })
    expect(badge).toBeVisible()

    // Membuka Panel Daftar (lewat Badge Area) menutup Panel Info.
    await user.click(badge)
    expect(sheetDaftar()).toBeInTheDocument()
    expect(dialogInfo()).not.toBeInTheDocument()
    expect(toggleInfo()).toHaveAttribute('aria-pressed', 'false')
    expect(url.search()).toBe('?area=51.04.02.2007')
  })

  it('Escape menutup bottom sheet yang sedang terbuka saat hanya Panel Info yang tampil', async () => {
    const user = userEvent.setup()
    renderPonsel()

    await user.click(toggleInfo())
    expect(dialogInfo()).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Panel Daftar' })).not.toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(dialogInfo()).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Buka Panel Daftar' })).toBeVisible()
  })

  it('di desktop Panel Daftar dan Panel Info tetap independen', async () => {
    const user = userEvent.setup()
    renderDesktop()

    expect(screen.getByRole('region', { name: 'Panel Daftar' })).toBeInTheDocument()
    expect(panelInfo()).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Tutup Panel Daftar' }))
    expect(screen.queryByRole('region', { name: 'Panel Daftar' })).not.toBeInTheDocument()
    expect(panelInfo()).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Buka Panel Daftar' }))
    expect(screen.getByRole('region', { name: 'Panel Daftar' })).toBeInTheDocument()
    expect(panelInfo()).toBeInTheDocument()
  })
})

describe('Panel Info: dua kartu terpisah Recent dan Statistik', () => {
  beforeEach(() => {
    pasangFetchBatas()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const kartuRecent = () =>
    within(panelInfo()!).getByRole('region', { name: 'Recent' })
  const kartuStatistik = () =>
    within(panelInfo()!).getByRole('region', { name: 'Statistik' })

  it('menampilkan dua kartu terpisah tanpa tab; Recent maksimal 2 Artikel dan tautan tab baru', () => {
    const banyak: Artikel[] = Array.from({ length: 10 }, (_, i) => ({
      ...artikelBeduluPura,
      id: 100 + i,
      judul: `Artikel Banyak ${i + 1}`,
      tanggal: `2026-${String(i + 1).padStart(2, '0')}-01`,
      region: null,
    }))
    renderDesktop(buatAdapterUrl(), buatDataWeb(banyak))

    const panel = panelInfo()!
    expect(within(panel).queryByRole('tablist')).not.toBeInTheDocument()
    expect(within(panel).queryByRole('tab')).not.toBeInTheDocument()
    expect(within(panel).queryByRole('tabpanel')).not.toBeInTheDocument()

    const recent = within(panel).getByRole('region', { name: 'Recent' })
    const statistik = within(panel).getByRole('region', { name: 'Statistik' })
    expect(recent).toBeVisible()
    expect(statistik).toBeVisible()
    expect(recent).toHaveAttribute('data-slot', 'panel-info-recent')
    expect(statistik).toHaveAttribute('data-slot', 'panel-info-statistik')
    // Dua kartu bertumpuk dalam satu wadah dengan gap.
    const wadahKartu = recent.parentElement!
    expect(wadahKartu).toBe(statistik.parentElement)
    expect(wadahKartu).toHaveClass('gap-3')
    expect(within(recent).getByRole('heading', { name: 'Recent' })).toBeVisible()
    expect(within(statistik).getByRole('heading', { name: 'Statistik' })).toBeVisible()

    const items = within(recent).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('Artikel Banyak 10')
    expect(items[1]).toHaveTextContent('Artikel Banyak 9')

    const link = within(items[0]).getByRole('link', { name: /Artikel Banyak 10/ })
    expect(link).toHaveAttribute('href', 'https://budayabali.com/id/artikel-bedulu-pura')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(within(items[0]).getByText('Bedulu, Gianyar')).toBeVisible()
    expect(items[0].querySelector('time')).toHaveAttribute('dateTime', '2026-10-01')

    // Kartu Statistik tetap tampil bersamaan tanpa perlu berpindah tab.
    expect(within(statistik).getByText('Total Artikel')).toBeVisible()
    expect(within(statistik).getByText('Total Artikel').parentElement).toHaveTextContent('10')
  })

  it('Recent dan Statistik mengikuti filter kategori, pencarian, dan Area aktif', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?area=51.04.02.2007')
    renderDesktop(url)

    // Area Bedulu: hanya dua Artikel Bedulu.
    expect(
      within(kartuRecent())
        .getAllByRole('listitem')
        .map((li) => within(li).queryByRole('link')?.textContent),
    ).toEqual([
      expect.stringContaining('Artikel Bedulu Pura'),
      expect.stringContaining('Artikel Bedulu Tradisi'),
    ])

    // Filter kategori Pura mempersempit Recent dan Statistik.
    await user.click(screen.getByRole('button', { name: 'Filter kategori' }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: 'Pura' }))
    await user.keyboard('{Escape}')

    expect(within(kartuRecent()).getAllByRole('listitem')).toHaveLength(1)
    expect(
      within(kartuRecent()).getByRole('link', { name: /Artikel Bedulu Pura/ }),
    ).toBeVisible()

    const statistik = kartuStatistik()
    expect(within(statistik).getByText('Total Artikel')).toBeVisible()
    const kategori = within(statistik).getByRole('region', {
      name: 'Statistik per kategori',
    })
    expect(within(kategori).getByText('Pura')).toBeVisible()
    expect(within(kategori).queryByText('Tradisi')).not.toBeInTheDocument()
    // Nama kabupaten di-resolve dari index batas wilayah.
    expect(await within(statistik).findByText('Kabupaten Gianyar')).toBeVisible()
    const kabupaten = within(statistik).getByRole('region', {
      name: 'Statistik per kabupaten',
    })
    expect(within(kabupaten).queryByText('Tanpa Region')).not.toBeInTheDocument()
    expect(within(kabupaten).getByText('Kabupaten Gianyar').parentElement).toHaveTextContent('1')

    // Hapus Area: semua Artikel Pura masuk, termasuk tanpa Region.
    await user.click(screen.getByRole('button', { name: 'Hapus Area' }))
    const statistikBaru = kartuStatistik()
    await waitFor(() =>
      expect(within(statistikBaru).getByText('Tanpa Region')).toBeVisible(),
    )
    expect(within(statistikBaru).getByText('Total Artikel').parentElement).toHaveTextContent('4')
  })

  it('menampilkan empty state saat tidak ada Artikel cocok', () => {
    renderDesktop(buatAdapterUrl('?q=tidak-ada'))

    const recent = kartuRecent()
    expect(
      within(recent).getByText('Tidak ada Artikel yang cocok dengan filter saat ini.'),
    ).toBeVisible()
    expect(within(recent).queryByRole('list')).not.toBeInTheDocument()

    const statistik = kartuStatistik()
    expect(
      within(statistik).getByText('Tidak ada Artikel yang cocok dengan filter saat ini.'),
    ).toBeVisible()
    expect(within(statistik).getByText('Total Artikel')).toBeVisible()
    expect(within(statistik).getByText('Total Artikel').parentElement).toHaveTextContent('0')
  })
})

describe('Panel Info: toggle di AreaPeta', () => {
  beforeEach(() => {
    pasangFetchBatas()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('menaruh toggle di pojok kanan atas tanpa menabrak kontrol peta lain', () => {
    render(
      <AreaPeta
        area={null}
        namaArea={null}
        panelTerbuka
        jumlahArtikelArea={0}
        jumlahArtikelPerRegion={{}}
        sinyalTampilkanSemuaBali={0}
        onPilihRegion={() => {}}
        onHapusArea={() => {}}
        onBukaPanel={() => {}}
      />,
    )

    const toggle = screen.getByRole('button', { name: 'Tampilkan Panel Info' })
    expect(toggle).toHaveAttribute('data-slot', 'toggle-panel-info')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(toggle).toHaveClass('absolute', 'top-3', 'right-3')
    expect(toggle.querySelector('.lucide-chart-column')).not.toBeNull()
    expect(toggle.querySelector('.lucide-panel-right')).toBeNull()

    const zoomIn = screen.getByRole('button', { name: 'Perbesar peta' })
    const zoomOut = screen.getByRole('button', { name: 'Perkecil peta' })
    const wadahZoom = zoomIn.closest('.absolute')
    expect(wadahZoom).not.toBeNull()
    expect(wadahZoom).toHaveAttribute('data-slot', 'kontrol-peta')
    expect(wadahZoom).toHaveClass('top-3', 'right-14')
    const barisZoom = zoomIn.closest('[data-slot="kontrol-zoom"]')
    expect(barisZoom).not.toBeNull()
    expect(barisZoom).toBe(zoomOut.closest('[data-slot="kontrol-zoom"]'))
    expect(barisZoom).toHaveClass('flex-row')
    expect(zoomIn.parentElement).toBe(barisZoom)
    expect(zoomOut.parentElement).toBe(barisZoom)
    expect(screen.queryByRole('button', { name: /Semua Bali/ })).not.toBeInTheDocument()
    expect(zoomIn.querySelector('.lucide-maximize-2')).toBeNull()
    const barisChip = document.querySelector('[data-slot="baris-chip"]')
    expect(barisChip).toHaveClass('top-3', 'right-32')
    expect(barisChip).not.toHaveClass('right-28')
    expect(screen.getByRole('button', { name: 'Mode Sebaran' })).toBeVisible()
    expect(screen.getByRole('group', { name: 'Level Area' })).toBeVisible()
  })

  it('Panel Info desktop dimulai di bawah baris chip dan kontrol peta serta menyisihkan atribusi', async () => {
    const rectAsli = Element.prototype.getBoundingClientRect
    const buatKotak = (x: number, y: number, lebar: number, tinggi: number): DOMRect =>
      ({
        x,
        y,
        left: x,
        top: y,
        right: x + lebar,
        bottom: y + tinggi,
        width: lebar,
        height: tinggi,
        toJSON: () => ({}),
      }) as DOMRect
    const kotakChip = buatKotak(12, 12, 380, 28)
    const kotakKontrol = buatKotak(400, 12, 66, 34)
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: Element) {
        if (this.matches('[data-slot="baris-chip"]')) {
          return kotakChip
        }
        if (this.matches('[data-slot="kontrol-peta"]')) {
          return kotakKontrol
        }
        return rectAsli.call(this)
      },
    )

    try {
      render(
        <Katalog
          data={dataArea}
          adapterPeta={AreaPeta}
          adapterUrl={buatAdapterUrl().adapter}
          adapterViewport={buatAdapterViewport(false).adapter}
        />,
      )

      const wadahPanel = document.querySelector(
        '[data-slot="panel-info-mengambang"]',
      ) as HTMLElement
      await waitFor(() => {
        expect(parseFloat(wadahPanel.style.top)).toBeGreaterThanOrEqual(
          kotakChip.bottom + CELAH_PANEL_INFO,
        )
      })
      expect(parseFloat(wadahPanel.style.top)).toBeGreaterThanOrEqual(
        TOP_MIN_PANEL_INFO,
      )
      expect(parseFloat(wadahPanel.style.top)).toBeGreaterThanOrEqual(
        kotakKontrol.bottom + CELAH_PANEL_INFO,
      )

      const areaPeta = screen.getByRole('region', { name: 'Area Peta' })
      expect(areaPeta).toHaveAttribute('data-panel-info-terbuka', 'true')
      expect(areaPeta.querySelector('[data-slot="atribusi-footer"]')).not.toBeNull()
    } finally {
      spy.mockRestore()
    }
  })

  it('di ponsel Panel Info bottom sheet tidak menyalakan reservasi atribusi kanan', async () => {
    const user = userEvent.setup()
    render(
      <Katalog
        data={dataArea}
        adapterPeta={AreaPeta}
        adapterUrl={buatAdapterUrl().adapter}
        adapterViewport={buatAdapterViewport(true).adapter}
      />,
    )

    const areaPeta = screen.getByRole('region', { name: 'Area Peta' })
    expect(areaPeta).toHaveAttribute('data-panel-info-terbuka', 'false')
    expect(areaPeta.querySelector('[data-slot="atribusi-footer"]')).toBeNull()

    await user.click(toggleInfo())
    expect(dialogInfo()).toBeInTheDocument()
    // Bottom sheet tidak menggeser atribusi Leaflet ke luar layar.
    expect(areaPeta).toHaveAttribute('data-panel-info-terbuka', 'false')
  })
})
