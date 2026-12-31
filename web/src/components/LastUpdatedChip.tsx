import { cn } from 'cn'
import { pilihWaktuLastUpdated } from '@/lib/last-updated'

type WaktuLastUpdated = NonNullable<ReturnType<typeof pilihWaktuLastUpdated>>

/**
 * Chip tersendiri untuk waktu database Artikel terakhir diperbarui.
 * Gaya pill horizontal satu baris agar seragam dengan chip lain di peta.
 */
export function LastUpdatedChip({
  waktu,
  className,
}: {
  waktu: WaktuLastUpdated
  className?: string
}) {
  return (
    <div
      data-label="last-updated"
      className={cn(
        'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-white/90 px-2.5 text-[11px] whitespace-nowrap text-ink-secondary shadow-sm ring-1 ring-basalt/10 backdrop-blur-sm',
        className,
      )}
    >
      <span className="font-medium tracking-wide uppercase">
        Last Updated
      </span>
      <time
        dateTime={waktu.iso}
        className="font-semibold tabular-nums text-basalt"
      >
        {waktu.teks}
      </time>
    </div>
  )
}
