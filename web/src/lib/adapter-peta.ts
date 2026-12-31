import type { ComponentType } from 'react'
import type { Region } from '@/types'
import type { LevelArea } from '@/lib/area'

/** Region yang dipilih pengguna di peta; alias dari `Region` pada kontrak data web. */
export type RegionDipilih = Region

/**
 * Kontrak adapter peta Katalog. Produksi memakai `AreaPeta` (Leaflet); test
 * menginjeksi adapter palsu untuk mensimulasikan klik Region tanpa Leaflet.
 * Adapter juga menggambar Badge Area di centroid Region (saat panel tertutup)
 * dan bilah "Buka Panel Daftar", lalu memanggil `onBukaPanel` saat diklik.
 */
export interface PropsPetaAdapter {
  /** Kode Region yang aktif sebagai Area, atau null. */
  area: string | null
  /**
   * Tata letak Katalog saat ini: `sempit` = ponsel (peta penuh + bottom sheet),
   * `lebar` = desktop. Adapter boleh menyesuaikan kontrolnya; default `lebar`.
   */
  tampilan?: 'sempit' | 'lebar'
  /** Nama Region aktif untuk tampilan (dari data batas), atau null bila belum diketahui. */
  namaArea: string | null
  /** Apakah Panel Daftar sedang terbuka. Saat false, highlight Area disembunyikan. */
  panelTerbuka: boolean
  /** Level administrasi Area yang dipilih lewat chip level; default `desa`. */
  levelArea?: LevelArea
  /** Mengubah level Area (desa/kecamatan/kabupaten) lewat chip level. */
  onLevelChange?: (level: LevelArea) => void
  /** Apakah Mode Sebaran aktif (choropleth distribusi Artikel per wilayah). */
  modeSebaran?: boolean
  /** Mengubah Mode Sebaran lewat chip "Mode Sebaran". */
  onModeSebaranChange?: (aktif: boolean) => void
  /** Apakah Panel Info sedang terbuka (state lokal Katalog, bukan URL). */
  panelInfoTerbuka?: boolean
  /** Toggle buka/tutup Panel Info lewat ikon di pojok kanan atas peta. */
  onPanelInfoToggle?: () => void
  /** Waktu database Artikel terakhir diperbarui (ISO 8601 UTC), dari DataWeb. */
  diperbarui?: string | null
  /** Waktu ekspor (ISO 8601 UTC); fallback bila `diperbarui` tidak valid. */
  dibuat?: string | null
  /**
   * Jumlah Artikel yang lolos filter aktif di Area (termasuk 0) untuk teks Badge Area.
   * Tanpa Area nilainya 0 dan badge tidak ditampilkan.
   */
  jumlahArtikelArea: number
  /**
   * Jumlah Artikel yang cocok dengan filter kategori + pencarian aktif per
   * `region.kode` (tanpa memfilter Area), untuk Label Region saat hover.
   * Region tanpa Artikel cocok tidak ada di map (dibaca sebagai 0).
   */
  jumlahArtikelPerRegion: Record<string, number>
  /**
   * Sinyal reset tampilan peta: nilainya dinaikkan Katalog setiap kali pengguna
   * menekan Escape agar peta kembali ke tampilan seluruh Bali (`fitBounds` Bali,
   * sama seperti tombol "Semua Bali"). Nilai awal 0 tidak memicu reset.
   */
  sinyalTampilkanSemuaBali: number
  onPilihRegion: (region: RegionDipilih) => void
  onHapusArea: () => void
  /** Dipanggil saat Badge Area atau bilah "Buka Panel Daftar" diklik. */
  onBukaPanel: () => void
}

export type AdapterPeta = ComponentType<PropsPetaAdapter>
