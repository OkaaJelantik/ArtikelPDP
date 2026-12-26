import { afterEach, describe, expect, it } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Katalog } from '@/components/Katalog'
import { artikelBaru, artikelLama, artikelTengah, buatDataWeb } from '@/test/fixtures'

const data = buatDataWeb([artikelLama, artikelBaru, artikelTengah])

const daftarArtikel = () => screen.getByRole('list', { name: 'Daftar Artikel' })
const judulKartu = () =>
  within(daftarArtikel())
    .getAllByRole('listitem')
    .map((li) => within(li).getByText(/^Artikel /).textContent)

/** Adapter URL/history palsu: merekam riwayat dan bisa memutar back/forward. */
function buatAdapterUrl(awal = '') {
  let search = awal
  const riwayat = [awal]
  let posisi = 0
  const pendengar = new Set<() => void>()

  return {
    adapter: {
      baca: () => search,
      tulis: (baru: string, opsi?: { replace?: boolean }) => {
        if (opsi?.replace) {
          riwayat[posisi] = baru
        } else {
          riwayat.splice(posisi + 1)
          riwayat.push(baru)
          posisi = riwayat.length - 1
        }
        search = baru
      },
      langgan: (listener: () => void) => {
        pendengar.add(listener)
        return () => {
          pendengar.delete(listener)
        }
      },
    },
    riwayat: () => [...riwayat],
    search: () => search,
    pindahKe: (indeks: number) => {
      posisi = indeks
      search = riwayat[posisi]
      pendengar.forEach((listener) => listener())
    },
  }
}

