import { useEffect, useMemo, useState } from 'react'
import { ChartColumn, PanelLeftOpen, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PetaBali } from '@/components/peta/PetaBali'
import { AtribusiPeta } from '@/components/AtribusiPeta'
import type { PropsPetaAdapter } from '@/lib/adapter-peta'
import { ambilIndexBatas, type IndexBatas } from '@/lib/batas-wilayah'
import { LABEL_LEVEL_AREA, LEVEL_AREA } from '@/lib/area'
import {
  WARNA_SEBARAN_GELAP,
  WARNA_SEBARAN_NETRAL,
  WARNA_SEBARAN_TERANG,
  agregasiSebaran,
} from '@/lib/sebaran'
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
  modeSebaran = false,
  onModeSebaranChange,
  panelInfoTerbuka = false,
  onPanelInfoToggle,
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
  const sebaran = useMemo(
    () => agregasiSebaran(jumlahArtikelPerRegion, levelArea),
    [jumlahArtikelPerRegion, levelArea],
  )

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
      // Reservasi atribusi kanan hanya berlaku saat Panel Info mengambang di desktop;
      // di ponsel Panel Info adalah bottom sheet sehingga atribusi tidak perlu digeser.
      data-panel-info-terbuka={panelInfoTerbuka && !sempit ? 'true' : 'false'}
      className="relative isolate min-h-0 min-w-0 flex-1 overflow-hidden bg-map-sea"
    >
      <PetaBali
        index={index}
        area={area}
        levelArea={levelArea}
        modeSebaran={modeSebaran}
        sebaran={sebaran}
        sempit={sempit}
        panelTerbuka={panelTerbuka}
        jumlahArtikelArea={jumlahArtikelArea}
        jumlahArtikelPerRegion={jumlahArtikelPerRegion}
        sinyalTampilkanSemuaBali={sinyalTampilkanSemuaBali}
        onBukaPanel={onBukaPanel}
        onPilihRegion={onPilihRegion}
      />

      <Button
        type="button"
        variant="secondary"
        size="icon"
        data-slot="toggle-panel-info"
        aria-label={
          panelInfoTerbuka ? 'Sembunyikan Panel Info' : 'Tampilkan Panel Info'
        }
        aria-pressed={panelInfoTerbuka}
        title={
          panelInfoTerbuka ? 'Sembunyikan Panel Info' : 'Tampilkan Panel Info'
        }
        onClick={() => onPanelInfoToggle?.()}
        className="pointer-events-auto absolute top-3 right-3 z-[600] bg-white shadow-md ring-1 ring-basalt/10 hover:bg-parchment"
      >
        <ChartColumn aria-hidden="true" />
      </Button>

      <div
        data-slot="baris-chip"
        // right-32 (128px) menyisakan ruang untuk toggle Panel Info di right-3
        // (32px + 12px) dan kontrol zoom horizontal di right-14 (lebar 66px,
        // tepi kiri 122px dari kanan) agar baris chip yang membungkus tidak
        // menimpanya, termasuk di desktop sempit dan ponsel.
        className="pointer-events-none absolute top-3 right-32 left-3 z-[500] flex flex-wrap items-center gap-1.5"
      >
        <div
          role="group"
          aria-label="Level Area"
          data-slot="segmented-level"
          className="pointer-events-auto inline-flex items-center gap-0.5 rounded-lg bg-white p-0.5 shadow-md ring-1 ring-basalt/20 backdrop-blur-sm"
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
                  'h-6 rounded-md px-2 text-[11px] font-semibold shadow-none transition-colors',
                  aktif
                    ? 'bg-terra text-primary-foreground shadow-sm hover:bg-terra-dark hover:text-primary-foreground'
                    : 'bg-transparent text-ink-secondary hover:bg-parchment hover:text-basalt',
                )}
              >
                {LABEL_LEVEL_AREA[level]}
              </Button>
            )
          })}
        </div>

        <Button
          type="button"
          size="sm"
          variant="ghost"
          data-slot="toggle-sebaran"
          aria-pressed={modeSebaran}
          title="Tampilkan sebaran Artikel per wilayah"
          onClick={() => onModeSebaranChange?.(!modeSebaran)}
          className={cn(
            'pointer-events-auto h-7 rounded-full px-2.5 text-[11px] font-semibold shadow-sm ring-1 backdrop-blur-sm',
            modeSebaran
              ? 'bg-terra text-primary-foreground ring-terra hover:bg-terra-dark hover:text-primary-foreground'
              : 'bg-white/90 text-ink-secondary ring-basalt/10 hover:bg-parchment hover:text-basalt',
          )}
        >
          Mode Sebaran
        </Button>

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

      {modeSebaran ? (
        <div
          data-slot="legenda-sebaran"
          aria-label="Legenda Mode Sebaran"
          className={cn(
            'pointer-events-none absolute left-3 z-[500] max-w-[calc(100%-6rem)] rounded-lg border border-basalt/10 bg-white/90 px-2.5 py-2 text-[10px] leading-tight text-ink-secondary shadow-sm backdrop-blur-sm',
            // Di ponsel legenda diangkat di atas atribusi kanan bawah Leaflet;
            // di desktop berada di atas catatan atribusi kiri bawah peta.
            sempit ? 'bottom-12' : 'bottom-20',
          )}
        >
          <p className="mb-1 font-semibold text-basalt">
            Sebaran Artikel · {LABEL_LEVEL_AREA[levelArea]}
          </p>
          {sebaran.maksimum > 0 ? (
            <>
              <div aria-hidden="true" className="flex h-2 w-32 overflow-hidden rounded-sm">
                {/* 0 Artikel netral; jumlah > 0 linear terang → gelap sesuai jumlah/maksimum. */}
                <span
                  data-slot="legenda-netral"
                  className="w-4 shrink-0"
                  style={{ background: WARNA_SEBARAN_NETRAL }}
                />
                <span
                  data-slot="legenda-gradasi"
                  className="flex-1"
                  style={{
                    background: `linear-gradient(to right, ${WARNA_SEBARAN_TERANG}, ${WARNA_SEBARAN_GELAP})`,
                  }}
                />
              </div>
              <div className="mt-0.5 flex justify-between gap-3 text-[10px] text-ink-muted">
                <span>0 Artikel</span>
                <span>{sebaran.maksimum} Artikel</span>
              </div>
            </>
          ) : (
            <p className="text-[10px] text-ink-muted">0 Artikel</p>
          )}
        </div>
      ) : null}

      {sempit ? null : (
        <div
          data-slot="atribusi-footer"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[500] flex p-3"
        >
          <AtribusiPeta />
        </div>
      )}
    </section>
  )
}
