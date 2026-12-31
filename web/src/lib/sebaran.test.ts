import { describe, expect, it } from 'vitest'
import {
  WARNA_SEBARAN_GELAP,
  WARNA_SEBARAN_NETRAL,
  WARNA_SEBARAN_TERANG,
  agregasiSebaran,
  jumlahWilayahSebaran,
  warnaSebaran,
} from '@/lib/sebaran'
import { GAYA_REGION_NORMAL } from '@/lib/gaya-region'

const jumlahPerRegion = {
  '51.04.02.2007': 5,
  '51.04.02.2008': 1,
  '51.04.05.2002': 4,
  '51.03.01.2001': 2,
}

describe('agregasi sebaran per Level Area', () => {
  it('level desa memakai jumlah per Region apa adanya dan menghitung maksimum', () => {
    const sebaran = agregasiSebaran(jumlahPerRegion, 'desa')
    expect(sebaran.jumlahPerWilayah).toEqual(jumlahPerRegion)
    expect(sebaran.maksimum).toBe(5)
  })

  it('level kecamatan menjumlahkan Region desa di bawah kecamatan yang sama', () => {
    const sebaran = agregasiSebaran(jumlahPerRegion, 'kecamatan')
    expect(sebaran.jumlahPerWilayah).toEqual({
      '51.04.02': 6,
      '51.04.05': 4,
      '51.03.01': 2,
    })
    expect(sebaran.maksimum).toBe(6)
  })

  it('level kabupaten menjumlahkan semua kecamatan di bawah kabupaten yang sama', () => {
    const sebaran = agregasiSebaran(jumlahPerRegion, 'kabupaten')
    expect(sebaran.jumlahPerWilayah).toEqual({
      '51.04': 10,
      '51.03': 2,
    })
    expect(sebaran.maksimum).toBe(10)
  })

  it('mengabaikan kode tidak sah dan menghasilkan maksimum 0 saat kosong', () => {
    const sebaran = agregasiSebaran(
      { 'bukan-kode': 3, '51.04.02.2007': 0 },
      'kecamatan',
    )
    expect(sebaran.jumlahPerWilayah).toEqual({})
    expect(sebaran.maksimum).toBe(0)
    expect(agregasiSebaran({}, 'desa')).toEqual({ jumlahPerWilayah: {}, maksimum: 0 })
  })
})

describe('jumlah wilayah sebaran untuk polygon Region', () => {
  it('memetakan kode desa ke agregat level aktif', () => {
    const kecamatan = agregasiSebaran(jumlahPerRegion, 'kecamatan').jumlahPerWilayah
    expect(jumlahWilayahSebaran('51.04.02.2007', 'kecamatan', kecamatan)).toBe(6)
    expect(jumlahWilayahSebaran('51.04.02.2008', 'kecamatan', kecamatan)).toBe(6)
    expect(jumlahWilayahSebaran('51.04.05.2002', 'kecamatan', kecamatan)).toBe(4)

    const kabupaten = agregasiSebaran(jumlahPerRegion, 'kabupaten').jumlahPerWilayah
    expect(jumlahWilayahSebaran('51.04.02.2007', 'kabupaten', kabupaten)).toBe(10)
    expect(jumlahWilayahSebaran('51.03.01.2001', 'kabupaten', kabupaten)).toBe(2)
    // Region di luar data dibaca 0; kode tidak sah juga 0.
    expect(jumlahWilayahSebaran('51.04.99.9999', 'desa', jumlahPerRegion)).toBe(0)
    expect(jumlahWilayahSebaran('bukan-kode', 'desa', jumlahPerRegion)).toBe(0)
  })
})

describe('warna gradasi sebaran', () => {
  it('memakai ulang warna fill normal peta untuk netral', () => {
    expect(WARNA_SEBARAN_NETRAL).toBe(GAYA_REGION_NORMAL.fillColor)
  })

  it('memakai warna netral untuk 0 Artikel dan skala 0/0', () => {
    expect(warnaSebaran(0, 5)).toBe(WARNA_SEBARAN_NETRAL)
    expect(warnaSebaran(0, 0)).toBe(WARNA_SEBARAN_NETRAL)
    expect(warnaSebaran(3, 0)).toBe(WARNA_SEBARAN_NETRAL)
    expect(warnaSebaran(-1, 5)).toBe(WARNA_SEBARAN_NETRAL)
  })

  it('bergerak dari coklat terang ke coklat tua seiring jumlah Artikel', () => {
    expect(warnaSebaran(1, 1)).toBe(WARNA_SEBARAN_GELAP)
    // Nilai minimum positif dengan skala besar mendekati ujung terang.
    expect(warnaSebaran(0.0001, 1000)).not.toBe(WARNA_SEBARAN_NETRAL)
    expect(warnaSebaran(0.0001, 1000)).not.toBe(WARNA_SEBARAN_GELAP)
    expect(warnaSebaran(1, 4)).not.toBe(warnaSebaran(3, 4))
    expect(warnaSebaran(2, 4)).not.toBe(WARNA_SEBARAN_TERANG)
  })

  it('meng-clamp nilai di atas maksimum ke ujung gelap', () => {
    expect(warnaSebaran(10, 4)).toBe(WARNA_SEBARAN_GELAP)
  })
})
