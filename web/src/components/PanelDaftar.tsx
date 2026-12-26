import { ScrollArea } from '@/components/ui/scroll-area'
import type { Artikel } from '@/types'
import { jumlahLokasiUmum, LOKASI_UMUM } from '@/lib/artikel'
import { KartuArtikel } from '@/components/KartuArtikel'

export interface PanelDaftarProps {
  artikel: Artikel[]
  totalArtikel?: number
}

/** Panel Daftar: judul katalog + daftar kartu Artikel yang bisa digulir. */
export function PanelDaftar({ artikel, totalArtikel = artikel.length }: PanelDaftarProps) {
  const jumlahUmum = jumlahLokasiUmum(artikel)

  return (
    <section
      aria-label="Panel Daftar"
      className="flex h-full w-full max-w-[520px] shrink-0 flex-col border-r border-border bg-ivory md:w-[440px]"
    >
      <header className="flex flex-col gap-1.5 px-5 pt-5 pb-4">
        <h1 className="font-serif text-xl leading-tight font-semibold tracking-tight text-basalt">
          Katalog Artikel
        </h1>
        <p className="text-xs text-ink-muted">
          <span className="font-semibold text-terra-dark">
            {totalArtikel.toLocaleString('id-ID')} Artikel
          </span>{' '}
          budaya Bali
          <span aria-hidden="true"> · </span>
          Termasuk {jumlahUmum.toLocaleString('id-ID')} {LOKASI_UMUM}
        </p>
      </header>

      <ScrollArea className="min-h-0 flex-1">
        <ul aria-label="Daftar Artikel" className="flex flex-col gap-3 px-4 pb-5">
          {artikel.map((a) => (
            <KartuArtikel key={a.id} artikel={a} />
          ))}
        </ul>
      </ScrollArea>
    </section>
  )
}
