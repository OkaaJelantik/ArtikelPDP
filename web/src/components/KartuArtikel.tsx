import { ExternalLink, MapPin } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import type { Artikel } from '@/types'
import { cn } from '@/lib/utils'
import { formatTanggal, LOKASI_UMUM, lokasiTampil, nadaKategori, type NadaKategori } from '@/lib/artikel'

const WARNA_KATEGORI: Record<NadaKategori, string> = {
  terra: 'bg-terra-soft text-terra-dark',
  segara: 'bg-segara-soft text-segara',
  netral: 'bg-parchment text-ink-secondary',
}

/** Satu kartu Artikel; seluruh kartu adalah tautan ke budayabali.com (tab baru). */
export function KartuArtikel({ artikel }: { artikel: Artikel }) {
  const lokasi = lokasiTampil(artikel.lokasi)
  const umum = lokasi === LOKASI_UMUM
  const tanggal = formatTanggal(artikel.tanggal)
  const kategori = artikel.kategori ?? 'Tanpa kategori'

  return (
    <li>
      <a
        href={artikel.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Card className="gap-2.5 rounded-xl bg-white py-3.5 shadow-[0_1px_2px_rgba(28,25,23,0.04),0_4px_12px_rgba(28,25,23,0.04)] ring-1 ring-basalt/10 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-[0_2px_4px_rgba(28,25,23,0.05),0_10px_24px_rgba(28,25,23,0.08)] group-hover:ring-basalt/20">
          <CardHeader className="gap-2 px-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Badge
                  className={cn(
                    'h-auto rounded-md px-2 py-1 text-[11px] font-semibold tracking-wide',
                    WARNA_KATEGORI[nadaKategori(artikel.kategori)],
                  )}
                >
                  {kategori}
                </Badge>
                {tanggal ? (
                  <time dateTime={artikel.tanggal ?? undefined} className="text-xs font-medium text-ink-muted">
                    {tanggal}
                  </time>
                ) : null}
              </div>
              <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-ink-muted">
                <span className="max-sm:hidden">budayabali.com</span>
                <ExternalLink className="size-3.5" strokeWidth={1.6} aria-hidden="true" />
              </span>
            </div>
            <CardTitle
              role="heading"
              aria-level={2}
              className="font-serif text-[17px] leading-snug font-semibold text-basalt"
            >
              {artikel.judul}
            </CardTitle>
          </CardHeader>

          {artikel.ringkasan ? (
            <CardContent className="px-4">
              <p className="line-clamp-3 text-[13px] leading-relaxed text-ink-secondary">{artikel.ringkasan}</p>
            </CardContent>
          ) : null}

          <Separator className="my-0.5 bg-basalt/10" />

          <CardFooter className="justify-between gap-3 border-t-0 bg-transparent px-4 pt-2 pb-3.5">
            <Badge
              className={cn(
                'h-auto max-w-[65%] rounded-md px-2 py-1 text-[11px] font-medium ring-1 ring-basalt/10',
                umum ? 'bg-parchment text-ink-muted' : 'bg-ivory text-basalt',
              )}
            >
              <MapPin
                className={cn('size-3 shrink-0', umum ? 'text-ink-muted' : 'text-terra-dark')}
                strokeWidth={1.7}
                aria-hidden="true"
              />
              <span className="min-w-0 truncate">{lokasi}</span>
            </Badge>
            <span className="min-w-0 truncate text-right text-[11px] text-ink-muted">
              {artikel.penulis ?? 'Tanpa penulis'}
            </span>
          </CardFooter>
        </Card>
      </a>
    </li>
  )
}
