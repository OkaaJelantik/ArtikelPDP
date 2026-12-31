import type { TitikLokasi } from '@/types'

export interface TitikPiksel {
  readonly x: number
  readonly y: number
}

export interface UkuranPeta {
  readonly lebar: number
  readonly tinggi: number
}

/** Proyeksi peta pada zoom saat ini (mis. `L.Map#project`/`unproject`). */
export interface ProyeksiPeta {
  project(titik: TitikLokasi): TitikPiksel
  unproject(titik: TitikPiksel): TitikLokasi
}

export interface BatasKotak {
  readonly kiri: number
  readonly kanan: number
  readonly atas: number
  readonly bawah: number
}

/**
 * Titik tengah area peta yang terlihat, dalam koordinat piksel relatif wadah.
 * Bila bagian bawah wadah tertutup overlay (mis. bottom sheet), titik tengah
 * digeser ke tengah bagian yang tersisa. Nilai tertutup dibatasi 0..tinggi.
 */
export function titikPusatTerlihat(
  ukuran: UkuranPeta,
  tinggiTertutupBawah = 0,
): TitikPiksel {
  const tinggiWadah = Math.max(0, ukuran.tinggi)
  const tertutup = Math.min(Math.max(0, tinggiTertutupBawah), tinggiWadah)
  return { x: ukuran.lebar / 2, y: (tinggiWadah - tertutup) / 2 }
}

/**
 * Pusat peta (LatLng) yang membuat centroid Region tampil di tengah area peta
 * yang terlihat tanpa mengubah zoom. Hanya centroid yang menentukan target,
 * sehingga klik di titik mana pun pada Region menghasilkan pusat yang sama.
 */
export function pusatUntukCentroid({
  centroid,
  ukuran,
  proyeksi,
  tinggiTertutupBawah = 0,
}: {
  centroid: TitikLokasi
  ukuran: UkuranPeta
  proyeksi: ProyeksiPeta
  tinggiTertutupBawah?: number
}): TitikLokasi {
  const tengahWadah = { x: ukuran.lebar / 2, y: ukuran.tinggi / 2 }
  const pusatTerlihat = titikPusatTerlihat(ukuran, tinggiTertutupBawah)
  const proyeksiCentroid = proyeksi.project(centroid)
  // Saat pusat peta baru dipasang, titik dengan proyeksi `p` tampil di
  // `tengahWadah + (p - proyeksiPusat)`. Agar centroid jatuh di `pusatTerlihat`,
  // proyeksiPusat = proyeksiCentroid - (pusatTerlihat - tengahWadah).
  const proyeksiPusat = {
    x: proyeksiCentroid.x - (pusatTerlihat.x - tengahWadah.x),
    y: proyeksiCentroid.y - (pusatTerlihat.y - tengahWadah.y),
  }
  return proyeksi.unproject(proyeksiPusat)
}

/**
 * Tinggi bagian bawah wadah peta yang tertutup overlay (mis. bottom sheet
 * ponsel), dihitung dari irisan kotak overlay dengan kotak peta. 0 bila tidak
 * beririsan horizontal atau overlay berada di luar peta.
 */
export function tinggiTertutupBawahPeta(
  batasPeta: BatasKotak,
  batasPenghalang: BatasKotak | null,
): number {
  if (!batasPenghalang) return 0
  const beririsanHorizontal =
    batasPenghalang.kiri < batasPeta.kanan && batasPenghalang.kanan > batasPeta.kiri
  if (!beririsanHorizontal) return 0
  const tinggiPeta = Math.max(0, batasPeta.bawah - batasPeta.atas)
  const atasTumpang = Math.max(batasPeta.atas, batasPenghalang.atas)
  const bawahTumpang = Math.min(batasPeta.bawah, batasPenghalang.bawah)
  return Math.min(Math.max(0, bawahTumpang - atasTumpang), tinggiPeta)
}
