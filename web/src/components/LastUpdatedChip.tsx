import { cn } from 'cn'
import { pilihWaktuLastUpdated } from '@/lib/last-updated'

type WaktuLastUpdated = NonNullable<ReturnType<typeof pilihWaktuLastUpdated>>

/**
 * Chip tersendiri untuk waktu database Artikel terakhir diperbarui.
 * `ringkas` dipakai di top bar ponsel; versi desktop menumpuk label dan waktu
 * agar tetap muat di panel navigasi selebar 84px.
 */
export function LastUpdatedChip({
  waktu,
  ringkas = false,
  className,
}: {
  waktu: WaktuLastUpdated
  ringkas?: boolean
  className?: string
}) {
  return (
    <div
      data-label="last-updated"
      className={cn(
        'inline-flex rounded-full bg-parchment/80 text-ink-muted ring-1 ring-basalt/10',
        ringkas
          ? 'shrink-0 items-center gap-1.5 px-2 py-0.5'
          : 'max-w-full flex-col items-center gap-0.5 px-2 py-1 text-center',
        className,
      )}
    >
      <span
        className={cn(
          'font-medium tracking-wide uppercase',
          ringkas ? 'text-[9px]' : 'text-[9px] leading-tight',
        )}
      >
        Last Updated
      </span>
      <time
        dateTime={waktu.iso}
        className={cn(
          'tabular-nums text-basalt',
          ringkas ? 'text-[10px] whitespace-nowrap' : 'text-[10px] leading-tight break-words',
        )}
      >
        {waktu.teks}
      </time>
    </div>
  )
}
