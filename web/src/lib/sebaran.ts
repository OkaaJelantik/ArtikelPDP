import { kodeAreaPadaLevel, type LevelArea } from '@/lib/area'
import { GAYA_REGION_NORMAL } from '@/lib/gaya-region'

/** Warna netral Region tanpa Artikel pada Mode Sebaran (sama dengan fill normal peta). */
export const WARNA_SEBARAN_NETRAL: string = GAYA_REGION_NORMAL.fillColor
/** Ujung terang gradasi sebaran (coklat muda). */
export const WARNA_SEBARAN_TERANG = '#E2C7A4'
/** Ujung gelap gradasi sebaran (coklat tua). */
export const WARNA_SEBARAN_GELAP = '#7A3F1D'

export interface SebaranWilayah {
  /** Jumlah Artikel per kode wilayah pada level yang diminta (desa/kecamatan/kabupaten). */
  jumlahPerWilayah: Record<string, number>
  /** Nilai maksimum antar wilayah untuk skala warna dan legenda; 0 bila tidak ada Artikel. */
  maksimum: number
}

/** Sebaran kosong dengan skala 0; aman dipakai sebagai nilai awal. */
export const SEBARAN_KOSONG: SebaranWilayah = { jumlahPerWilayah: {}, maksimum: 0 }

/**
 * Agregasi jumlah Artikel per Region (kode desa/kelurahan) ke unit wilayah
 * sesuai Level Area aktif. Kode yang tidak bisa dipetakan ke level tersebut
 * dilewati. Wilayah tanpa Artikel tidak masuk map (dibaca sebagai 0).
 */
export function agregasiSebaran(
  jumlahArtikelPerRegion: Record<string, number>,
  level: LevelArea,
): SebaranWilayah {
  const jumlahPerWilayah: Record<string, number> = {}
  for (const [kode, jumlah] of Object.entries(jumlahArtikelPerRegion)) {
    if (!Number.isFinite(jumlah) || jumlah <= 0) continue
    const kodeWilayah = kodeAreaPadaLevel(kode, level)
    if (!kodeWilayah) continue
    jumlahPerWilayah[kodeWilayah] = (jumlahPerWilayah[kodeWilayah] ?? 0) + jumlah
  }
  let maksimum = 0
  for (const jumlah of Object.values(jumlahPerWilayah)) {
    if (jumlah > maksimum) maksimum = jumlah
  }
  return { jumlahPerWilayah, maksimum }
}

/**
 * Jumlah Artikel wilayah pada Level Area aktif yang mencakup satu kode Region
 * (desa/kelurahan). Dipakai saat mewarnai polygon desa pada peta.
 */
export function jumlahWilayahSebaran(
  kode: string | null | undefined,
  level: LevelArea,
  jumlahPerWilayah: Record<string, number>,
): number {
  const kodeWilayah = kodeAreaPadaLevel(kode, level)
  return kodeWilayah ? (jumlahPerWilayah[kodeWilayah] ?? 0) : 0
}

interface Rgb {
  r: number
  g: number
  b: number
}

function heksKeRgb(heks: string): Rgb {
  const bersih = heks.replace('#', '')
  return {
    r: parseInt(bersih.slice(0, 2), 16),
    g: parseInt(bersih.slice(2, 4), 16),
    b: parseInt(bersih.slice(4, 6), 16),
  }
}

function komponenKeHeks(nilai: number): string {
  return Math.max(0, Math.min(255, Math.round(nilai)))
    .toString(16)
    .padStart(2, '0')
    .toUpperCase()
}

function campurWarna(awal: Rgb, akhir: Rgb, proporsi: number): string {
  const t = Math.max(0, Math.min(1, proporsi))
  return `#${komponenKeHeks(awal.r + (akhir.r - awal.r) * t)}${komponenKeHeks(
    awal.g + (akhir.g - awal.g) * t,
  )}${komponenKeHeks(awal.b + (akhir.b - awal.b) * t)}`
}

const RGB_TERANG = heksKeRgb(WARNA_SEBARAN_TERANG)
const RGB_GELAP = heksKeRgb(WARNA_SEBARAN_GELAP)

/**
 * Warna gradasi coklat terang → coklat tua untuk jumlah Artikel tertentu
 * terhadap nilai maksimum. Region tanpa Artikel (atau skala 0/0) memakai
 * warna netral; nilai di atas maksimum di-clamp ke ujung gelap.
 */
export function warnaSebaran(jumlah: number, maksimum: number): string {
  if (
    !Number.isFinite(jumlah) ||
    !Number.isFinite(maksimum) ||
    jumlah <= 0 ||
    maksimum <= 0
  ) {
    return WARNA_SEBARAN_NETRAL
  }
  return campurWarna(RGB_TERANG, RGB_GELAP, jumlah / maksimum)
}
