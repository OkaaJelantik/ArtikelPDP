import type { AdapterPeta, PropsPetaAdapter } from '@/lib/adapter-peta'

export const REGION_PALSU = {
  bedulu: { kode: '51.04.02.2007', nama: 'Bedulu' },
  mas: { kode: '51.04.05.2002', nama: 'Mas' },
} as const

/**
 * Adapter peta palsu untuk Seam 2: tombol Region mensimulasikan klik polygon
 * di peta (menandai Region aktif) dan tombol "Hapus Area" mensimulasikan clear.
 */
export function buatPetaPalsu(
  region: readonly { kode: string; nama: string }[] = [REGION_PALSU.bedulu, REGION_PALSU.mas],
): AdapterPeta {
  return function PetaPalsu({ area, namaArea, onPilihRegion, onHapusArea }: PropsPetaAdapter) {
    return (
      <section aria-label="Peta">
        {region.map((r) => (
          <button
            key={r.kode}
            type="button"
            aria-label={`Region ${r.nama}`}
            aria-pressed={area === r.kode}
            onClick={() => onPilihRegion(r)}
          >
            {r.nama}
          </button>
        ))}
        <p>{area ? `Area aktif · ${namaArea ?? area}` : 'Tanpa Area'}</p>
        <button type="button" onClick={onHapusArea} disabled={!area}>
          Hapus Area
        </button>
      </section>
    )
  }
}
