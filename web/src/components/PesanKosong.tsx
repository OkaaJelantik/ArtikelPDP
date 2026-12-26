import { SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'

export interface PesanKosongProps {
  kategori: readonly string[]
  q: string
  /** Nama Area aktif; null bila tidak ada Area yang menyaring. */
  namaArea?: string | null
  onReset: () => void
  /** Aksi "Hapus Area & Lihat Semua": menghapus Area dan mereset filter. */
  onHapusAreaLihatSemua?: () => void
}

function gabungPenyebab(penyebab: readonly string[]): string {
  if (penyebab.length <= 1) return penyebab.join('')
  if (penyebab.length === 2) return `${penyebab[0]} dan ${penyebab[1]}`
  return `${penyebab.slice(0, -1).join(', ')}, dan ${penyebab.at(-1)}`
}

/** Empty state Katalog: menjelaskan penyebab hasil kosong dan menawarkan aksi pemulihan. */
export function PesanKosong({
  kategori,
  q,
  namaArea = null,
  onReset,
  onHapusAreaLihatSemua,
}: PesanKosongProps) {
  const kataKunci = q.trim()
  const adaFilter = kategori.length > 0 || kataKunci.length > 0
  const adaArea = Boolean(namaArea)
  const penyebab: string[] = []
  if (adaArea) penyebab.push(`Area ${namaArea}`)
  if (kategori.length > 0) penyebab.push(`kategori ${kategori.join(', ')}`)
  if (kataKunci.length > 0) penyebab.push(`pencarian “${kataKunci}”`)
  const adaPenyebab = penyebab.length > 0
  const tampilkanReset = adaFilter || adaArea
  const tampilkanHapusArea = adaArea && onHapusAreaLihatSemua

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
        {adaPenyebab ? 'Tidak ada Artikel yang cocok' : 'Belum ada Artikel'}
      </h2>
      <p className="text-sm leading-relaxed text-ink-secondary">
        {adaPenyebab
          ? `Tidak ada Artikel untuk ${gabungPenyebab(penyebab)}.${
              adaFilter ? ' Coba ubah atau atur ulang filter.' : ' Coba pilih Region lain di peta.'
            }`
          : 'Belum ada Artikel untuk ditampilkan.'}
      </p>
      {tampilkanReset || tampilkanHapusArea ? (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          {tampilkanReset ? (
            <Button variant="outline" size="sm" onClick={onReset} className="bg-white">
              Atur Ulang Filter
            </Button>
          ) : null}
          {tampilkanHapusArea ? (
            <Button variant="outline" size="sm" onClick={onHapusAreaLihatSemua} className="bg-white">
              Hapus Area &amp; Lihat Semua
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
