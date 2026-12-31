export interface PosisiLabelRegion {
  /** Jarak horizontal dari tepi kiri wadah peta, dalam piksel. */
  x: number
  /** Jarak vertikal dari tepi atas wadah peta, dalam piksel. */
  y: number
}

export interface LabelRegionProps {
  nama: string
  /** Jumlah Artikel yang cocok dengan filter aktif (kategori + pencarian, tanpa Area). */
  jumlahArtikel: number
  posisi: PosisiLabelRegion
}

/**
 * Label Region presentasional yang mengikuti kursor di atas peta: nama Region
 * sebagai baris utama, jumlah Artikel yang cocok dengan filter aktif sebagai
 * baris sekunder. Dirender PetaBali sebagai overlay React (bukan tooltip
 * Leaflet) dan tidak menangkap pointer agar hover polygon di bawahnya tetap
 * berjalan.
 */
export function LabelRegion({ nama, jumlahArtikel, posisi }: LabelRegionProps) {
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-[1100] max-w-56 rounded-lg border border-basalt/10 bg-white/95 px-3 py-2 text-left shadow-md backdrop-blur-sm"
      style={{ left: posisi.x, top: posisi.y }}
    >
      <p className="font-serif text-sm leading-tight font-semibold text-basalt">{nama}</p>
      <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">{jumlahArtikel} Artikel</p>
    </div>
  )
}
