import { SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'

export interface PesanKosongProps {
  kategori: readonly string[]
  q: string
  onReset: () => void
}

/** Empty state Katalog: menjelaskan penyebab hasil kosong dan menawarkan reset filter. */
export function PesanKosong({ kategori, q, onReset }: PesanKosongProps) {
  const kataKunci = q.trim()
  const adaFilter = kategori.length > 0 || kataKunci.length > 0
  const penyebab: string[] = []
  if (kategori.length > 0) penyebab.push(`kategori ${kategori.join(', ')}`)
  if (kataKunci.length > 0) penyebab.push(`pencarian “${kataKunci}”`)

  return (
    <div
      role="status"
      className="mx-4 flex flex-col items-center gap-2.5 rounded-xl bg-parchment px-5 py-8 text-center"
    >
      <span
        aria-hidden="true"
        className="flex size-10 items-center justify-center rounded-xl bg-white text-terra-dark ring-1 ring-basalt/10"
      >
        <SearchX className="size-5" strokeWidth={1.7} />
      </span>
      <h2 className="font-serif text-lg leading-snug font-semibold text-basalt">
        {adaFilter ? 'Tidak ada Artikel yang cocok' : 'Belum ada Artikel'}
      </h2>
      <p className="text-sm leading-relaxed text-ink-secondary">
        {adaFilter
          ? `Tidak ada Artikel untuk ${penyebab.join(' dan ')}. Coba ubah atau atur ulang filter.`
          : 'Belum ada Artikel untuk ditampilkan.'}
      </p>
      {adaFilter ? (
        <Button variant="outline" size="sm" onClick={onReset} className="mt-1 bg-white">
          Atur Ulang Filter
        </Button>
      ) : null}
    </div>
  )
}
