// Formatter murni untuk label Last Updated (lihat web/README.md).

const FORMAT_WAKTU_ID = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Makassar',
})

function keWaktu(nilai: string | null | undefined): Date | null {
  const bersih = nilai?.trim()
  if (!bersih) return null
  const waktu = new Date(bersih)
  return Number.isNaN(waktu.getTime()) ? null : waktu
}

/** Timestamp ISO → "8 Des 2026, 13.19" (WITA); null bila tidak valid. */
export function formatWaktuLastUpdated(nilai: string | null | undefined): string | null {
  const waktu = keWaktu(nilai)
  return waktu ? FORMAT_WAKTU_ID.format(waktu) : null
}

export interface WaktuLastUpdated {
  /** ISO 8601 UTC untuk atribut `dateTime` elemen `<time>`. */
  iso: string
  /** Teks tampilan id-ID di zona Asia/Makassar. */
  teks: string
}

/**
 * Pilih timestamp terbaru untuk label Last Updated: `diperbarui` lalu fallback
 * ke `dibuat`; null bila keduanya tidak valid (label tidak ditampilkan).
 */
export function pilihWaktuLastUpdated({
  diperbarui,
  dibuat,
}: {
  diperbarui?: string | null
  dibuat?: string | null
}): WaktuLastUpdated | null {
  const waktu = keWaktu(diperbarui) ?? keWaktu(dibuat)
  if (!waktu) return null
  return { iso: waktu.toISOString(), teks: FORMAT_WAKTU_ID.format(waktu) }
}
