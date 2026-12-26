import { Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { LABEL_SORT, SORT_ARTIKEL, type KategoriCount, type SortArtikel } from '@/lib/katalog'

export interface FilterKatalogProps {
  kategoriTersedia: readonly KategoriCount[]
  kategoriTerpilih: readonly string[]
  onKategoriChange: (kategori: string[]) => void
  q: string
  onQChange: (q: string) => void
  sort: SortArtikel
  onSortChange: (sort: SortArtikel) => void
}

/** Kontrol filter Katalog: chip kategori multi-pilih (tanpa chip lokasi). */
export function FilterKatalog({
  kategoriTersedia,
  kategoriTerpilih,
  onKategoriChange,
  q,
  onQChange,
  sort,
  onSortChange,
}: FilterKatalogProps) {
  return (
    <div className="flex flex-col gap-3 px-5 pb-4">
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
        <ToggleGroup
          type="multiple"
          aria-label="Filter kategori"
          value={[...kategoriTerpilih]}
          onValueChange={onKategoriChange}
          variant="outline"
          size="sm"
          className="min-w-0 flex-wrap"
        >
          {kategoriTersedia.map((kategori) => (
            <ToggleGroupItem
              key={kategori.nama}
              value={kategori.nama}
              className="rounded-full aria-pressed:border-terra aria-pressed:bg-terra aria-pressed:text-primary-foreground"
            >
              {kategori.nama}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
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
