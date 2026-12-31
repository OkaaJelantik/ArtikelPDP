import { ChevronDown, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { LABEL_SORT, SORT_ARTIKEL, type KategoriCount, type SortArtikel } from '@/lib/katalog'
import { cn } from 'cn'

export interface FilterKatalogProps {
  kategoriTersedia: readonly KategoriCount[]
  kategoriTerpilih: readonly string[]
  onKategoriChange: (kategori: string[]) => void
  q: string
  onQChange: (q: string) => void
  sort: SortArtikel
  onSortChange: (sort: SortArtikel) => void
  /** `lembar` = di dalam bottom sheet ponsel: padding dan ukuran disesuaikan. */
  varian?: 'samping' | 'lembar'
}

/** Ringkasan teks kategori terpilih untuk trigger dropdown. */
function labelKategoriTerpilih(kategori: readonly string[]): string {
  if (kategori.length === 0) return 'Semua kategori'
  if (kategori.length === 1) return kategori[0]
  return `${kategori.length} kategori`
}

/** Kontrol filter Katalog: dropdown kategori multi-pilih dengan checkbox. */
export function FilterKatalog({
  kategoriTersedia,
  kategoriTerpilih,
  onKategoriChange,
  q,
  onQChange,
  sort,
  onSortChange,
  varian = 'samping',
}: FilterKatalogProps) {
  const dalamLembar = varian === 'lembar'

  function ubahKategori(nama: string, dicentang: boolean) {
    const terpilih = new Set(kategoriTerpilih)
    if (dicentang) terpilih.add(nama)
    else terpilih.delete(nama)
    onKategoriChange([...terpilih])
  }

  return (
    <div className={cn('flex flex-col gap-3 pb-4', dalamLembar ? 'px-4' : 'px-5')}>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-muted"
          strokeWidth={1.7}
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label="Cari Artikel"
          placeholder="Cari judul atau ringkasan…"
          value={q}
          onChange={(event) => onQChange(event.target.value)}
          className="h-9 rounded-lg bg-white pr-9 pl-8 text-sm"
        />
        {q ? (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Hapus pencarian"
            onClick={() => onQChange('')}
            className="absolute top-1/2 right-1.5 -translate-y-1/2 text-ink-muted hover:text-basalt"
          >
            <X strokeWidth={1.8} aria-hidden="true" />
          </Button>
        ) : null}
      </div>
      <div className="flex items-start justify-between gap-3">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Filter kategori"
              className="min-w-0 flex-1 justify-between gap-1.5 bg-white text-left font-normal"
            >
              <span className="truncate">{labelKategoriTerpilih(kategoriTerpilih)}</span>
              <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="min-w-48">
            {kategoriTersedia.map((kategori) => (
              <DropdownMenuCheckboxItem
                key={kategori.nama}
                checked={kategoriTerpilih.includes(kategori.nama)}
                onCheckedChange={(dicentang) => ubahKategori(kategori.nama, dicentang === true)}
                // Biarkan dropdown tetap terbuka agar beberapa kotak bisa dicentang berurutan.
                onSelect={(event) => event.preventDefault()}
              >
                {kategori.nama}
                <span className="ml-auto text-[11px] text-ink-muted tabular-nums" aria-hidden="true">
                  {kategori.jumlah}
                </span>
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Select value={sort} onValueChange={(nilai) => onSortChange(nilai as SortArtikel)}>
          <SelectTrigger size="sm" aria-label="Urutkan Artikel" className="shrink-0 bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_ARTIKEL.map((nilai) => (
              <SelectItem key={nilai} value={nilai}>
                {LABEL_SORT[nilai]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
