import { useEffect, useMemo, useState } from 'react'
import { ChevronRight, MapPin } from 'lucide-react'
import type { Artikel } from '@/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatTanggal, lokasiTampil, nadaKategori, type NadaKategori } from '@/lib/artikel'
import { ambilIndexBatas, type IndexBatas } from '@/lib/batas-wilayah'
import {
  LABEL_TANPA_REGION,
  statistikKatalog,
} from '@/lib/statistik'
import { cn } from 'cn'

export interface PanelInfoProps {
  /** Artikel yang sudah tersaring kategori + q + Area aktif. */
  artikel: readonly Artikel[]
  /** Menutup/ciutkan seluruh Panel Info (tombol chevron di kepala kartu Recent). */
  onTutup: () => void
  /**
   * `mengambang` = panel kanan desktop; `lembar` = isi bottom sheet ponsel
   * (lebar penuh, tanpa border, dengan gagang seret dekoratif).
   */
  varian?: 'mengambang' | 'lembar'
}

const WARNA_KATEGORI: Record<NadaKategori, string> = {
  terra: 'bg-terra-soft text-terra-dark',
  segara: 'bg-segara-soft text-segara',
  netral: 'bg-parchment text-ink-secondary',
}

const KELAS_KARTU =
  'shrink-0 overflow-hidden rounded-2xl bg-ivory/95 shadow-[0_8px_24px_rgba(28,25,23,0.16)] ring-1 ring-basalt/10 backdrop-blur-sm'

