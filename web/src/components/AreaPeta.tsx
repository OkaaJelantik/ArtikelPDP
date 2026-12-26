import { useEffect, useState } from 'react'
import { PanelLeftOpen, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PetaBali } from '@/components/peta/PetaBali'
import type { PropsPetaAdapter } from '@/lib/adapter-peta'
import { ambilIndexBatas, type IndexBatas } from '@/lib/batas-wilayah'

/**
 * Area peta Katalog: Leaflet + tile OpenStreetMap, batas desa/kelurahan Bali
 * (HDX COD-AB Admin 4) yang dimuat per kabupaten, tanpa pin/marker Artikel.
 * Saat ada Area aktif, tampilkan label Area (dari data batas) + tombol hapus;
 * saat Panel Daftar tertutup, peta menampilkan Badge Area di centroid Region
 * dan bilah "Buka Panel Daftar".
 */
export function AreaPeta({
  area,
  namaArea,
  tampilan = 'lebar',
  panelTerbuka,
  jumlahArtikelArea,
  onPilihRegion,
  onHapusArea,
  onBukaPanel,
}: PropsPetaAdapter) {
  const [index, setIndex] = useState<IndexBatas | null>(null)
  const sempit = tampilan === 'sempit'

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
        sempit={sempit}
        panelTerbuka={panelTerbuka}
        jumlahArtikelArea={jumlahArtikelArea}
        onBukaPanel={onBukaPanel}
        onPilihRegion={onPilihRegion}
      />

      <div
        className={
          sempit
            ? 'pointer-events-none absolute top-3 left-3 z-[500] flex flex-col items-start gap-1.5'
            : 'pointer-events-none absolute top-3 left-14 z-[500] flex flex-col items-start gap-1.5'
        }
      >
        {area || !panelTerbuka ? (
          <div className="pointer-events-auto flex items-center gap-1.5">
            {panelTerbuka ? (
              <div className="flex items-center gap-1.5 rounded-md bg-white/90 p-1 pl-2 shadow-sm ring-1 ring-basalt/10 backdrop-blur-sm">
                <Badge className="h-auto rounded-md bg-terra px-2 py-1 text-[11px] font-semibold text-primary-foreground">
                  Area aktif · {namaArea ?? area}
                </Badge>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  title="Hapus Area"
                  onClick={onHapusArea}
                  className="h-7 gap-1 px-2 text-xs"
                >
                  <X aria-hidden="true" className="size-3.5" />
                  Hapus Area
                </Button>
              </div>
            ) : (
              <>
                {sempit ? null : (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    title="Buka Panel Daftar"
                    onClick={onBukaPanel}
                    className="shadow-md"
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
                    className="h-8 gap-1 px-2.5 text-xs shadow-md"
                  >
                    <X aria-hidden="true" className="size-3.5" />
                    Hapus Area
                  </Button>
                ) : null}
              </>
            )}
          </div>
        ) : null}

        {index ? (
          <Badge
            variant="secondary"
            className="h-auto rounded-md bg-white/90 px-2 py-1 text-[11px] font-medium text-ink-secondary shadow-sm ring-1 ring-basalt/10"
          >
            {index.total.toLocaleString('id-ID')} desa/kelurahan
          </Badge>
        ) : null}
      </div>

      {sempit ? null : (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[500] flex p-3">
          <div className="pointer-events-auto max-w-[calc(100%-9rem)] rounded-lg border border-basalt/10 bg-white/90 px-3 py-2 text-[11px] leading-snug text-ink-muted shadow-sm backdrop-blur-sm">
            <p>
              <span className="font-medium text-ink-secondary">Batas wilayah:</span>{' '}
              <a
                href="https://data.humdata.org/dataset/cod-ab-idn"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2"
              >
                OCHA/BPS — HDX COD-AB Indonesia (Admin 4)
              </a>
              ,{' '}
              <a
                href="https://creativecommons.org/licenses/by/3.0/igo/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2"
              >
                CC BY 3.0 IGO
              </a>
            </p>
            <p>
              Peta: ©{' '}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2"
              >
                OpenStreetMap
              </a>{' '}
              contributors
            </p>
          </div>
        </div>
      )}
    </section>
  )
}
