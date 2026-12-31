import { describe, expect, it } from 'vitest'
import {
  filterArtikel,
  hitungArtikelPerRegion,
  jumlahArtikelDalamCakupan,
} from '@/lib/katalog'
import {
  areaMencakupKode,
  kabupatenUntukArea,
  kodeAreaPadaLevel,
  kodeKabupatenDariArea,
  levelDariKodeArea,
  namaRegionDariKoleksi,
  normalisasiKodeArea,
  pilihWilayahDariProperti,
} from '@/lib/area'
import type { Artikel } from '@/types'
import type { IndexBatas, KoleksiBatas } from '@/lib/batas-wilayah'

const artikel = (
  id: number,
  kodeArea: string | null,
  ubah: Partial<Artikel> = {},
): Artikel => ({
  id,
  kategori: 'Pura',
  judul: `Artikel ${id}`,
  ringkasan: null,
  penulis: null,
  tanggal: null,
  lokasi: null,
  url: `https://budayabali.com/id/${id}`,
  titikLokasi: null,
  region: kodeArea ? { kode: kodeArea, nama: 'Desa' } : null,
  ...ubah,
})

const bedulu = '51.04.02.2007'
const ubud = '51.04.05.2002'

describe('filter Artikel per Area', () => {
  it('hanya meloloskan Artikel yang region-nya sama dengan Area aktif', () => {
    const hasil = filterArtikel(
      [artikel(1, bedulu), artikel(2, ubud), artikel(3, null)],
      { kategori: [], q: '', area: bedulu },
    )
    expect(hasil.map((a) => a.id)).toEqual([1])
  })

  it('Area level kecamatan/kabupaten meloloskan semua Region yang termasuk di dalamnya', () => {
    const daftar = [artikel(1, bedulu), artikel(2, ubud), artikel(3, '51.03.01.2001'), artikel(4, null)]
    // Kecamatan 51.04.02 hanya mencakup Bedulu.
    expect(
      filterArtikel(daftar, { kategori: [], q: '', area: '51.04.02' }).map((a) => a.id),
    ).toEqual([1])
    // Kabupaten 51.04 mencakup Bedulu dan Ubud, tetapi bukan kabupaten lain.
    expect(filterArtikel(daftar, { kategori: [], q: '', area: '51.04' }).map((a) => a.id)).toEqual([
      1, 2,
    ])
  })

  it('Artikel tanpa Region hanya muncul saat tidak ada Area aktif', () => {
    const semua = [artikel(1, bedulu), artikel(2, null)]
    expect(filterArtikel(semua, { kategori: [], q: '', area: null }).map((a) => a.id)).toEqual([
      1, 2,
    ])
    expect(filterArtikel(semua, { kategori: [], q: '' }).map((a) => a.id)).toEqual([1, 2])
  })
})

describe('hitungArtikelPerRegion', () => {
  const daftar = [
    artikel(1, bedulu, { kategori: 'Pura', judul: 'Pura Bedulu' }),
    artikel(2, bedulu, { kategori: 'Tradisi', judul: 'Tradisi Bedulu' }),
    artikel(3, ubud, { kategori: 'Pura', judul: 'Pura Mas' }),
    artikel(4, null, { kategori: 'Pura', judul: 'Pura Umum' }),
  ]

  it('menghitung Artikel per Region sesuai filter kategori dan pencarian tanpa memfilter Area aktif', () => {
    expect(
      hitungArtikelPerRegion(daftar, { kategori: [], q: '', area: bedulu }),
    ).toEqual({ [bedulu]: 2, [ubud]: 1 })
    expect(
      hitungArtikelPerRegion(daftar, { kategori: ['Pura'], q: '', area: bedulu }),
    ).toEqual({ [bedulu]: 1, [ubud]: 1 })
    expect(
      hitungArtikelPerRegion(daftar, { kategori: ['Pura'], q: 'mas', area: null }),
    ).toEqual({ [ubud]: 1 })
  })

  it('melewati Artikel tanpa Region dan tidak memasukkan Region tanpa Artikel yang cocok', () => {
    const hasil = hitungArtikelPerRegion(daftar, { kategori: [], q: '' })
    expect(hasil).not.toHaveProperty('null')
    expect(Object.keys(hasil)).toEqual([bedulu, ubud])
    expect(hitungArtikelPerRegion(daftar, { kategori: [], q: 'tidak-ada' })).toEqual({})
    expect(hitungArtikelPerRegion([], { kategori: [], q: '' })).toEqual({})
  })

  it('menjumlahkan Artikel per Region di bawah cakupan desa/kecamatan/kabupaten', () => {
    const jumlah = { '51.04.02.2007': 2, '51.04.02.2008': 1, '51.04.05.2002': 1 }
    expect(jumlahArtikelDalamCakupan(jumlah, '51.04.02.2007')).toBe(2)
    expect(jumlahArtikelDalamCakupan(jumlah, '51.04.02')).toBe(3)
    expect(jumlahArtikelDalamCakupan(jumlah, '51.04')).toBe(4)
    expect(jumlahArtikelDalamCakupan(jumlah, '51.03')).toBe(0)
    expect(jumlahArtikelDalamCakupan(jumlah, null)).toBe(0)
  })
})

