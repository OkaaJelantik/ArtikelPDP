import type { AdapterPeta, PropsPetaAdapter, RegionDipilih } from '@/lib/adapter-peta'
import type { TitikLokasi } from '@/types'
import { areaMencakupKode, LABEL_LEVEL_AREA, LEVEL_AREA } from '@/lib/area'

export interface RegionPalsu extends RegionDipilih {
  /**
   * Posisi centroid yang dilaporkan adapter palsu untuk Region ini. Peta asli
   * menghitungnya dari geometri batas; di sini nilainya tetap agar test bisa
   * memastikan Badge Area ditempatkan di centroid yang dilaporkan adapter.
   */
  centroid: TitikLokasi
}

export const REGION_PALSU: { bedulu: RegionPalsu; mas: RegionPalsu } = {
  bedulu: {
    kode: '51.04.02.2007',
    nama: 'Bedulu',
    centroid: { lat: -8.52015, lng: 115.29015 },
  },
  mas: {
    kode: '51.04.05.2002',
    nama: 'Mas',
    centroid: { lat: -8.5001, lng: 115.2601 },
  },
}

/**
 * Adapter peta palsu untuk Seam 2: tombol Region mensimulasikan klik polygon
 * di peta (menandai Region aktif saat Panel Daftar terbuka), tombol "Hapus
 * Area" mensimulasikan clear, Badge Area dilaporkan di centroid Region saat
 * panel tertutup, dan "Buka Panel Daftar" mensimulasikan bilah buka panel.
 */
export function buatPetaPalsu(
  region: readonly RegionPalsu[] = [REGION_PALSU.bedulu, REGION_PALSU.mas],
): AdapterPeta {
  return function PetaPalsu({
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
    jumlahArtikelArea,
    jumlahArtikelPerRegion,
    sinyalTampilkanSemuaBali,
    onPilihRegion,
    onHapusArea,
    onBukaPanel,
  }: PropsPetaAdapter) {
    const areaAktif = region.find((r) => areaMencakupKode(area, r.kode)) ?? null
    const tampilkanHighlight = panelTerbuka && area !== null

    return (
      <section
        aria-label="Peta"
        data-sinyal-tampilkan-semua-bali={sinyalTampilkanSemuaBali}
        data-mode-sebaran={modeSebaran}
      >
        <div role="group" aria-label="Level Area">
          {LEVEL_AREA.map((level) => (
            <button
              key={level}
              type="button"
              aria-pressed={levelArea === level}
              onClick={() => onLevelChange?.(level)}
            >
              {LABEL_LEVEL_AREA[level]}
            </button>
          ))}
        </div>
        <button
          type="button"
          data-slot="toggle-sebaran"
          aria-pressed={modeSebaran}
          onClick={() => onModeSebaranChange?.(!modeSebaran)}
        >
          Mode Sebaran
        </button>
        <button
          type="button"
          data-slot="toggle-panel-info"
          aria-pressed={panelInfoTerbuka}
          aria-label={
            panelInfoTerbuka ? 'Sembunyikan Panel Info' : 'Tampilkan Panel Info'
          }
          onClick={() => onPanelInfoToggle?.()}
        >
          {panelInfoTerbuka ? 'Sembunyikan Panel Info' : 'Tampilkan Panel Info'}
        </button>
        {region.map((r) => (
          <button
            key={r.kode}
            type="button"
            aria-label={`Region ${r.nama}`}
            aria-pressed={tampilkanHighlight && areaMencakupKode(area, r.kode)}
            data-jumlah-artikel={jumlahArtikelPerRegion[r.kode] ?? 0}
            onClick={() => onPilihRegion(r)}
          >
            {r.nama}
          </button>
        ))}
        <p>{tampilkanHighlight ? `Area aktif · ${namaArea ?? area}` : 'Tanpa Area'}</p>
        {panelTerbuka ? null : (
          <>
            {areaAktif ? (
              <button
                type="button"
                aria-label={`Badge Area: ${jumlahArtikelArea} artikel`}
                data-centroid={`${areaAktif.centroid.lat},${areaAktif.centroid.lng}`}
                onClick={onBukaPanel}
              >
                {jumlahArtikelArea} artikel
              </button>
            ) : null}
            {tampilan === 'sempit' ? null : (
              <button type="button" onClick={onBukaPanel}>
                Buka Panel Daftar
              </button>
            )}
          </>
        )}
        <button type="button" onClick={onHapusArea} disabled={!area}>
          Hapus Area
        </button>
      </section>
    )
  }
}
