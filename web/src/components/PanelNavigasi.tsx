import { BookOpen, Flower2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

/** Panel Navigasi kiri (v1): logo/judul + item "Artikel" aktif. */
export function PanelNavigasi() {
  return (
    <nav
      aria-label="Panel Navigasi"
      className="flex w-[84px] shrink-0 flex-col items-center gap-5 bg-sidebar px-3 py-5 text-sidebar-foreground"
    >
      <a
        href="/"
        aria-label="Beranda ArtikelPDP"
        className="flex flex-col items-center gap-2 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring/60"
      >
        <span
          aria-hidden="true"
          className="flex size-10 items-center justify-center rounded-xl bg-terra text-ivory shadow-sm"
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
          <BookOpen className="size-5 text-terra" strokeWidth={1.8} aria-hidden="true" />
          Artikel
        </a>
      </Button>

      <span className="mt-auto text-[11px] font-medium text-sidebar-foreground/55">v1</span>
    </nav>
  )
}
