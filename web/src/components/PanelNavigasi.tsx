import { BookOpen, Flower2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

export interface PanelNavigasiProps {
  /** true di layar sempit (< breakpoint `lg`): tampil sebagai top bar ringkas. */
  sempit?: boolean
}

/**
 * Branding non-interaktif memakai token tema `sidebar-brand*`: latar coklat
 * muda dengan ikon coklat tua agar tetap kontras (WCAG AA).
 */
const gayaBrand = 'bg-sidebar-brand text-sidebar-brand-foreground ring-1 ring-sidebar-brand-border'

/**
 * Panel Navigasi: panel kiri di desktop dalam keadaan collapsed tetap (56px,
 * ikon saja, tidak bisa di-extend), top bar ringkas di layar sempit (v1).
 */
export function PanelNavigasi({ sempit = false }: PanelNavigasiProps) {
  if (sempit) {
    return (
      <nav
        aria-label="Panel Navigasi"
        data-tampilan="sempit"
        className="shrink-0 bg-sidebar text-sidebar-foreground"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="flex h-12 items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className={`flex size-7 shrink-0 items-center justify-center rounded-lg shadow-sm ${gayaBrand}`}
            >
              <Flower2 className="size-4" strokeWidth={1.75} />
            </span>
            <span className="truncate font-serif text-sm font-semibold tracking-wide">
              Katalog Budaya Bali
            </span>
          </div>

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
      className="flex w-14 shrink-0 flex-col items-center gap-3 bg-sidebar px-1.5 py-4 text-sidebar-foreground"
    >
      <div
        title="Katalog Budaya Bali"
        className="flex items-center justify-center"
      >
        <span
          aria-hidden="true"
          className={`flex size-9 items-center justify-center rounded-xl shadow-sm ${gayaBrand}`}
        >
          <Flower2 className="size-4.5" strokeWidth={1.75} />
        </span>
      </div>

      <Button
        asChild
        variant="ghost"
        aria-current="page"
        title="Artikel"
        className="size-10 rounded-xl bg-sidebar-accent p-0 text-sidebar-foreground ring-1 ring-sidebar-border hover:bg-sidebar-accent hover:text-sidebar-foreground"
      >
        <a href="/" aria-label="Artikel">
          <BookOpen className="size-5 text-sidebar-primary" strokeWidth={1.8} aria-hidden="true" />
        </a>
      </Button>

    </nav>
  )
}
