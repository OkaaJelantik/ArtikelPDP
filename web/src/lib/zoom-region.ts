/**
 * Batas atas zoom saat Region diklik untuk dipilih menjadi Area, agar peta
 * tidak terlalu dekat dan Region di sekitarnya tetap terlihat.
 */
export const CEILING_ZOOM_KLIK_REGION = 12

/**
 * Target zoom peta saat Region diklik untuk dipilih/diganti menjadi Area:
 * naik maksimal 2 level dari zoom saat ini, dibatasi `ceiling`, dan tidak
 * pernah zoom out (zoom di atas ceiling dikembalikan apa adanya).
 */
export function targetZoomKlikRegion(
  zoomSaatIni: number,
  ceiling: number = CEILING_ZOOM_KLIK_REGION,
): number {
  const naik = Math.min(zoomSaatIni + 2, ceiling)
  return Math.max(zoomSaatIni, naik)
}