describe('Katalog', () => {
  it('menampilkan kartu Artikel dengan field lengkap dan urutan tanggal terbaru', () => {
    render(<Katalog data={data} />)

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
    render(<Katalog data={data} />)

    const tautan = within(daftarArtikel()).getByRole('link', { name: /Artikel Baru/ })
    expect(tautan).toHaveAttribute('href', 'https://budayabali.com/id/artikel-baru')
    expect(tautan).toHaveAttribute('target', '_blank')
    expect(tautan).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('menampilkan Panel Navigasi dengan item Artikel aktif', () => {
    render(<Katalog data={data} />)

    const nav = screen.getByRole('navigation', { name: 'Panel Navigasi' })
    expect(within(nav).getByText('Budaya')).toBeVisible()
    const aktif = within(nav).getByRole('link', { name: 'Artikel' })
    expect(aktif).toHaveAttribute('aria-current', 'page')
  })

  it('menggabungkan chip kategori multi-pilih dan menulis kategori terpilih ke URL', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={data} adapterUrl={url.adapter} />)

    const filter = screen.getByRole('toolbar', { name: 'Filter kategori' })
    const chip = within(filter).getAllByRole('button')
    expect(chip.map((tombol) => tombol.textContent)).toEqual(['Pura', 'Seni', 'Tradisi'])

    await user.click(within(filter).getByRole('button', { name: 'Pura' }))
    await user.click(within(filter).getByRole('button', { name: 'Tradisi' }))

    expect(within(filter).getByRole('button', { name: 'Pura' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(filter).getByRole('button', { name: 'Tradisi' })).toHaveAttribute('aria-pressed', 'true')
    expect(judulKartu()).toEqual(['Artikel Baru', 'Artikel Lama'])
    expect(url.search()).toBe('?kategori=Pura,Tradisi')
  })

  it('mencari pada judul dan ringkasan tanpa peka huruf besar-kecil, lalu bisa membersihkan', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={data} adapterUrl={url.adapter} />)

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

  it('hanya menampilkan chip kategori yang ada di data, urut jumlah lalu nama', () => {
    const dataKhusus = buatDataWeb([
      { ...artikelLama, id: 10, kategori: 'Pura' },
      { ...artikelTengah, id: 11, kategori: 'Pura' },
      { ...artikelBaru, id: 12, kategori: 'Tradisi' },
    ])
    const url = buatAdapterUrl()
    render(<Katalog data={dataKhusus} adapterUrl={url.adapter} />)

    const filter = screen.getByRole('toolbar', { name: 'Filter kategori' })
    expect(within(filter).getAllByRole('button').map((tombol) => tombol.textContent)).toEqual([
      'Pura',
      'Tradisi',
    ])
    expect(within(filter).queryByRole('button', { name: 'Seni' })).not.toBeInTheDocument()
  })

  it('mengurutkan terlama dan judul A-Z (id-ID) lalu menulis sort non-default ke URL', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={data} adapterUrl={url.adapter} />)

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

  it('memulihkan kategori, pencarian, dan sort dari URL saat halaman dibuka', () => {
    const url = buatAdapterUrl('?kategori=Tradisi,Pura&q=ringkasan&sort=judul')
    render(<Katalog data={data} adapterUrl={url.adapter} />)

    const filter = screen.getByRole('toolbar', { name: 'Filter kategori' })
    expect(within(filter).getByRole('button', { name: 'Pura' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(filter).getByRole('button', { name: 'Tradisi' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(filter).getByRole('button', { name: 'Seni' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('searchbox', { name: 'Cari Artikel' })).toHaveValue('ringkasan')
    expect(screen.getByRole('combobox', { name: 'Urutkan Artikel' })).toHaveTextContent('Judul A–Z')
    expect(judulKartu()).toEqual(['Artikel Baru', 'Artikel Lama'])

    // state kanonik: kategori terurut A-Z; default tidak ditulis
    expect(url.search()).toBe('?kategori=Pura,Tradisi&q=ringkasan&sort=judul')
    expect(url.riwayat()).toEqual(['?kategori=Pura,Tradisi&q=ringkasan&sort=judul'])
  })

  it('mengabaikan sort tak dikenal, menulis URL kanonik tanpa default, dan mempertahankan parameter lain', () => {
    const url = buatAdapterUrl('?sort=acak&area=51.04.02.2007&q=')
    render(<Katalog data={data} adapterUrl={url.adapter} />)

    expect(judulKartu()).toEqual(['Artikel Baru', 'Artikel Tengah', 'Artikel Lama'])
    expect(screen.getByRole('combobox', { name: 'Urutkan Artikel' })).toHaveTextContent('Terbaru')
    expect(url.search()).toBe('?area=51.04.02.2007')
    expect(url.riwayat()).toHaveLength(1)
  })

  it('menulis state ke riwayat sehingga back/forward memulihkan filter dan sort', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={data} adapterUrl={url.adapter} />)

    await user.click(screen.getByRole('button', { name: 'Pura' }))
    expect(url.search()).toBe('?kategori=Pura')
    await user.click(screen.getByRole('button', { name: 'Tradisi' }))
    expect(url.search()).toBe('?kategori=Pura,Tradisi')
    expect(judulKartu()).toEqual(['Artikel Baru', 'Artikel Lama'])

    const riwayat = url.riwayat()
    expect(riwayat).toEqual(['', '?kategori=Pura', '?kategori=Pura,Tradisi'])

    // back dua langkah → state awal
    url.pindahKe(0)
    expect(await screen.findByRole('button', { name: 'Pura', pressed: false })).toBeVisible()
    expect(judulKartu()).toEqual(['Artikel Baru', 'Artikel Tengah', 'Artikel Lama'])

    // forward satu langkah → satu chip terpilih
    url.pindahKe(1)
    expect(await screen.findByRole('button', { name: 'Pura', pressed: true })).toBeVisible()
    expect(judulKartu()).toEqual(['Artikel Lama'])
  })

  it('menampilkan empty state yang menjelaskan filter/pencarian dan menyediakan reset', async () => {
    const user = userEvent.setup()
    const url = buatAdapterUrl()
    render(<Katalog data={data} adapterUrl={url.adapter} />)

    await user.click(screen.getByRole('button', { name: 'Pura' }))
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
    expect(screen.getByRole('button', { name: 'Pura' })).toHaveAttribute('aria-pressed', 'false')
    expect(url.search()).toBe('')
  })

  it('membaca window.location.search saat tanpa adapter dan bereaksi pada popstate', async () => {
    window.history.replaceState({}, '', '/?kategori=Pura')
    const user = userEvent.setup()
    render(<Katalog data={data} />)

    expect(judulKartu()).toEqual(['Artikel Lama'])

    await user.click(screen.getByRole('button', { name: 'Tradisi' }))
    expect(window.location.search).toBe('?kategori=Pura,Tradisi')

    act(() => {
      window.history.replaceState({}, '', '/?kategori=Seni')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(await screen.findByRole('button', { name: 'Seni', pressed: true })).toBeVisible()
    expect(judulKartu()).toEqual(['Artikel Tengah'])
  })
})

afterEach(() => {
  window.history.replaceState({}, '', '/')
})
