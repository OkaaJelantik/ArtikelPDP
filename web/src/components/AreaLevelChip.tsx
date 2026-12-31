import { Button } from '@/components/ui/button'
import { cn } from 'cn'

/**
 * Chip untuk memilih level wilayah (desa, kecamatan, kabupaten).
 * Menyediakan opsi untuk mengubah skala area yang ditampilkan.
 */
export function AreaLevelChip({
  level,
  onLevelChange,
  active,
}: {
  level: 'desa' | 'kecamatan' | 'kabupaten'
  onLevelChange: (level: 'desa' | 'kecamatan' | 'kabupaten') => void
  active: 'desa' | 'kecamatan' | 'kabupaten'
}) {
  const label = {
    desa: 'Desa',
    kecamatan: 'Kecamatan',
    kabupaten: 'Kabupaten',
  }[level]

  return (
    <Button
      variant="outline"
      size="sm"
      className={cn(
        'w-20 h-8 rounded-full text-xs font-medium',
        active === level
          ? 'bg-terra text-primary-foreground border-terra'
          : 'bg-white text-ink-secondary border-ink-secondary hover:bg-ink-secondary hover:text-white',
      )}
      onClick={() => onLevelChange(level)}
    >
      {label}
    </Button>
  )
}