describe('identitas Region', () => {
  it('memvalidasi kode Kemendagri dan mengambil kode kabupaten dari 4 digit awal', () => {
    expect(normalisasiKodeArea(' 51.04.02.2007 ')).toBe('51.04.02.2007')
    expect(normalisasiKodeArea('51.04.02')).toBe('51.04.02')
    expect(normalisasiKodeArea('51.04')).toBe('51.04')
    expect(normalisasiKodeArea('51')).toBeNull()
    expect(normalisasiKodeArea('51.04.02.200')).toBeNull()
    expect(normalisasiKodeArea(null)).toBeNull()
    expect(kodeKabupatenDariArea('51.04.02.2007')).toBe('5104')
    expect(kodeKabupatenDariArea('51.04.02')).toBe('5104')
    expect(kodeKabupatenDariArea('51.04')).toBe('5104')
    const index: IndexBatas = {
      versi: 1,
      sumber: 'uji',
      lisensi: 'uji',
      atribusi: 'uji',
      total: 1,
      kabupaten: [
        {
          kode: '5104',
          nama: 'Kabupaten Gianyar',
          berkas: '5104.geojson',
          jumlah: 1,
          bbox: [115.2, -8.7, 115.4, -8.3],
        },
      ],
    }
    expect(kabupatenUntukArea('51.04.02.2007', index)?.kode).toBe('5104')
  })

  it('mengambil nama Region dari koleksi batas wilayah, bukan dari Artikel', () => {
    const koleksi: KoleksiBatas = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { kode: bedulu, nama: 'Bedulu', kabupaten: 'Kabupaten Gianyar', kecamatan: 'Blahbatuh' },
          geometry: { type: 'Point', coordinates: [0, 0] },
        },
      ],
    }
    expect(namaRegionDariKoleksi(bedulu, koleksi)).toBe('Bedulu')
    expect(namaRegionDariKoleksi('51.04.02', koleksi)).toBe('Blahbatuh')
    expect(namaRegionDariKoleksi('51.04', koleksi)).toBe('Kabupaten Gianyar')
    expect(namaRegionDariKoleksi('51.04.99.9999', koleksi)).toBeNull()
  })

  it('mengenali level Area, memotong kode ke leluhur, dan mencocokkan cakupan', () => {
    expect(levelDariKodeArea(bedulu)).toBe('desa')
    expect(levelDariKodeArea('51.04.02')).toBe('kecamatan')
    expect(levelDariKodeArea('51.04')).toBe('kabupaten')
    expect(levelDariKodeArea('abc')).toBeNull()
    expect(kodeAreaPadaLevel(bedulu, 'kecamatan')).toBe('51.04.02')
    expect(kodeAreaPadaLevel(bedulu, 'kabupaten')).toBe('51.04')
    expect(kodeAreaPadaLevel(bedulu, 'desa')).toBe(bedulu)
    expect(kodeAreaPadaLevel('51.04', 'desa')).toBeNull()
    expect(areaMencakupKode('51.04', bedulu)).toBe(true)
    expect(areaMencakupKode('51.04.02', bedulu)).toBe(true)
    expect(areaMencakupKode('51.04.02', ubud)).toBe(false)
    expect(areaMencakupKode(bedulu, bedulu)).toBe(true)
    expect(areaMencakupKode(null, bedulu)).toBe(false)
  })

  it('memilih wilayah hasil klik polygon sesuai level Area', () => {
    const properti = {
      kode: bedulu,
      nama: 'Bedulu',
      kabupaten: 'Kabupaten Gianyar',
      kecamatan: 'Blahbatuh',
    }
    expect(pilihWilayahDariProperti(properti, 'desa')).toEqual({ kode: bedulu, nama: 'Bedulu' })
    expect(pilihWilayahDariProperti(properti, 'kecamatan')).toEqual({
      kode: '51.04.02',
      nama: 'Blahbatuh',
    })
    expect(pilihWilayahDariProperti(properti, 'kabupaten')).toEqual({
      kode: '51.04',
      nama: 'Kabupaten Gianyar',
    })
  })
})
