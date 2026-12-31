import { describe, expect, it } from 'vitest'
import {
  pusatUntukCentroid,
  tinggiTertutupBawahPeta,
  titikPusatTerlihat,
  type ProyeksiPeta,
} from '@/lib/pusat-peta'

/** Proyeksi linear sederhana untuk test: 1 derajat = 100 piksel, utara ke atas. */
const proyeksiLinear: ProyeksiPeta = {
  project: ({ lat, lng }) => ({ x: lng * 100, y: -lat * 100 }),
  unproject: ({ x, y }) => ({ lat: -y / 100, lng: x / 100 }),
}

describe('titik pusat area peta yang terlihat', () => {
  it('memakai tengah wadah saat tidak ada bagian yang tertutup', () => {
    expect(titikPusatTerlihat({ lebar: 800, tinggi: 600 })).toEqual({ x: 400, y: 300 })
  })

  it('menggeser ke tengah area di atas bottom sheet', () => {
    // Tinggi terlihat 600 - 300 = 300, jadi pusat vertikal ada di 150.
    expect(titikPusatTerlihat({ lebar: 800, tinggi: 600 }, 300)).toEqual({ x: 400, y: 150 })
  })

  it('membatasi nilai tertutup ke rentang 0..tinggi wadah', () => {
    expect(titikPusatTerlihat({ lebar: 800, tinggi: 600 }, -50)).toEqual({ x: 400, y: 300 })
    expect(titikPusatTerlihat({ lebar: 800, tinggi: 600 }, 900)).toEqual({ x: 400, y: 0 })
  })
})

describe('pusat peta untuk memusatkan centroid Region', () => {
  const ukuran = { lebar: 800, tinggi: 600 }
  const centroid = { lat: -8.5, lng: 115 }

  it('tanpa overlay, pusat peta sama dengan centroid Region', () => {
    const pusat = pusatUntukCentroid({
      centroid,
      ukuran,
      proyeksi: proyeksiLinear,
    })
    expect(pusat.lat).toBeCloseTo(centroid.lat, 10)
    expect(pusat.lng).toBeCloseTo(centroid.lng, 10)
  })

  it('dengan bottom sheet terbuka, centroid tampil di tengah area peta di atas sheet', () => {
    const pusat = pusatUntukCentroid({
      centroid,
      ukuran,
      proyeksi: proyeksiLinear,
      tinggiTertutupBawah: 300,
    })
    // Proyeksi centroid: (11500, 850). Tengah wadah (400, 300), pusat terlihat
    // (400, 150), jadi pusat peta harus 150 px di selatan centroid: y = 1000 → lat -10.
    expect(pusat.lng).toBeCloseTo(115, 10)
    expect(pusat.lat).toBeCloseTo(-10, 10)

    // Verifikasi posisi tampil: centroid 150 px di atas tengah wadah = y 150,
    // tepat di tengah area terlihat 0..300.
    const pikselCentroid = proyeksiLinear.project(centroid)
    const pikselPusat = proyeksiLinear.project(pusat)
    const posisiTampilY = ukuran.tinggi / 2 + (pikselCentroid.y - pikselPusat.y)
    expect(posisiTampilY).toBeCloseTo(150, 10)
  })

  it('tidak bergantung pada titik klik: hanya centroid yang menentukan target', () => {
    const pusatPertama = pusatUntukCentroid({
      centroid,
      ukuran,
      proyeksi: proyeksiLinear,
      tinggiTertutupBawah: 200,
    })
    const pusatKedua = pusatUntukCentroid({
      centroid,
      ukuran,
      proyeksi: proyeksiLinear,
      tinggiTertutupBawah: 200,
    })
    expect(pusatKedua).toEqual(pusatPertama)
  })
})

describe('tinggi bagian peta yang tertutup overlay', () => {
  const peta = { kiri: 0, kanan: 800, atas: 48, bawah: 648 }

  it('mengembalikan 0 bila tidak ada overlay', () => {
    expect(tinggiTertutupBawahPeta(peta, null)).toBe(0)
  })

  it('menghitung tinggi sheet yang menutupi bagian bawah peta', () => {
    expect(
      tinggiTertutupBawahPeta(peta, { kiri: 0, kanan: 800, atas: 398, bawah: 848 }),
    ).toBe(250)
  })

  it('mengembalikan 0 bila sheet berada di bawah peta (peta sudah disisihkan)', () => {
    expect(
      tinggiTertutupBawahPeta(peta, { kiri: 0, kanan: 800, atas: 648, bawah: 1000 }),
    ).toBe(0)
  })

  it('mengabaikan overlay yang tidak beririsan horizontal dengan peta', () => {
    expect(
      tinggiTertutupBawahPeta(peta, { kiri: 900, kanan: 1200, atas: 398, bawah: 848 }),
    ).toBe(0)
  })

  it('membatasi tinggi tertutup maksimal setinggi peta', () => {
    expect(
      tinggiTertutupBawahPeta(peta, { kiri: 0, kanan: 800, atas: 0, bawah: 1000 }),
    ).toBe(600)
  })
})
