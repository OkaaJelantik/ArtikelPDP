import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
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

const panelDaftar = () => screen.queryByRole('region', { name: 'Panel Daftar' })
const badgeArea = () => screen.queryByRole('button', { name: /^Badge Area: / })
const daftarArtikel = () => screen.getByRole('list', { name: 'Daftar Artikel' })
const judulKartu = () =>
  within(daftarArtikel())
    .getAllByRole('listitem')
    .map((li) => within(li).getByText(/^Artikel /).textContent)

describe('Katalog: tutup Panel Daftar dan Badge Area', () => {
  beforeEach(() => {
    pasangFetchBatas()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('menutup panel menyembunyikan highlight dan menampilkan badge di centroid Region', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    await user.click(screen.getByRole('button', { name: 'Region Bedulu' }))
    expect(panelDaftar()).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByText('Area aktif · Bedulu')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Tutup Panel Daftar' }))

    expect(panelDaftar()).not.toBeInTheDocument()
    expect(screen.queryByText('Area aktif · Bedulu')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    const badge = screen.getByRole('button', { name: 'Badge Area: 2 artikel' })
    expect(badge).toHaveTextContent('2 artikel')
    expect(badge).toHaveAttribute(
      'data-centroid',
      `${REGION_PALSU.bedulu.centroid.lat},${REGION_PALSU.bedulu.centroid.lng}`,
    )
    // Area tetap tersimpan walaupun panel ditutup.
    expect(url.search()).toBe('?area=51.04.02.2007')
  })

  it('mengklik Badge Area membuka kembali panel, highlight kembali, Area tetap di URL', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?area=51.04.02.2007')
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    await user.click(screen.getByRole('button', { name: 'Tutup Panel Daftar' }))
    const badge = screen.getByRole('button', { name: 'Badge Area: 2 artikel' })
    await user.click(badge)

    expect(panelDaftar()).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.queryByText('Area aktif · Bedulu')).toBeVisible()
    expect(badgeArea()).not.toBeInTheDocument()
    expect(url.search()).toBe('?area=51.04.02.2007')
    expect(judulKartu()).toEqual(['Artikel Bedulu Pura', 'Artikel Bedulu Tradisi'])
  })

  it('tombol Buka Panel Daftar membuka panel saat tertutup, juga tanpa Area (tanpa badge)', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    await user.click(screen.getByRole('button', { name: 'Tutup Panel Daftar' }))
    expect(panelDaftar()).not.toBeInTheDocument()
    expect(badgeArea()).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(url.search()).toBe('')

    await user.click(screen.getByRole('button', { name: 'Buka Panel Daftar' }))
    expect(panelDaftar()).toBeInTheDocument()
    expect(badgeArea()).not.toBeInTheDocument()
    expect(url.search()).toBe('')

    // Panel boleh dibuka-tutup lagi kapan saja.
    await user.click(screen.getByRole('button', { name: 'Tutup Panel Daftar' }))
    expect(panelDaftar()).not.toBeInTheDocument()
    expect(badgeArea()).not.toBeInTheDocument()
  })

  it('Badge Area mengikuti filter kategori/pencarian aktif, termasuk 0 artikel', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?area=51.04.02.2007')
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    await user.click(screen.getByRole('button', { name: 'Tutup Panel Daftar' }))
    expect(screen.getByRole('button', { name: 'Badge Area: 2 artikel' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Badge Area: 2 artikel' }))
    await klikKategori(user, 'Pura')
    expect(judulKartu()).toEqual(['Artikel Bedulu Pura'])

    await user.click(screen.getByRole('button', { name: 'Tutup Panel Daftar' }))
    expect(screen.getByRole('button', { name: 'Badge Area: 1 artikel' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Badge Area: 1 artikel' }))
    await user.type(screen.getByRole('searchbox', { name: 'Cari Artikel' }), 'tradisi')
    expect(screen.getByRole('heading', { name: 'Tidak ada Artikel yang cocok' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Tutup Panel Daftar' }))
    const badgeNol = screen.getByRole('button', { name: 'Badge Area: 0 artikel' })
    expect(badgeNol).toHaveTextContent('0 artikel')
    expect(url.search()).toBe('?area=51.04.02.2007&kategori=Pura&q=tradisi')
  })

  it('empty state Area + filter menyediakan reset filter (Area tetap) dan hapus Area & Lihat Semua', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?area=51.04.02.2007&kategori=Pura&q=tradisi&sort=judul')
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    expect(screen.getByRole('heading', { name: 'Tidak ada Artikel yang cocok' })).toBeVisible()
    const pesan = screen.getByRole('status')
    expect(within(pesan).getByRole('button', { name: 'Atur Ulang Filter' })).toBeVisible()
    expect(within(pesan).getByRole('button', { name: 'Hapus Area & Lihat Semua' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Atur Ulang Filter' }))

    // Reset kategori/q/sort, Area tetap.
    expect(url.search()).toBe('?area=51.04.02.2007')
    expect(screen.getByRole('button', { name: 'Filter kategori' })).toHaveTextContent(
      'Semua kategori',
    )
    expect(screen.getByRole('searchbox', { name: 'Cari Artikel' })).toHaveValue('')
    expect(screen.getByRole('combobox', { name: 'Urutkan Artikel' })).toHaveTextContent('Terbaru')
    expect(judulKartu()).toEqual(['Artikel Bedulu Pura', 'Artikel Bedulu Tradisi'])
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    // Buat kosong lagi lalu hapus Area: Area hilang dan filter kembali default.
    await user.type(screen.getByRole('searchbox', { name: 'Cari Artikel' }), 'zzz')
    expect(screen.getByRole('heading', { name: 'Tidak ada Artikel yang cocok' })).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Hapus Area & Lihat Semua' }))

    expect(url.search()).toBe('')
    expect(panelDaftar()).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.getByRole('searchbox', { name: 'Cari Artikel' })).toHaveValue('')
    expect(judulKartu()).toHaveLength(5)
    expect(screen.getByText('Tanpa Area')).toBeVisible()
  })

  it('badge dan Area mengikuti back/forward serta penggantian Region saat panel tertutup', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    await user.click(screen.getByRole('button', { name: 'Region Bedulu' }))
    await klikKategori(user, 'Pura')
    expect(url.search()).toBe('?area=51.04.02.2007&kategori=Pura')

    await user.click(screen.getByRole('button', { name: 'Tutup Panel Daftar' }))
    expect(screen.getByRole('button', { name: 'Badge Area: 1 artikel' })).toBeVisible()

    // Back ke state Area saja: filter kategori hilang, badge ikut berubah.
    url.pindahKe(1)
    expect(
      await screen.findByRole('button', { name: 'Badge Area: 2 artikel' }),
    ).toBeVisible()
    expect(url.search()).toBe('?area=51.04.02.2007')

    // Saat panel tetap tertutup, pilih Region lain untuk mengganti Area.
    await user.click(screen.getByRole('button', { name: 'Region Mas' }))
    const badgeMas = screen.getByRole('button', { name: 'Badge Area: 1 artikel' })
    expect(badgeMas).toBeVisible()
    expect(badgeMas).toHaveAttribute(
      'data-centroid',
      `${REGION_PALSU.mas.centroid.lat},${REGION_PALSU.mas.centroid.lng}`,
    )
    expect(url.search()).toBe('?area=51.04.05.2002')
    expect(panelDaftar()).not.toBeInTheDocument()

    // Back ke tanpa Area: badge hilang, bilah buka panel tetap ada.
    url.pindahKe(0)
    expect(await screen.findByRole('button', { name: 'Buka Panel Daftar' })).toBeVisible()
    expect(badgeArea()).not.toBeInTheDocument()
    expect(url.search()).toBe('')
  })

  it('empty state dengan Area tanpa hasil tetap menyediakan kedua aksi', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?area=51.04.99.9999')
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    expect(screen.getByRole('heading', { name: 'Tidak ada Artikel yang cocok' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Atur Ulang Filter' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Hapus Area & Lihat Semua' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Atur Ulang Filter' }))
    expect(url.search()).toBe('?area=51.04.99.9999')
    expect(screen.getByRole('heading', { name: 'Tidak ada Artikel yang cocok' })).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Hapus Area & Lihat Semua' }))
    expect(url.search()).toBe('')
    expect(judulKartu()).toHaveLength(5)
  })

  it('memuat ulang/refresh dengan URL Area memulihkan Area dengan panel terbuka secara default', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?area=51.04.02.2007&kategori=Pura')
    const tampilan = render(
      <Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />,
    )

    await user.click(screen.getByRole('button', { name: 'Tutup Panel Daftar' }))
    expect(panelDaftar()).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Badge Area: 1 artikel' })).toBeVisible()
    expect(url.search()).toBe('?area=51.04.02.2007&kategori=Pura')

    // Panel tertutup tidak masuk URL; mount ulang (refresh) memakai URL yang sama.
    tampilan.unmount()
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    expect(panelDaftar()).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(judulKartu()).toEqual(['Artikel Bedulu Pura'])
    expect(url.search()).toBe('?area=51.04.02.2007&kategori=Pura')
  })
})
