import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'
import type { Artikel } from '@/types'
import { jumlahLokasiUmum, LOKASI_UMUM } from '@/lib/artikel'
import type { KategoriCount, SortArtikel } from '@/lib/katalog'
import { KartuArtikel } from '@/components/KartuArtikel'
import { FilterKatalog } from '@/components/FilterKatalog'
import { PesanKosong } from '@/components/PesanKosong'

export interface PanelDaftarProps {
  artikel: Artikel[]
  totalArtikel?: number
  kategoriTersedia: readonly KategoriCount[]
  kategoriTerpilih: readonly string[]
  onKategoriChange: (kategori: string[]) => void
  q: string
  onQChange: (q: string) => void
  sort: SortArtikel
  onSortChange: (sort: SortArtikel) => void
  onReset: () => void
  /** Aksi "Hapus Area & Lihat Semua" di empty state (Area dihapus, filter direset). */
  onHapusAreaLihatSemua?: () => void
  /** Menutup Panel Daftar; Area tetap tersimpan dan Badge Area tampil di peta. */
  onTutup: () => void
  /** Nama Area aktif untuk tampilan (dari data batas); null bila tidak ada Area. */
  areaNama?: string | null
  /**
   * `samping` = panel kiri desktop; `lembar` = isi bottom sheet ponsel
   * (lebar penuh, tanpa border kanan, dengan gagang seret dekoratif).
   */
  varian?: 'samping' | 'lembar'
}

/** Panel Daftar: judul katalog + daftar kartu Artikel yang bisa digulir. */
export function PanelDaftar({
  artikel,
  totalArtikel = artikel.length,
  kategoriTersedia,
  kategoriTerpilih,
  onKategoriChange,
  q,
  onQChange,
  sort,
  onSortChange,
  onReset,
  onHapusAreaLihatSemua,
  onTutup,
  areaNama = null,
  varian = 'samping',
}: PanelDaftarProps) {
  const jumlahUmum = jumlahLokasiUmum(artikel)
  const dalamLembar = varian === 'lembar'

  return (
    <section
      aria-label="Panel Daftar"
      data-varian={varian}
      className={cn(
        'flex min-h-0 w-full min-w-0 flex-col bg-ivory',
        dalamLembar
          ? 'h-full flex-1 border-0'
          : 'h-full max-w-[520px] shrink-0 border-r border-border md:w-[440px]',
      )}
    >
      {dalamLembar ? (
        <div aria-hidden="true" className="mx-auto mt-2 h-1.5 w-9 shrink-0 rounded-full bg-basalt/15" />
      ) : null}
      <header
        className={cn(
          'flex items-start justify-between gap-2 px-5 pb-4',
          dalamLembar ? 'pt-3' : 'pt-5',
        )}
      >
        <div className="flex min-w-0 flex-col gap-1.5">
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
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Tutup Panel Daftar"
          title="Tutup Panel Daftar"
          onClick={onTutup}
          className="-mt-1 -mr-2 shrink-0 text-ink-muted"
        >
          <X aria-hidden="true" />
        </Button>
      </header>

      <FilterKatalog
        kategoriTersedia={kategoriTersedia}
        kategoriTerpilih={kategoriTerpilih}
        onKategoriChange={onKategoriChange}
        q={q}
        onQChange={onQChange}
        sort={sort}
        onSortChange={onSortChange}
        varian={varian}
      />

      <ScrollArea className="min-h-0 flex-1">
        {artikel.length === 0 ? (
          <PesanKosong
            kategori={kategoriTerpilih}
            q={q}
            area={areaNama}
            onReset={onReset}
            onHapusAreaLihatSemua={onHapusAreaLihatSemua}
          />
        ) : (
          <ul aria-label="Daftar Artikel" className="flex flex-col gap-3 px-4 pb-5">
            {artikel.map((a) => (
              <KartuArtikel key={a.id} artikel={a} />
            ))}
          </ul>
        )}
      </ScrollArea>
    </section>
  )
}
