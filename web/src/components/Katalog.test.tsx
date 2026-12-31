import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Katalog, type KatalogProps } from '@/components/Katalog'
import { artikelBaru, artikelLama, artikelTengah, buatDataWeb } from '@/test/fixtures'
import { buatAdapterUrl } from '@/test/adapter-url-palsu'
import { buatPetaPalsu } from '@/test/peta-palsu'
import { pasangFetchBatas } from '@/test/fetch-batas'
import {
  bukaFilterKategori,
  kategoriDicentang,
  klikKategori,
} from '@/test/filter-kategori'

const data = buatDataWeb([artikelLama, artikelBaru, artikelTengah])

const PetaPalsu = buatPetaPalsu()

function renderKatalog(props: Partial<KatalogProps> = {}) {
  return render(<Katalog data={data} adapterPeta={PetaPalsu} {...props} />)
}

const daftarArtikel = () => screen.getByRole('list', { name: 'Daftar Artikel' })
const judulKartu = () =>
  within(daftarArtikel())
    .getAllByRole('listitem')
    .map((li) => within(li).getByText(/^Artikel /).textContent)

describe('Katalog', () => {
  it('menampilkan kartu Artikel dengan field lengkap dan urutan tanggal terbaru', () => {
    renderKatalog()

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
    renderKatalog()

    const tautan = within(daftarArtikel()).getByRole('link', { name: /Artikel Baru/ })
    expect(tautan).toHaveAttribute('href', 'https://budayabali.com/id/artikel-baru')
    expect(tautan).toHaveAttribute('target', '_blank')
    expect(tautan).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('menampilkan Panel Navigasi dengan item Artikel aktif', () => {
    renderKatalog()

    const nav = screen.getByRole('navigation', { name: 'Panel Navigasi' })
    // Panel kiri desktop collapsed: hanya ikon, tanpa label teks yang memakan ruang.
    expect(within(nav).queryByText('Budaya')).not.toBeInTheDocument()
    expect(within(nav).queryByText('Artikel')).not.toBeInTheDocument()
    expect(nav).toHaveClass('w-14')
    const aktif = within(nav).getByRole('link', { name: 'Artikel' })
    expect(aktif).toHaveAttribute('aria-current', 'page')
  })

  it('menggabungkan pilihan kategori lewat dropdown checkbox dan menulisnya ke URL', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    renderKatalog({ adapterUrl: url.adapter })

    const trigger = screen.getByRole('button', { name: 'Filter kategori' })
    expect(trigger).toHaveTextContent('Semua kategori')

    await bukaFilterKategori(user)
    const item = screen.getAllByRole('menuitemcheckbox')
    expect(item.map((el) => el.textContent?.replace(/\d+$/, ''))).toEqual([
      'Pura',
      'Seni',
      'Tradisi',
    ])
    expect(screen.getByRole('menuitemcheckbox', { name: 'Pura' })).toHaveAttribute(
      'aria-checked',
      'false',
    )

    await user.click(screen.getByRole('menuitemcheckbox', { name: 'Pura' }))
    await user.click(screen.getByRole('menuitemcheckbox', { name: 'Tradisi' }))

    expect(screen.getByRole('menuitemcheckbox', { name: 'Pura' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    expect(screen.getByRole('menuitemcheckbox', { name: 'Tradisi' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    expect(trigger).toHaveTextContent('2 kategori')
    expect(judulKartu()).toEqual(['Artikel Baru', 'Artikel Lama'])
    expect(url.search()).toBe('?kategori=Pura,Tradisi')
  })

  it('mencari pada judul dan ringkasan tanpa peka huruf besar-kecil, lalu bisa membersihkan', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    renderKatalog({ adapterUrl: url.adapter })

    const cari = screen.getByRole('searchbox', { name: 'Cari Artikel' })

    await user.type(cari, 'BARU')
    expect(judulKartu()).toEqual(['Artikel Baru'])
    expect(url.search()).toBe('?q=BARU')

    await user.clear(cari)
    await user.type(cari, 'cuplikan')
    expect(judulKartu()).toEqual(['Artikel Baru'])
    expect(url.search()).toBe('?q=cuplikan')

    await user.click(screen.getByRole('button', { name: 'Hapus pencarian' }))
    expect(judulKartu()).toEqual(['Artikel Baru', 'Artikel Tengah', 'Artikel Lama'])
    expect(cari).toHaveValue('')
    expect(url.search()).toBe('')
    // mengetik/menghapus teks tidak menumpuk riwayat; gunakan replaceState
    expect(url.riwayat()).toEqual([''])
  })

  it('hanya menampilkan kategori yang ada di data, urut jumlah lalu nama', async () => {
    const user = userEvent.setup()
    const dataKhusus = buatDataWeb([
      { ...artikelLama, id: 10, kategori: 'Pura' },
      { ...artikelTengah, id: 11, kategori: 'Pura' },
      { ...artikelBaru, id: 12, kategori: 'Tradisi' },
    ])
    const url = buatAdapterUrl()
    renderKatalog({ data: dataKhusus, adapterUrl: url.adapter })

    await bukaFilterKategori(user)
    expect(
      screen.getAllByRole('menuitemcheckbox').map((el) => el.textContent?.replace(/\d+$/, '')),
    ).toEqual(['Pura', 'Tradisi'])
    expect(screen.queryByRole('menuitemcheckbox', { name: 'Seni' })).not.toBeInTheDocument()
  })

  it('mengurutkan terlama dan judul A-Z (id-ID) lalu menulis sort non-default ke URL', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    renderKatalog({ adapterUrl: url.adapter })

    const urut = screen.getByRole('combobox', { name: 'Urutkan Artikel' })
    expect(urut).toHaveTextContent('Terbaru')

    await user.click(urut)
    await user.click(screen.getByRole('option', { name: 'Terlama' }))
    expect(judulKartu()).toEqual(['Artikel Lama', 'Artikel Tengah', 'Artikel Baru'])
    expect(url.search()).toBe('?sort=terlama')

    await user.click(urut)
    await user.click(screen.getByRole('option', { name: 'Judul A–Z' }))
    expect(judulKartu()).toEqual(['Artikel Baru', 'Artikel Lama', 'Artikel Tengah'])
    expect(url.search()).toBe('?sort=judul')

    await user.click(urut)
    await user.click(screen.getByRole('option', { name: 'Terbaru' }))
    expect(judulKartu()).toEqual(['Artikel Baru', 'Artikel Tengah', 'Artikel Lama'])
    expect(url.search()).toBe('')
  })

  it('memulihkan kategori, pencarian, dan sort dari URL saat halaman dibuka', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl('?kategori=Tradisi,Pura&q=ringkasan&sort=judul')
    renderKatalog({ adapterUrl: url.adapter })

    expect(screen.getByRole('button', { name: 'Filter kategori' })).toHaveTextContent('2 kategori')
    expect(await kategoriDicentang(user, 'Pura')).toBe(true)
    expect(await kategoriDicentang(user, 'Tradisi')).toBe(true)
    expect(await kategoriDicentang(user, 'Seni')).toBe(false)
    expect(screen.getByRole('searchbox', { name: 'Cari Artikel' })).toHaveValue('ringkasan')
    expect(screen.getByRole('combobox', { name: 'Urutkan Artikel' })).toHaveTextContent('Judul A–Z')
    expect(judulKartu()).toEqual(['Artikel Baru', 'Artikel Lama'])

    // state kanonik: kategori terurut A-Z; default tidak ditulis
    expect(url.search()).toBe('?kategori=Pura,Tradisi&q=ringkasan&sort=judul')
    expect(url.riwayat()).toEqual(['?kategori=Pura,Tradisi&q=ringkasan&sort=judul'])
  })

  it('mengabaikan sort tak dikenal, menulis URL kanonik tanpa default, dan mempertahankan parameter lain', () => {
    const url = buatAdapterUrl('?sort=acak&utm=abc&q=')
    renderKatalog({ adapterUrl: url.adapter })

    expect(judulKartu()).toEqual(['Artikel Baru', 'Artikel Tengah', 'Artikel Lama'])
    expect(screen.getByRole('combobox', { name: 'Urutkan Artikel' })).toHaveTextContent('Terbaru')
    expect(url.search()).toBe('?utm=abc')
    expect(url.riwayat()).toHaveLength(1)
  })

  it('menulis state ke riwayat sehingga back/forward memulihkan filter dan sort', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    renderKatalog({ adapterUrl: url.adapter })

    await klikKategori(user, 'Pura')
    expect(url.search()).toBe('?kategori=Pura')
    await klikKategori(user, 'Tradisi')
    expect(url.search()).toBe('?kategori=Pura,Tradisi')
    expect(judulKartu()).toEqual(['Artikel Baru', 'Artikel Lama'])

    const riwayat = url.riwayat()
    expect(riwayat).toEqual(['', '?kategori=Pura', '?kategori=Pura,Tradisi'])

    // back dua langkah → state awal
    url.pindahKe(0)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Filter kategori' })).toHaveTextContent(
        'Semua kategori',
      ),
    )
    expect(judulKartu()).toEqual(['Artikel Baru', 'Artikel Tengah', 'Artikel Lama'])

    // forward satu langkah → satu kategori terpilih
    url.pindahKe(1)
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Filter kategori' })).toHaveTextContent('Pura'),
    )
    expect(judulKartu()).toEqual(['Artikel Lama'])
  })

  it('menampilkan empty state yang menjelaskan filter/pencarian dan menyediakan reset', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    renderKatalog({ adapterUrl: url.adapter })

    await klikKategori(user, 'Pura')
    await user.type(screen.getByRole('searchbox', { name: 'Cari Artikel' }), 'zzz')

    expect(screen.queryByRole('list', { name: 'Daftar Artikel' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Tidak ada Artikel yang cocok' })).toBeVisible()
    const pesan = screen.getByRole('status')
    expect(pesan).toHaveTextContent(/Pura/)
    expect(pesan).toHaveTextContent(/zzz/)
    expect(url.search()).toBe('?kategori=Pura&q=zzz')

    await user.click(screen.getByRole('button', { name: 'Atur Ulang Filter' }))
    expect(judulKartu()).toEqual(['Artikel Baru', 'Artikel Tengah', 'Artikel Lama'])
    expect(screen.getByRole('searchbox', { name: 'Cari Artikel' })).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Filter kategori' })).toHaveTextContent(
      'Semua kategori',
    )
    expect(url.search()).toBe('')
  })

  it('header Panel Daftar menghitung Artikel dan Bali (Umum) dari hasil filter yang sedang tampil', async () => {
    const user = userEvent.setup()
    renderKatalog()

    const panel = screen.getByRole('region', { name: 'Panel Daftar' })
    expect(panel).toHaveTextContent('3 Artikel')
    expect(panel).toHaveTextContent('Termasuk 1 Bali (Umum)')

    await klikKategori(user, 'Pura')
    expect(panel).toHaveTextContent('1 Artikel')
    expect(panel).toHaveTextContent('Termasuk 0 Bali (Umum)')
  })

  it('membaca window.location.search saat tanpa adapter dan bereaksi pada popstate', async () => {
    window.history.replaceState({}, '', '/?kategori=Pura')
    const user = userEvent.setup()
    renderKatalog()

    expect(judulKartu()).toEqual(['Artikel Lama'])

    await klikKategori(user, 'Tradisi')
    expect(window.location.search).toBe('?kategori=Pura,Tradisi')

    act(() => {
      window.history.replaceState({}, '', '/?kategori=Seni')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Filter kategori' })).toHaveTextContent('Seni'),
    )
    expect(judulKartu()).toEqual(['Artikel Tengah'])
  })
})

describe('Katalog: label Last Updated di baris chip peta', () => {
  it('mengumpulkan Last Updated bersama chip peta lain dalam satu baris horizontal', () => {
    pasangFetchBatas()
    render(
      <Katalog
        data={{ ...data, diperbarui: '2026-12-08T05:19:58.000Z' }}
        adapterUrl={buatAdapterUrl().adapter}
      />,
    )

    const peta = screen.getByRole('region', { name: 'Area Peta' })
    const chipBar = peta.querySelector('[data-slot="baris-chip"]') as HTMLElement | null
    expect(chipBar).not.toBeNull()
    expect(chipBar).toHaveClass('flex')
    expect(within(chipBar!).getByRole('group', { name: 'Level Area' })).toBeVisible()
    expect(within(chipBar!).getByText('Last Updated')).toBeVisible()
  })

  it('menampilkan Last Updated dari data.diperbarui sebagai <time dateTime> terformat WITA', () => {
    pasangFetchBatas()
    render(
      <Katalog
        data={{ ...data, diperbarui: '2026-12-08T05:19:58.000Z' }}
        adapterUrl={buatAdapterUrl().adapter}
      />,
    )

    const peta = screen.getByRole('region', { name: 'Area Peta' })
    expect(within(peta).getByText('Last Updated')).toBeVisible()
    const waktu = peta.querySelector('time')
    expect(waktu).not.toBeNull()
    expect(waktu).toHaveAttribute('dateTime', '2026-12-08T05:19:58.000Z')
    expect(waktu?.textContent).toBe('8 Des 2026, 13.19')
  })

  it('jatuh ke data.dibuat bila data.diperbarui tidak ada', () => {
    pasangFetchBatas()
    render(<Katalog data={data} adapterUrl={buatAdapterUrl().adapter} />)

    const peta = screen.getByRole('region', { name: 'Area Peta' })
    expect(within(peta).getByText('Last Updated')).toBeVisible()
    const waktu = peta.querySelector('time')
    expect(waktu).toHaveAttribute('dateTime', '2026-12-26T00:00:00.000Z')
    expect(waktu?.textContent).toBe('26 Des 2026, 08.00')
  })

  it('menyembunyikan label bila diperbarui dan dibuat tidak valid', () => {
    pasangFetchBatas()
    render(
      <Katalog
        data={{ ...data, diperbarui: 'bukan-tanggal', dibuat: 'juga-bukan-tanggal' }}
        adapterUrl={buatAdapterUrl().adapter}
      />,
    )

    const peta = screen.getByRole('region', { name: 'Area Peta' })
    expect(within(peta).queryByText('Last Updated')).not.toBeInTheDocument()
    expect(peta.querySelector('time')).toBeNull()
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  window.history.replaceState({}, '', '/')
})
