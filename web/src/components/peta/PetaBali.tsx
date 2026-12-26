import { useEffect, useRef, useState } from 'react'
import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Maximize2, Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  BBOX_BALI,
  ambilBatasKabupaten,
  bboxBerpotongan,
  type IndexBatas,
  type KoleksiBatas,
} from '@/lib/batas-wilayah'

const GAYA_BATAS: L.PathOptions = {
  color: '#B7AC99',
  weight: 0.7,
  opacity: 0.95,
  fillColor: '#F4F0E7',
  fillOpacity: 0.35,
}

const BATAS_BALI = L.latLngBounds(
  [BBOX_BALI[1], BBOX_BALI[0]],
  [BBOX_BALI[3], BBOX_BALI[2]],
)

function tampilkanSeluruhBali(peta: L.Map | null) {
  peta?.fitBounds(BATAS_BALI, { padding: [12, 12] })
}

/**
 * Peta Bali Leaflet + tile OpenStreetMap. Batas desa/kelurahan dipecah per
 * kabupaten/kota dan baru di-fetch saat bbox kabupaten itu masuk viewport peta.
 * Tidak ada marker/pin Artikel. Pemilihan Region (klik) dikerjakan tiket #6.
 */
export function PetaBali({ index }: { index: IndexBatas | null }) {
  const wadahRef = useRef<HTMLDivElement>(null)
  const petaRef = useRef<L.Map | null>(null)
  const lapisanRef = useRef(new Map<string, L.GeoJSON>())
  const sedangDimuatRef = useRef(new Set<string>())
  const [siap, setSiap] = useState(false)

  // Inisialisasi Leaflet ditunda sampai wadah punya ukuran (panel tampil).
  // Di jsdom/lingkungan tanpa layout, peta tidak pernah dibuat.
  useEffect(() => {
    const el = wadahRef.current
    if (!el) return
    const cek = () => {
      if (el.clientWidth > 0 && el.clientHeight > 0) setSiap(true)
    }
    cek()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(cek)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!siap || petaRef.current || !wadahRef.current) return
    const lapisan = lapisanRef.current
    const sedangDimuat = sedangDimuatRef.current
    const peta = L.map(wadahRef.current, {
      center: [BATAS_BALI.getCenter().lat, BATAS_BALI.getCenter().lng],
      zoom: 9,
      minZoom: 8,
      maxZoom: 17,
      zoomControl: false,
      attributionControl: true,
    })
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(peta)
    peta.attributionControl.addAttribution(
      'Batas wilayah: OCHA/BPS — HDX COD-AB Indonesia (Admin 4), CC BY 3.0 IGO',
    )
    peta.fitBounds(BATAS_BALI, { padding: [12, 12] })
    petaRef.current = peta
    return () => {
      peta.remove()
      petaRef.current = null
      lapisan.clear()
      sedangDimuat.clear()
    }
  }, [siap])

  useEffect(() => {
    const peta = petaRef.current
    if (!siap || !index || !peta) return
    let aktif = true
    const lapisan = lapisanRef.current
    const sedangDimuat = sedangDimuatRef.current
    const grup = L.layerGroup().addTo(peta)

    const muatYangTerlihat = async () => {
      const b = peta.getBounds()
      const tampak = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()] as const
      for (const kab of index.kabupaten) {
        if (lapisan.has(kab.kode) || sedangDimuat.has(kab.kode)) continue
        if (!bboxBerpotongan(tampak, kab.bbox)) continue
        sedangDimuat.add(kab.kode)
        try {
          const koleksi: KoleksiBatas = await ambilBatasKabupaten(kab.berkas)
          if (!aktif) return
          const lapisanKab = L.geoJSON(koleksi, {
            style: GAYA_BATAS,
            interactive: false,
          })
          lapisanKab.addTo(grup)
          lapisan.set(kab.kode, lapisanKab)
        } catch {
          // Coba lagi saat peta digeser/di-zoom berikutnya.
        } finally {
          sedangDimuat.delete(kab.kode)
        }
      }
    }

    void muatYangTerlihat()
    peta.on('moveend zoomend', muatYangTerlihat)
    return () => {
      aktif = false
      peta.off('moveend zoomend', muatYangTerlihat)
      grup.remove()
      lapisan.clear()
      sedangDimuat.clear()
    }
  }, [siap, index])

  return (
    <div className="absolute inset-0">
      <div
        ref={wadahRef}
        aria-label="Peta batas desa dan kelurahan Bali"
        className="h-full w-full"
      />

      {!siap ? (
        <div className="absolute inset-0 flex items-center justify-center p-8">
          <p className="rounded-xl border border-basalt/10 bg-white/90 px-4 py-2 text-xs text-ink-muted shadow-sm">
            Memuat peta Bali…
          </p>
        </div>
      ) : null}

      <div className="pointer-events-none absolute top-3 right-3 z-[500] flex flex-col items-end gap-1.5">
        <div className="pointer-events-auto flex flex-col overflow-hidden rounded-lg border border-basalt/10 bg-white shadow-md">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Perbesar peta"
            title="Perbesar peta"
            className="rounded-none"
            onClick={() => petaRef.current?.zoomIn()}
          >
            <Plus aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Perkecil peta"
            title="Perkecil peta"
            className="rounded-none border-t border-basalt/10"
            onClick={() => petaRef.current?.zoomOut()}
          >
            <Minus aria-hidden="true" />
          </Button>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="pointer-events-auto shadow-md"
          onClick={() => tampilkanSeluruhBali(petaRef.current)}
        >
          <Maximize2 aria-hidden="true" />
          Semua Bali
        </Button>
      </div>
    </div>
  )
}
