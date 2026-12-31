/**
 * Tata letak Panel Info mengambang di kanan peta desktop.
 * Nilai harus sejalan dengan kelas `right-3` / `w-[var(--lebar-panel-info)]`
 * pada panel dan `--lebar-panel-info` di `index.css`.
 */
export const LEBAR_PANEL_INFO = 320
export const JARAK_PANEL_INFO_KE_TEPI = 12
/** Tinggi baris atas satu garis (top-3 + kontrol 32px) + celah 12px. */
export const TOP_MIN_PANEL_INFO = 56
export const CELAH_PANEL_INFO = 12
/** Ruang kanan baris chip (kelas `right-32` = 128px) untuk toggle + zoom. */
export const RESERVASI_KANAN_BARIS_CHIP = 128
/** Ruang kanan yang disisihkan untuk atribusi saat Panel Info terbuka. */
export const RESERVASI_KANAN_PANEL_INFO =
  LEBAR_PANEL_INFO + JARAK_PANEL_INFO_KE_TEPI + 8

/**
 * Top minimum Panel Info (px dari atas wadah peta) agar berada di bawah baris
 * atas peta (chip, kontrol zoom, toggle) yang bisa membungkus.
 */
export function topPanelInfoDesktop(bawahKontrol: number): number {
  const bawah = Number.isFinite(bawahKontrol) ? Math.max(0, bawahKontrol) : 0
  return Math.max(TOP_MIN_PANEL_INFO, Math.ceil(bawah + CELAH_PANEL_INFO))
}
