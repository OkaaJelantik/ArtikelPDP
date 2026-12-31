import { BookOpen, Flower2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { pilihWaktuLastUpdated } from '@/lib/last-updated'

export interface PanelNavigasiProps {
  /** true di layar sempit (< breakpoint `lg`): tampil sebagai top bar ringkas. */
  sempit?: boolean
  /** Waktu database Artikel terakhir diperbarui (ISO 8601 UTC), dari DataWeb. */
  diperbarui?: string | null
  /** Waktu ekspor (ISO 8601 UTC); fallback bila `diperbarui` tidak valid. */
  dibuat?: string | null
}

function LabelLastUpdated({
  waktu,
  ringkas,
}: {
  waktu: NonNullable<ReturnType<typeof pilihWaktuLastUpdated>>
  ringkas: boolean
}) {
  return (
    <div
      data-label="last-updated"
      className={
        ringkas
          ? 'flex shrink-0 flex-col items-end leading-tight text-sidebar-muted-foreground'
          : 'flex flex-col items-center gap-0.5 text-sidebar-muted-foreground'
      }
    >
      <span className={ringkas ? 'text-[9px] font-medium' : 'text-[10px] leading-tight font-medium'}>
        Last Updated
      </span>
      <time
        dateTime={waktu.iso}
        className={
          ringkas
            ? 'text-[10px] whitespace-nowrap tabular-nums'
            : 'text-[10px] leading-tight tabular-nums break-words'
        }
      >
        {waktu.teks}
      </time>
    </div>
  )
}

/** Panel Navigasi: panel kiri di desktop, top bar ringkas di layar sempit (v1). */
export function PanelNavigasi({ sempit = false, diperbarui, dibuat }: PanelNavigasiProps) {
  const waktu = pilihWaktuLastUpdated({ diperbarui, dibuat })

  if (sempit) {
    return (
      <nav
        aria-label="Panel Navigasi"
        data-tampilan="sempit"
        className="shrink-0 bg-sidebar text-sidebar-foreground"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="flex h-12 items-center justify-between gap-3 px-4">
          <a
            href="/"
            aria-label="Beranda ArtikelPDP"
            className="flex min-w-0 items-center gap-2 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring"
          >
            <span
              aria-hidden="true"
              className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
            >
              <Flower2 className="size-4" strokeWidth={1.75} />
            </span>
            <span className="truncate font-serif text-sm font-semibold tracking-wide">
              Katalog Budaya Bali
            </span>
          </a>

          {waktu ? <LabelLastUpdated waktu={waktu} ringkas /> : null}

          <Button
            asChild
            variant="ghost"
            aria-current="page"
            className="h-8 shrink-0 gap-1.5 rounded-lg bg-sidebar-accent px-3 text-xs font-semibold text-sidebar-foreground ring-1 ring-sidebar-border hover:bg-sidebar-accent hover:text-sidebar-foreground"
          >
            <a href="/">
              <BookOpen className="size-4 text-sidebar-primary" strokeWidth={1.8} aria-hidden="true" />
              Artikel
            </a>
          </Button>
        </div>
      </nav>
    )
  }

  return (
    <nav
      aria-label="Panel Navigasi"
      data-tampilan="samping"
      className="flex w-[84px] shrink-0 flex-col items-center gap-5 bg-sidebar px-3 py-5 text-sidebar-foreground"
    >
      <a
        href="/"
        aria-label="Beranda ArtikelPDP"
        className="flex flex-col items-center gap-2 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring"
      >
        <span
          aria-hidden="true"
          className="flex size-10 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
        >
          <Flower2 className="size-5" strokeWidth={1.75} />
        </span>
        <span className="font-serif text-[11px] font-semibold tracking-wide">Budaya</span>
      </a>

      <Separator className="w-9 bg-sidebar-border" />

      <Button
        asChild
        variant="ghost"
        aria-current="page"
        className="h-auto w-[60px] flex-col gap-1 rounded-xl bg-sidebar-accent px-2 py-3 text-[11px] font-semibold text-sidebar-foreground ring-1 ring-sidebar-border hover:bg-sidebar-accent hover:text-sidebar-foreground"
      >
        <a href="/">
          <BookOpen className="size-5 text-sidebar-primary" strokeWidth={1.8} aria-hidden="true" />
          Artikel
        </a>
      </Button>

      <div className="mt-auto flex w-full flex-col items-center gap-1.5 text-center text-sidebar-muted-foreground">
        {waktu ? <LabelLastUpdated waktu={waktu} ringkas={false} /> : null}
        <span className="text-[11px] font-medium">v1</span>
      </div>
    </nav>
  )
}
