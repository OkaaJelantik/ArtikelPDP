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
import { buatPetaPalsu } from '@/test/peta-palsu'
import { pasangFetchBatas } from '@/test/fetch-batas'
import { klikKategori } from '@/test/filter-kategori'

const dataArea = buatDataWeb([
  artikelUmumPura,
  artikelLuarBaliPura,
  artikelBeduluPura,
  artikelBeduluTradisi,
  artikelMasPura,
])

const daftarArtikel = () => screen.getByRole('list', { name: 'Daftar Artikel' })
const judulKartu = () =>
  within(daftarArtikel())
    .getAllByRole('listitem')
    .map((li) => within(li).getByText(/^Artikel /).textContent)

const PetaPalsu = buatPetaPalsu()

describe('Katalog: jumlah Artikel per Region untuk Label Region', () => {
  beforeEach(() => {
    pasangFetchBatas()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  const jumlahRegion = (nama: string) =>
    screen.getByRole('button', { name: `Region ${nama}` }).getAttribute('data-jumlah-artikel')

  it('meneruskan jumlah Artikel per Region sesuai filter kategori/pencarian tanpa terpengaruh Area aktif', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    expect(jumlahRegion('Bedulu')).toBe('2')
    expect(jumlahRegion('Mas')).toBe('1')

    // Area aktif tidak memengaruhi angka preview Region mana pun.
    await user.click(screen.getByRole('button', { name: 'Region Bedulu' }))
    expect(jumlahRegion('Bedulu')).toBe('2')
    expect(jumlahRegion('Mas')).toBe('1')

    // Filter kategori memengaruhi angka; Area tetap diabaikan.
    await klikKategori(user, 'Pura')
    expect(jumlahRegion('Bedulu')).toBe('1')
    expect(jumlahRegion('Mas')).toBe('1')

    // Pencarian ikut memengaruhi; Region tanpa Artikel cocok menjadi 0.
    const cari = screen.getByRole('searchbox', { name: 'Cari Artikel' })
    await user.type(cari, 'tradisi')
    expect(jumlahRegion('Bedulu')).toBe('0')
    expect(jumlahRegion('Mas')).toBe('0')

    // Tanpa filter kategori, pencarian saja menghasilkan hitungan per Region.
    await klikKategori(user, 'Pura')
    expect(jumlahRegion('Bedulu')).toBe('1')
    expect(jumlahRegion('Mas')).toBe('0')
  })
})

describe('Katalog: seleksi Region menjadi Area', () => {
  beforeEach(() => {
    pasangFetchBatas()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('mengklik Region menjadikannya Area: polygon ditandai, daftar terfilter, Area masuk URL', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    await user.click(screen.getByRole('button', { name: 'Region Bedulu' }))

    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Region Mas' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(judulKartu()).toEqual(['Artikel Bedulu Pura', 'Artikel Bedulu Tradisi'])
    expect(url.search()).toBe('?area=51.04.02.2007')
  })

  it('mengklik Region lain menggantikan Area, dan klik Region yang sama menghapus Area', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    await user.click(screen.getByRole('button', { name: 'Region Bedulu' }))
    await user.click(screen.getByRole('button', { name: 'Region Mas' }))
    expect(judulKartu()).toEqual(['Artikel Mas Pura'])
    expect(screen.getByRole('button', { name: 'Region Mas' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(url.search()).toBe('?area=51.04.05.2002')

    await user.click(screen.getByRole('button', { name: 'Region Mas' }))
    expect(url.search()).toBe('')
    expect(screen.getByRole('button', { name: 'Region Mas' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(judulKartu()).toEqual([
      'Artikel Umum Pura',
      'Artikel Mas Pura',
      'Artikel Luar Bali Pura',
      'Artikel Bedulu Pura',
      'Artikel Bedulu Tradisi',
    ])
  })

  it('chip level memperluas Area aktif ke kecamatan/kabupaten dan mempersempit menghapus Area', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    expect(screen.getByRole('group', { name: 'Level Area' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Desa' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: 'Region Bedulu' }))
    expect(screen.getByRole('button', { name: 'Desa' })).toHaveAttribute('aria-pressed', 'true')
    expect(judulKartu()).toEqual(['Artikel Bedulu Pura', 'Artikel Bedulu Tradisi'])

    // Perluas ke kecamatan: kode Area berubah ke leluhur kecamatan, nama ikut data batas.
    await user.click(screen.getByRole('button', { name: 'Kecamatan' }))
    expect(url.search()).toBe('?area=51.04.02')
    expect(screen.getByRole('button', { name: 'Kecamatan' })).toHaveAttribute('aria-pressed', 'true')
    expect(await screen.findByText('Area aktif · Blahbatuh')).toBeVisible()
    expect(judulKartu()).toEqual(['Artikel Bedulu Pura', 'Artikel Bedulu Tradisi'])

    // Perluas ke kabupaten: Artikel dari kecamatan lain di kabupaten yang sama ikut tampil.
    await user.click(screen.getByRole('button', { name: 'Kabupaten' }))
    expect(url.search()).toBe('?area=51.04')
    expect(screen.getByRole('button', { name: 'Kabupaten' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(await screen.findByText('Area aktif · Kabupaten Gianyar')).toBeVisible()
    expect(judulKartu()).toEqual([
      'Artikel Mas Pura',
      'Artikel Bedulu Pura',
      'Artikel Bedulu Tradisi',
    ])

    // Mempersempit dari kabupaten ke kecamatan mengosongkan Area agar dipilih ulang.
    await user.click(screen.getByRole('button', { name: 'Kecamatan' }))
    expect(url.search()).toBe('')
    expect(screen.getByRole('button', { name: 'Kecamatan' })).toHaveAttribute('aria-pressed', 'true')
    expect(judulKartu()).toHaveLength(5)
  })

  it('tombol Hapus Area menghapus Area tanpa mengubah parameter lain', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?area=51.04.02.2007&kategori=Pura&utm=abc')
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    expect(judulKartu()).toEqual(['Artikel Bedulu Pura'])
    await user.click(screen.getByRole('button', { name: 'Hapus Area' }))

    expect(url.search()).toBe('?kategori=Pura&utm=abc')
    expect(judulKartu()).toEqual(['Artikel Umum Pura', 'Artikel Mas Pura', 'Artikel Luar Bali Pura', 'Artikel Bedulu Pura'])
  })

  it('Area aktif tetap menghormati kategori, pencarian, dan sort', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    await user.click(screen.getByRole('button', { name: 'Region Bedulu' }))
    await klikKategori(user, 'Pura')
    expect(judulKartu()).toEqual(['Artikel Bedulu Pura'])
    expect(url.search()).toBe('?area=51.04.02.2007&kategori=Pura')

    await user.type(screen.getByRole('searchbox', { name: 'Cari Artikel' }), 'tradisi')
    expect(screen.queryByRole('list', { name: 'Daftar Artikel' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Tidak ada Artikel yang cocok' })).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent(/Area Bedulu/)
    expect(url.search()).toBe('?area=51.04.02.2007&kategori=Pura&q=tradisi')
    // kontrol Area tetap ada saat hasil kosong
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: 'Atur Ulang Filter' }))
    expect(url.search()).toBe('?area=51.04.02.2007')
    expect(judulKartu()).toEqual(['Artikel Bedulu Pura', 'Artikel Bedulu Tradisi'])

    const urut = screen.getByRole('combobox', { name: 'Urutkan Artikel' })
    await user.click(urut)
    await user.click(screen.getByRole('option', { name: 'Terlama' }))
    expect(judulKartu()).toEqual(['Artikel Bedulu Tradisi', 'Artikel Bedulu Pura'])
    expect(url.search()).toBe('?area=51.04.02.2007&sort=terlama')

    await user.click(screen.getByRole('button', { name: 'Hapus Area' }))
    expect(url.search()).toBe('?sort=terlama')
    await user.click(urut)
    await user.click(screen.getByRole('option', { name: 'Judul A–Z' }))
    expect(judulKartu()).toEqual([
      'Artikel Bedulu Pura',
      'Artikel Bedulu Tradisi',
      'Artikel Luar Bali Pura',
      'Artikel Mas Pura',
      'Artikel Umum Pura',
    ])
  })

  it('Artikel tanpa Region hanya muncul saat tidak ada Area aktif', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    expect(judulKartu()).toContain('Artikel Umum Pura')
    expect(judulKartu()).toContain('Artikel Luar Bali Pura')

    await user.click(screen.getByRole('button', { name: 'Region Bedulu' }))
    expect(judulKartu()).not.toContain('Artikel Umum Pura')
    expect(judulKartu()).not.toContain('Artikel Luar Bali Pura')

    await user.click(screen.getByRole('button', { name: 'Hapus Area' }))
    expect(judulKartu()).toContain('Artikel Umum Pura')
    expect(judulKartu()).toContain('Artikel Luar Bali Pura')
  })

  it('memulihkan Area dari URL tanpa menunggu peta dan menulis bentuk kanonik', () => {
    const url = buatAdapterUrl('?kategori=Tradisi&area=51.04.02.2007&sort=judul')
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    expect(url.search()).toBe('?area=51.04.02.2007&kategori=Tradisi&sort=judul')
    expect(judulKartu()).toEqual(['Artikel Bedulu Tradisi'])
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('menampilkan nama Region dari data batas walau peta belum selesai memuat', async () => {
    const url = buatAdapterUrl('?area=51.04.02.2007')
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    expect(screen.getByText('Area aktif · 51.04.02.2007')).toBeVisible()
    expect(await screen.findByText('Area aktif · Bedulu')).toBeVisible()
  })

  it('mengabaikan kode Area tidak valid dan tidak menulisnya ke URL kanonik', () => {
    const url = buatAdapterUrl('?area=abc&kategori=Pura')
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    expect(url.search()).toBe('?kategori=Pura')
    expect(screen.getByRole('button', { name: 'Region Bedulu' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(judulKartu()).toEqual([
      'Artikel Umum Pura',
      'Artikel Mas Pura',
      'Artikel Luar Bali Pura',
      'Artikel Bedulu Pura',
    ])
  })

  it('back/forward memulihkan Area yang terpasang', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    await user.click(screen.getByRole('button', { name: 'Region Bedulu' }))
    await user.click(screen.getByRole('button', { name: 'Region Mas' }))
    expect(url.riwayat()).toEqual(['', '?area=51.04.02.2007', '?area=51.04.05.2002'])

    url.pindahKe(1)
    expect(await screen.findByRole('button', { name: 'Region Bedulu', pressed: true })).toBeVisible()
    expect(judulKartu()).toEqual(['Artikel Bedulu Pura', 'Artikel Bedulu Tradisi'])

    url.pindahKe(0)
    expect(await screen.findByRole('button', { name: 'Region Bedulu', pressed: false })).toBeVisible()
    expect(judulKartu()).toEqual([
      'Artikel Umum Pura',
      'Artikel Mas Pura',
      'Artikel Luar Bali Pura',
      'Artikel Bedulu Pura',
      'Artikel Bedulu Tradisi',
    ])
  })

  it('kode Area tak dikenal di URL tidak crash: daftar kosong dan Area dapat dihapus', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?area=51.04.99.9999')
    render(<Katalog data={dataArea} adapterPeta={PetaPalsu} adapterUrl={url.adapter} />)

    expect(screen.getByRole('heading', { name: 'Tidak ada Artikel yang cocok' })).toBeVisible()
    expect(screen.queryByRole('list', { name: 'Daftar Artikel' })).not.toBeInTheDocument()
    expect(url.search()).toBe('?area=51.04.99.9999')

    await user.click(screen.getByRole('button', { name: 'Hapus Area' }))
    expect(url.search()).toBe('')
    expect(judulKartu()).toHaveLength(5)
  })
})
