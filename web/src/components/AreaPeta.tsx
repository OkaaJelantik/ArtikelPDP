import { useEffect, useState } from 'react'
import { PanelLeftOpen, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PetaBali } from '@/components/peta/PetaBali'
import { AtribusiPeta } from '@/components/AtribusiPeta'
import type { PropsPetaAdapter } from '@/lib/adapter-peta'
import { ambilIndexBatas, type IndexBatas } from '@/lib/batas-wilayah'
import { LABEL_LEVEL_AREA, LEVEL_AREA } from '@/lib/area'
import { pilihWaktuLastUpdated } from '@/lib/last-updated'
import { LastUpdatedChip } from '@/components/LastUpdatedChip'
import { cn } from 'cn'

/**
 * Area peta Katalog: Leaflet + tile OpenStreetMap, batas desa/kelurahan Bali
 * (HDX COD-AB Admin 4) yang dimuat per kabupaten, tanpa menggambar Titik Lokasi Artikel.
 * Saat ada Area aktif, tampilkan label Area (dari data batas) + tombol hapus;
 * saat Panel Daftar tertutup, peta menampilkan Badge Area di centroid Region
 * dan bilah "Buka Panel Daftar".
 */
export function AreaPeta({
  area,
  namaArea,
  tampilan = 'lebar',
  panelTerbuka,
  levelArea = 'desa',
  onLevelChange,
  diperbarui,
  dibuat,
  jumlahArtikelArea,
  jumlahArtikelPerRegion,
  sinyalTampilkanSemuaBali,
  onPilihRegion,
  onHapusArea,
  onBukaPanel,
}: PropsPetaAdapter) {
  const [index, setIndex] = useState<IndexBatas | null>(null)
  const sempit = tampilan === 'sempit'
  const waktu = pilihWaktuLastUpdated({ diperbarui, dibuat })

  useEffect(() => {
    let aktif = true
    ambilIndexBatas()
      .then((hasil) => {
        if (aktif) setIndex(hasil)
      })
      .catch(() => {
        // Peta tetap tampil dengan tile; batas wilayah dimuat bila index tersedia.
      })
    return () => {
      aktif = false
    }
  }, [])

  return (
    <section
      aria-label="Area Peta"
      data-slot="slot-peta"
      className="relative isolate min-h-0 min-w-0 flex-1 overflow-hidden bg-map-sea"
    >
      <PetaBali
        index={index}
        area={area}
        levelArea={levelArea}
        sempit={sempit}
        panelTerbuka={panelTerbuka}
        jumlahArtikelArea={jumlahArtikelArea}
        jumlahArtikelPerRegion={jumlahArtikelPerRegion}
        sinyalTampilkanSemuaBali={sinyalTampilkanSemuaBali}
        onBukaPanel={onBukaPanel}
        onPilihRegion={onPilihRegion}
      />

      <div
        data-slot="baris-chip"
        className="pointer-events-none absolute top-3 right-16 left-3 z-[500] flex flex-wrap items-center gap-1.5"
      >
        <div
          role="group"
          aria-label="Level Area"
          className="pointer-events-auto inline-flex items-center gap-1.5"
        >
          {LEVEL_AREA.map((level) => {
            const aktif = levelArea === level
            return (
              <Button
                key={level}
                type="button"
                size="sm"
                variant="ghost"
                aria-pressed={aktif}
                title={`Pilih Area level ${LABEL_LEVEL_AREA[level]}`}
                onClick={() => onLevelChange?.(level)}
                className={cn(
                  'h-7 rounded-full px-2.5 text-[11px] font-semibold shadow-sm ring-1 backdrop-blur-sm',
                  aktif
                    ? 'bg-terra text-primary-foreground ring-terra hover:bg-terra-dark hover:text-primary-foreground'
                    : 'bg-white/90 text-ink-secondary ring-basalt/10 hover:bg-parchment hover:text-basalt',
                )}
              >
                {LABEL_LEVEL_AREA[level]}
              </Button>
            )
          })}
        </div>

        {area && panelTerbuka ? (
          <>
            <Badge className="pointer-events-auto h-7 shrink-0 rounded-full bg-terra px-2.5 text-[11px] font-semibold whitespace-nowrap text-primary-foreground shadow-sm">
              Area aktif · {namaArea ?? area}
            </Badge>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              title="Hapus Area"
              onClick={onHapusArea}
              className="pointer-events-auto h-7 shrink-0 gap-1 rounded-full bg-white/90 px-2.5 text-[11px] font-semibold text-ink-secondary shadow-sm ring-1 ring-basalt/10 backdrop-blur-sm hover:bg-parchment hover:text-basalt"
            >
              <X aria-hidden="true" className="size-3.5" />
              Hapus Area
            </Button>
          </>
        ) : null}

        {!panelTerbuka ? (
          <>
            {sempit ? null : (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                title="Buka Panel Daftar"
                onClick={onBukaPanel}
                className="pointer-events-auto h-7 shrink-0 gap-1 rounded-full bg-white/90 px-2.5 text-[11px] font-semibold text-ink-secondary shadow-sm ring-1 ring-basalt/10 backdrop-blur-sm hover:bg-parchment hover:text-basalt"
              >
                <PanelLeftOpen aria-hidden="true" />
                Buka Panel Daftar
              </Button>
            )}
            {area ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                title="Hapus Area"
                onClick={onHapusArea}
                className="pointer-events-auto h-7 shrink-0 gap-1 rounded-full bg-white/90 px-2.5 text-[11px] font-semibold text-ink-secondary shadow-sm ring-1 ring-basalt/10 backdrop-blur-sm hover:bg-parchment hover:text-basalt"
              >
                <X aria-hidden="true" className="size-3.5" />
                Hapus Area
              </Button>
            ) : null}
          </>
        ) : null}

        {index ? (
          <Badge
            variant="secondary"
            className="pointer-events-auto h-7 shrink-0 rounded-full bg-white/90 px-2.5 text-[11px] font-medium whitespace-nowrap text-ink-secondary shadow-sm ring-1 ring-basalt/10 backdrop-blur-sm"
          >
            {index.total.toLocaleString('id-ID')} desa/kelurahan
          </Badge>
        ) : null}

        {waktu ? <LastUpdatedChip waktu={waktu} className="pointer-events-auto" /> : null}
      </div>

      {sempit ? null : (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[500] flex p-3">
          <AtribusiPeta />
        </div>
      )}
    </section>
  )
}
