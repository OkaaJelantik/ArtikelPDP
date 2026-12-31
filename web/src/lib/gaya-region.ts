/**
 * Gaya tampilan polygon Region di peta. Nilainya cocok dengan `L.PathOptions`
 * Leaflet, tetapi dipisah dari Leaflet agar logika prioritas gaya bisa diuji
 * sebagai fungsi murni.
 */
export interface GayaRegion {
  readonly color: string
  readonly weight: number
  readonly opacity: number
  readonly fillColor: string
  readonly fillOpacity: number
}

/** Gaya normal: batas tipis peta dengan fill kapur transparan. */
export const GAYA_REGION_NORMAL: GayaRegion = {
  color: '#B7AC99',
  weight: 0.7,
  opacity: 0.95,
  fillColor: '#F4F0E7',
  fillOpacity: 0.35,
}

/** Gaya hover: fill gelap transparan tipis + stroke sedikit lebih tegas, tanpa glow. */
export const GAYA_REGION_HOVER: GayaRegion = {
  color: '#7A6F60',
  weight: 1.4,
  opacity: 1,
  fillColor: '#1C1917',
  fillOpacity: 0.1,
}

/** Gaya Area aktif: polygon utuh fill terakota + stroke. */
export const GAYA_REGION_AKTIF: GayaRegion = {
  color: '#8C361B',
  weight: 2,
  opacity: 1,
  fillColor: '#B44B2A',
  fillOpacity: 0.45,
}

/** Opacity fill Region berartikel pada Mode Sebaran. */
export const GAYA_SEBARAN_FILL_OPACITY = 0.8
/** Opacity fill Region netral (tanpa Artikel) pada Mode Sebaran. */
export const GAYA_SEBARAN_NETRAL_FILL_OPACITY = 0.35

export interface SebaranGayaRegion {
  /** Warna isi poligon hasil gradasi jumlah Artikel wilayah. */
  readonly warna: string
  /** True bila wilayah punya Artikel cocok (fill lebih pekat daripada netral). */
  readonly adaArtikel: boolean
}

export interface MasukanGayaRegion {
  /** Kode Region yang sedang digambar. */
  readonly kode: string | undefined
  /** Kode Region yang sedang di-hover, atau null. */
  readonly kodeHover: string | null | undefined
  /** Kode Region aktif sebagai Area, atau null. */
  readonly area: string | null
  /** Saat Panel Daftar tertutup, highlight Area aktif disembunyikan. */
  readonly panelTerbuka: boolean
  /**
   * Mode Sebaran aktif: fill selalu warna sebaran (netral bila tidak ada
   * Artikel), sedangkan Area aktif dan hover hanya menegaskan stroke.
   * Null/undefined memakai perilaku peta biasa.
   */
  readonly sebaran?: SebaranGayaRegion | null
}

/**
 * Menentukan gaya satu Region dari identitasnya, Region hover, Area aktif, dan
 * status Panel Daftar. Priority: Area aktif (saat panel terbuka) menang atas
 * hover; saat panel tertutup Area aktif kembali normal tetapi hover tetap tampil.
 */
export function gayaRegion({
  kode,
  kodeHover,
  area,
  panelTerbuka,
  sebaran,
}: MasukanGayaRegion): GayaRegion {
  const dalamArea =
    kode &&
    area &&
    panelTerbuka &&
    (kode === area || kode.startsWith(`${area}.`))
  const dalamHover =
    kode && kodeHover && (kode === kodeHover || kode.startsWith(`${kodeHover}.`))

  if (!sebaran) {
    if (dalamArea) return GAYA_REGION_AKTIF
    if (dalamHover) return GAYA_REGION_HOVER
    return GAYA_REGION_NORMAL
  }

  const fillColor = sebaran.warna
  const fillOpacity = sebaran.adaArtikel
    ? GAYA_SEBARAN_FILL_OPACITY
    : GAYA_SEBARAN_NETRAL_FILL_OPACITY
  if (dalamArea) {
    return {
      color: GAYA_REGION_AKTIF.color,
      weight: GAYA_REGION_AKTIF.weight,
      opacity: GAYA_REGION_AKTIF.opacity,
      fillColor,
      fillOpacity,
    }
  }
  if (dalamHover) {
    return {
      color: GAYA_REGION_HOVER.color,
      weight: 1.8,
      opacity: 1,
      fillColor,
      fillOpacity,
    }
  }
  return {
    color: GAYA_REGION_NORMAL.color,
    weight: GAYA_REGION_NORMAL.weight,
    opacity: GAYA_REGION_NORMAL.opacity,
    fillColor,
    fillOpacity,
  }
}
