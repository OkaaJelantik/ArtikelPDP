import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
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
}: PanelDaftarProps) {
  const jumlahUmum = jumlahLokasiUmum(artikel)

  return (
    <section
      aria-label="Panel Daftar"
      className="flex h-full w-full max-w-[520px] shrink-0 flex-col border-r border-border bg-ivory md:w-[440px]"
    >
      <header className="flex items-start justify-between gap-2 px-5 pt-5 pb-4">
        <div className="flex flex-col gap-1.5">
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
