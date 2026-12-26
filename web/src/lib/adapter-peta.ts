import type { ComponentType } from 'react'

/** Region yang dipilih pengguna di peta; `nama` berasal dari fitur batas wilayah. */
export interface RegionDipilih {
  kode: string
  nama: string
}

/**
 * Kontrak adapter peta Katalog. Produksi memakai `AreaPeta` (Leaflet); test
 * menginjeksi adapter palsu untuk mensimulasikan klik Region tanpa Leaflet.
 */
export interface PropsPetaAdapter {
  /** Kode Region yang aktif sebagai Area, atau null. */
  area: string | null
  /** Nama Region aktif untuk tampilan (dari data batas), atau null bila belum diketahui. */
  namaArea: string | null
  onPilihRegion: (region: RegionDipilih) => void
  onHapusArea: () => void
}

export type AdapterPeta = ComponentType<PropsPetaAdapter>
