import { pilihWaktuLastUpdated } from '@/lib/last-updated'

/**
 * Chip tersendiri untuk menampilkan "Last Updated" secara terpisah.
 * Menggunakan logika yang sama dengan LabelLastUpdated.
 */
export function LastUpdatedChip({ waktu }: { waktu: NonNullable<ReturnType<typeof pilihWaktuLastUpdated>> }) {
  return (
    <div className="flex items-center gap-2 text-sm font-medium">
      <span>{waktu.teks}</span>
      <time dateTime={waktu.iso} className="text-xs">
        {waktu.iso}
      </time>
    </div>
  )
}