/** Panel Info mengambang di kanan peta: dua kartu terpisah, Recent dan Statistik. */
export function PanelInfo({
  artikel,
  onTutup,
  varian = 'mengambang',
}: PanelInfoProps) {
  const dalamLembar = varian === 'lembar'
  // Nama kabupaten di-resolve dari index batas wilayah saat Panel Info dipasang.
  // Bila index gagal dimuat, Statistik memakai fallback "Kabupaten <kode>".
  const [index, setIndex] = useState<IndexBatas | null>(null)

  useEffect(() => {
    let aktif = true
    ambilIndexBatas()
      .then((hasil) => {
        if (aktif) setIndex(hasil)
      })
      .catch(() => {
        // Fallback nama kabupaten tetap dipakai saat index tidak tersedia.
      })
    return () => {
      aktif = false
    }
  }, [])

  const statistik = useMemo(
    () => statistikKatalog(artikel, index),
    [artikel, index],
  )

  const kosong = artikel.length === 0

  return (
    <section
      aria-label="Panel Info"
      data-varian={varian}
      data-slot="panel-info"
      className={cn(
        'flex min-h-0 flex-col text-basalt',
        dalamLembar ? 'h-full w-full' : 'max-h-full w-[var(--lebar-panel-info)]',
      )}
    >
      {dalamLembar ? (
        <div
          aria-hidden="true"
          className="mx-auto mt-2 mb-2 h-1.5 w-9 shrink-0 rounded-full bg-basalt/15"
        />
      ) : null}

      <div
        data-slot="panel-info-kartu"
        className={cn(
          'flex min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain',
          dalamLembar ? 'flex-1 px-3 pb-3' : '',
        )}
      >
        <section aria-label="Recent" data-slot="panel-info-recent" className={KELAS_KARTU}>
          <header className="flex items-center justify-between gap-2 border-b border-basalt/10 px-4 py-3">
            <h2 className="font-serif text-lg leading-tight font-semibold tracking-tight text-basalt">
              Recent
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Tutup Panel Info"
              title="Tutup Panel Info"
              onClick={onTutup}
              className="-mr-1.5 shrink-0 text-ink-muted"
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </header>

          <div className="px-3 pt-3 pb-4">
            {kosong ? (
              <p className="rounded-lg bg-parchment px-3 py-6 text-center text-xs leading-relaxed text-ink-muted">
                Tidak ada Artikel yang cocok dengan filter saat ini.
              </p>
            ) : (
              <ul aria-label="Artikel Recent" className="flex flex-col gap-2">
                {statistik.recent.map((a) => (
                  <li key={a.id}>
                    <a
                      href={a.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group block rounded-xl bg-white px-3 py-2.5 outline-none ring-1 ring-basalt/10 transition-colors hover:bg-parchment focus-visible:ring-2 focus-visible:ring-terra/50"
                    >
                      <span className="block font-serif text-[13px] leading-snug font-semibold text-basalt">
                        {a.judul}
                      </span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge
                          className={cn(
                            'h-auto rounded-md px-1.5 py-0.5 text-[10px] font-semibold',
                            WARNA_KATEGORI[nadaKategori(a.kategori)],
                          )}
                        >
                          {a.kategori?.trim() || 'Tanpa kategori'}
                        </Badge>
                        {formatTanggal(a.tanggal) ? (
                          <time
                            dateTime={a.tanggal ?? undefined}
                            className="text-[11px] text-ink-muted"
                          >
                            {formatTanggal(a.tanggal)}
                          </time>
                        ) : null}
                      </span>
                      <span className="mt-1.5 flex items-center gap-1 text-[11px] text-ink-secondary">
                        <MapPin
                          aria-hidden="true"
                          className="size-3 shrink-0 text-terra-dark"
                          strokeWidth={1.7}
                        />
                        <span className="min-w-0 truncate">{lokasiTampil(a.lokasi)}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section
          aria-label="Statistik"
          data-slot="panel-info-statistik"
          className={KELAS_KARTU}
        >
          <header className="flex items-center justify-between gap-2 border-b border-basalt/10 px-4 py-3">
            <h2 className="font-serif text-lg leading-tight font-semibold tracking-tight text-basalt">
              Statistik
            </h2>
          </header>

          <div className="flex flex-col gap-4 px-4 pt-3 pb-4">
            {kosong ? (
              <p className="rounded-lg bg-parchment px-3 py-6 text-center text-xs leading-relaxed text-ink-muted">
                Tidak ada Artikel yang cocok dengan filter saat ini.
              </p>
            ) : null}

            <div className="rounded-xl bg-white px-3 py-2.5 ring-1 ring-basalt/10">
              <p className="text-[11px] font-medium text-ink-muted">Total Artikel</p>
              <p className="font-serif text-2xl leading-tight font-semibold text-basalt">
                {statistik.total.toLocaleString('id-ID')}
              </p>
            </div>

            <section aria-label="Statistik per kategori" className="flex flex-col gap-2">
              <h3 className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                Per Kategori
              </h3>
              {statistik.perKategori.length === 0 ? (
                <p className="text-xs text-ink-muted">Belum ada kategori.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {statistik.perKategori.map((k) => {
                    const persen = statistik.total > 0 ? (k.jumlah / statistik.total) * 100 : 0
                    return (
                      <li key={k.nama} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="min-w-0 truncate text-ink-secondary">{k.nama}</span>
                          <span className="shrink-0 font-semibold tabular-nums text-basalt">
                            {k.jumlah.toLocaleString('id-ID')}
                          </span>
                        </div>
                        <div
                          aria-hidden="true"
                          className="h-1.5 overflow-hidden rounded-full bg-parchment"
                        >
                          <div
                            className="h-full rounded-full bg-terra"
                            style={{ width: `${persen}%` }}
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>

            <section aria-label="Statistik per kabupaten" className="flex flex-col gap-2">
              <h3 className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                Per Kabupaten/Kota
              </h3>
              <ul className="flex flex-col gap-1.5">
                {statistik.perKabupaten.map((k) => (
                  <li
                    key={k.kode}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs ring-1 ring-basalt/10"
                  >
                    <span className="min-w-0 truncate text-ink-secondary">{k.nama}</span>
                    <span className="shrink-0 font-semibold tabular-nums text-basalt">
                      {k.jumlah.toLocaleString('id-ID')}
                    </span>
                  </li>
                ))}
                {statistik.tanpaRegion > 0 ? (
                  <li
                    data-slot="tanpa-region"
                    className="flex items-center justify-between gap-2 rounded-lg bg-parchment px-2.5 py-1.5 text-xs"
                  >
                    <span className="min-w-0 truncate text-ink-muted">{LABEL_TANPA_REGION}</span>
                    <span className="shrink-0 font-semibold tabular-nums text-ink-secondary">
                      {statistik.tanpaRegion.toLocaleString('id-ID')}
                    </span>
                  </li>
                ) : null}
              </ul>
              {statistik.perKabupaten.length === 0 && statistik.tanpaRegion === 0 ? (
                <p className="text-xs text-ink-muted">Belum ada Artikel.</p>
              ) : null}
            </section>
          </div>
        </section>
      </div>
    </section>
  )
}
