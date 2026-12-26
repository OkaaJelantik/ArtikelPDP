import {
  ATRIBUSI_BATAS_LISENSI,
  ATRIBUSI_BATAS_SUMBER,
  ATRIBUSI_OSM,
  URL_ATRIBUSI_BATAS,
  URL_ATRIBUSI_OSM,
  URL_LISENSI_ATRIBUSI,
} from '@/lib/batas-wilayah'

const KELAS_TAUTAN = 'underline underline-offset-2'

/**
 * Atribusi wajib peta: batas wilayah OCHA/BPS (CC BY 3.0 IGO) dan © OpenStreetMap
 * contributors. Dipakai sebagai catatan footer di `AreaPeta`; Leaflet memakai
 * konstanta yang sama lewat `atribusiBatasHtml`/`atribusiOsmHtml`.
 */
export function AtribusiPeta() {
  return (
    <div className="pointer-events-auto max-w-[calc(100%-9rem)] rounded-lg border border-basalt/10 bg-white/90 px-3 py-2 text-[11px] leading-snug text-ink-muted shadow-sm backdrop-blur-sm">
      <p>
        <span className="font-medium text-ink-secondary">Batas wilayah:</span>{' '}
        <a
          href={URL_ATRIBUSI_BATAS}
          target="_blank"
          rel="noopener noreferrer"
          className={KELAS_TAUTAN}
        >
          {ATRIBUSI_BATAS_SUMBER}
        </a>
        ,{' '}
        <a
          href={URL_LISENSI_ATRIBUSI}
          target="_blank"
          rel="noopener noreferrer"
          className={KELAS_TAUTAN}
        >
          {ATRIBUSI_BATAS_LISENSI}
        </a>
      </p>
      <p>
        Peta:{' '}
        <a
          href={URL_ATRIBUSI_OSM}
          target="_blank"
          rel="noopener noreferrer"
          className={KELAS_TAUTAN}
        >
          {ATRIBUSI_OSM}
        </a>
      </p>
    </div>
  )
}
