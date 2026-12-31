import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Maximize2, Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  BBOX_BALI,
  ambilBatasKabupaten,
  atribusiBatasHtml,
  atribusiOsmHtml,
  bboxBerpotongan,
  type IndexBatas,
  type KabupatenBatas,
  type KoleksiBatas,
  type PropertiBatas,
} from '@/lib/batas-wilayah'
import {
  areaMencakupKode,
  kodeKabupatenDariArea,
  pilihWilayahDariProperti,
  type LevelArea,
} from '@/lib/area'
import { centroidWilayahDariKoleksi } from '@/lib/centroid'
import { gayaRegion } from '@/lib/gaya-region'
import { jumlahArtikelDalamCakupan } from '@/lib/katalog'
import {
  SEBARAN_KOSONG,
  jumlahWilayahSebaran,
  warnaSebaran,
  type SebaranWilayah,
} from '@/lib/sebaran'
import { targetZoomKlikRegion } from '@/lib/zoom-region'
import { LabelRegion, type PosisiLabelRegion } from '@/components/LabelRegion'
import type { RegionDipilih } from '@/lib/adapter-peta'

/** Jarak Label Region dari ujung kursor agar tidak menutupi polygon yang ditunjuk. */
const OFFSET_LABEL_REGION = 14

type EventAsliMouse = MouseEvent & {
  pointerType?: string
  sourceCapabilities?: { firesTouchEvents?: boolean } | null
}

/**
 * Hover hanya untuk pointer mouse: abaikan event yang berasal dari sentuhan
 * atau pen, termasuk mouse event kompatibilitas yang disintesis browser setelah tap.
 */
function hoverDariMouse(
  event: L.LeafletMouseEvent,
  pointerTerakhir: string | null,
): boolean {
  if (pointerTerakhir === 'touch' || pointerTerakhir === 'pen') return false
  const asli = event.originalEvent as EventAsliMouse | undefined
  if (asli?.pointerType && asli.pointerType !== 'mouse') return false
  if (asli?.sourceCapabilities?.firesTouchEvents) return false
  return true
}

const BATAS_BALI = L.latLngBounds(
  [BBOX_BALI[1], BBOX_BALI[0]],
  [BBOX_BALI[3], BBOX_BALI[2]],
)

function tampilkanSeluruhBali(peta: L.Map | null) {
  peta?.fitBounds(BATAS_BALI, { padding: [12, 12] })
}

function BadgeArea({
  jumlahArtikel,
  onBuka,
}: {
  jumlahArtikel: number
  onBuka: () => void
}) {
  return (
    <Button
      type="button"
      aria-label={`Badge Area: ${jumlahArtikel} artikel`}
      title={`Buka Panel Daftar — ${jumlahArtikel} artikel`}
      onClick={(event) => {
        event.stopPropagation()
        onBuka()
      }}
      className="pointer-events-auto h-auto cursor-pointer rounded-full bg-terra px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-white shadow-md ring-2 ring-white/80 transition hover:bg-terra-dark focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-terra/50"
    >
      {jumlahArtikel} artikel
    </Button>
  )
}

export interface PetaBaliProps {
  index: IndexBatas | null
  /** Kode Region yang aktif sebagai Area, atau null. */
  area: string | null
  /** Level administrasi Area yang dipilih (desa/kecamatan/kabupaten). */
  levelArea?: LevelArea
  /** True saat Mode Sebaran aktif: fill poligon mengikuti sebaran Artikel. */
  modeSebaran?: boolean
  /** Agregasi jumlah Artikel per wilayah pada Level Area aktif untuk Mode Sebaran. */
  sebaran?: SebaranWilayah
  /** true = tata letak ponsel: kanvas interaktif diberi toleransi sentuh lebih longgar. */
  sempit?: boolean
  /** Saat Panel Daftar tertutup, highlight Area disembunyikan dan Badge Area tampil. */
  panelTerbuka: boolean
  /** Jumlah Artikel yang lolos filter aktif di Area (termasuk 0) untuk Badge Area. */
  jumlahArtikelArea: number
  /**
   * Jumlah Artikel yang cocok dengan filter kategori + pencarian aktif per
   * `region.kode` (tanpa memfilter Area), untuk Label Region saat hover.
   */
  jumlahArtikelPerRegion: Record<string, number>
  /**
   * Sinyal reset tampilan peta dari Katalog (dinaikkan saat Escape): perubahan
   * nilai memanggil `tampilkanSeluruhBali`; nilai awal saat mount diabaikan.
   */
  sinyalTampilkanSemuaBali: number
  /** Dipanggil saat Badge Area diklik untuk membuka kembali Panel Daftar. */
  onBukaPanel?: () => void
  /** Dipanggil saat polygon Region diklik (klik region yang sama ditangani Katalog). */
  onPilihRegion?: (region: RegionDipilih) => void
}

/**
 * Peta Bali Leaflet + tile OpenStreetMap. Batas desa/kelurahan dipecah per
 * kabupaten/kota dan baru di-fetch saat bbox kabupaten itu masuk viewport peta.
 * Tidak ada Titik Lokasi Artikel yang digambar di peta. Polygon Region dapat diklik
 * untuk menjadi Area.
 */
export function PetaBali({
  index,
  area,
  levelArea = 'desa',
  modeSebaran = false,
  sebaran = SEBARAN_KOSONG,
  sempit = false,
  panelTerbuka,
  jumlahArtikelArea,
  jumlahArtikelPerRegion,
  sinyalTampilkanSemuaBali,
  onBukaPanel,
  onPilihRegion,
}: PetaBaliProps) {
  const wadahRef = useRef<HTMLDivElement>(null)
  const petaRef = useRef<L.Map | null>(null)
  const sinyalSebelumnyaRef = useRef(sinyalTampilkanSemuaBali)
  const lapisanRef = useRef(new Map<string, L.GeoJSON<PropertiBatas>>())
  const lapisanPerKodeRef = useRef(new Map<string, L.Path>())
  const koleksiRef = useRef(new Map<string, KoleksiBatas>())
  const sedangDimuatRef = useRef(new Set<string>())
  const muatKabupatenRef = useRef<((kab: KabupatenBatas) => Promise<void>) | null>(null)
  const areaRef = useRef(area)
  const levelRef = useRef(levelArea)
  const panelRef = useRef(panelTerbuka)
  const modeSebaranRef = useRef(modeSebaran)
  const sebaranRef = useRef(sebaran)
  const pilihRef = useRef(onPilihRegion)
  const bukaPanelRef = useRef(onBukaPanel)
  const hoverRef = useRef<string | null>(null)
  const pointerTerakhirRef = useRef<string | null>(null)
  const [siap, setSiap] = useState(false)
  const [versiKoleksi, setVersiKoleksi] = useState(0)
  // Simpan kode Region, bukan jumlahnya, agar angka di Label Region yang
  // sedang tampil ikut berubah saat filter berubah tanpa keluar-masuk hover.
  const [hover, setHover] = useState<{
    kode: string
    nama: string
    posisi: PosisiLabelRegion
  } | null>(null)

  // Sinkronkan nilai terbaru ke ref lewat effect (bukan saat render) agar
  // handler klik & style lapisan yang sudah terpasang membaca nilai terkini.
  useEffect(() => {
    areaRef.current = area
    levelRef.current = levelArea
    panelRef.current = panelTerbuka
    modeSebaranRef.current = modeSebaran
    sebaranRef.current = sebaran
    pilihRef.current = onPilihRegion
    bukaPanelRef.current = onBukaPanel
  }, [area, levelArea, panelTerbuka, modeSebaran, sebaran, onPilihRegion, onBukaPanel])

  function gayaUntuk(kode: string | undefined) {
    let sebaranGaya = null
    if (modeSebaranRef.current) {
      const jumlah = kode
        ? jumlahWilayahSebaran(
            kode,
            levelRef.current,
            sebaranRef.current.jumlahPerWilayah,
          )
        : 0
      sebaranGaya = {
        warna: warnaSebaran(jumlah, sebaranRef.current.maksimum),
        adaArtikel: jumlah > 0,
      }
    }
    return gayaRegion({
      kode,
      kodeHover: hoverRef.current,
      area: areaRef.current,
      panelTerbuka: panelRef.current,
      sebaran: sebaranGaya,
    })
  }

  /** Perbarui semua polygon desa yang termasuk dalam cakupan kode Area. */
  function perbaruiGayaCakupan(cakupan: string) {
    for (const [kode, layer] of lapisanPerKodeRef.current) {
      if (areaMencakupKode(cakupan, kode)) layer.setStyle(gayaUntuk(kode))
    }
  }

  function bersihkanHover() {
    const kodeLama = hoverRef.current
    hoverRef.current = null
    if (kodeLama) perbaruiGayaCakupan(kodeLama)
    setHover(null)
  }

  function tampilkanHover(properti: PropertiBatas, titik: PosisiLabelRegion) {
    const dipilih = pilihWilayahDariProperti(properti, levelRef.current)
    if (!dipilih) return
    const kodeLama = hoverRef.current
    const berubah = kodeLama !== dipilih.kode
    if (berubah) {
      hoverRef.current = dipilih.kode
      if (kodeLama) perbaruiGayaCakupan(kodeLama)
      perbaruiGayaCakupan(dipilih.kode)
    }
    const posisi = {
      x: titik.x + OFFSET_LABEL_REGION,
      y: titik.y + OFFSET_LABEL_REGION,
    }
    setHover((sebelumnya) =>
      berubah || !sebelumnya
        ? {
            kode: dipilih.kode,
            nama: dipilih.nama,
            posisi,
          }
        : { ...sebelumnya, posisi },
    )
  }

  function aturHover(properti: PropertiBatas, titik: PosisiLabelRegion | null) {
    if (titik) tampilkanHover(properti, titik)
    else {
      const dipilih = pilihWilayahDariProperti(properti, levelRef.current)
      if (dipilih && hoverRef.current === dipilih.kode) bersihkanHover()
    }
  }

  /**
   * Geser peta dengan animasi ke centroid luas Region (bukan tengah bbox).
   * Saat Region dipilih/diganti menjadi Area (`naikkanZoom`), peta sekaligus
   * zoom in ringan lewat `targetZoomKlikRegion` dalam satu animasi `flyTo`;
   * klik Region aktif untuk melepas Area hanya pan pada zoom yang sama.
   * Di ponsel, wadah peta sudah disisihkan dari ruang bottom sheet Panel
   * Daftar oleh padding `main` di Katalog, sehingga pusat wadah peta sama
   * dengan pusat area peta yang terlihat di atas sheet.
   */
  function pusatkanKeRegion(koleksi: KoleksiBatas, kode: string, naikkanZoom: boolean) {
    const peta = petaRef.current
    if (!peta) return
    const centroid = centroidWilayahDariKoleksi(koleksi, kode)
    if (!centroid) return
    const ukuranPeta = peta.getSize()
    if (ukuranPeta.x <= 0 || ukuranPeta.y <= 0) return
    const tujuan: [number, number] = [centroid.lat, centroid.lng]
    const zoomSaatIni = peta.getZoom()
    const zoomTujuan = naikkanZoom ? targetZoomKlikRegion(zoomSaatIni) : zoomSaatIni
    if (zoomTujuan === zoomSaatIni) {
      peta.panTo(tujuan, { animate: true })
    } else {
      peta.flyTo(tujuan, zoomTujuan)
    }
  }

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
    const el = wadahRef.current
    const lapisan = lapisanRef.current
    const lapisanPerKode = lapisanPerKodeRef.current
    const sedangDimuat = sedangDimuatRef.current
    const peta = L.map(el, {
      center: [BATAS_BALI.getCenter().lat, BATAS_BALI.getCenter().lng],
      zoom: 9,
      minZoom: 8,
      maxZoom: 17,
      zoomControl: false,
      attributionControl: true,
      // Renderer kanvas: `tolerance` memperluas area sentuh di sekitar batas
      // Region sehingga tap dengan jari tetap mengenai desa/kelurahan kecil.
      renderer: L.canvas({ padding: 0.5, tolerance: 0 }),
    })
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: atribusiOsmHtml(),
    }).addTo(peta)
    peta.attributionControl.addAttribution(atribusiBatasHtml())
    peta.fitBounds(BATAS_BALI, { padding: [12, 12] })

    // Lacak jenis pointer terakhir agar hover khusus mouse dan event mouse
    // kompatibilitas setelah sentuhan tidak memicu highlight/Label Region.
    // Tap tetap memakai handler click Leaflet yang sudah ada.
    const catatPointer = (event: PointerEvent) => {
      pointerTerakhirRef.current = event.pointerType || null
      if (event.pointerType !== 'mouse') bersihkanHover()
    }
    const catatSentuh = () => {
      pointerTerakhirRef.current = 'touch'
      bersihkanHover()
    }
    el.addEventListener('pointerdown', catatPointer, true)
    el.addEventListener('pointermove', catatPointer, true)
    el.addEventListener('touchstart', catatSentuh, { capture: true, passive: true })

    petaRef.current = peta
    return () => {
      el.removeEventListener('pointerdown', catatPointer, true)
      el.removeEventListener('pointermove', catatPointer, true)
      el.removeEventListener('touchstart', catatSentuh, true)
      peta.remove()
      petaRef.current = null
      lapisan.clear()
      lapisanPerKode.clear()
      sedangDimuat.clear()
    }
  }, [siap])

  // Toleransi sentuh hanya dilonggarkan di layar sempit:
  // - `tolerance` renderer kanvas memperluas area klik di sekitar batas Region;
  // - `clickTolerance` drag membuat jari yang bergeser beberapa piksel saat tap
  //   tidak dianggap menggeser peta, sehingga tap Region tidak hilang.
  useEffect(() => {
    const peta = petaRef.current
    if (!siap || !peta) return
    if (peta.options.renderer) peta.options.renderer.options.tolerance = sempit ? 8 : 0
    const draggable = (
      peta.dragging as unknown as {
        _draggable?: { options: { clickTolerance: number } }
      }
    )._draggable
    if (draggable) draggable.options.clickTolerance = sempit ? 8 : 3
  }, [siap, sempit])

  useEffect(() => {
    const peta = petaRef.current
    if (!siap || !index || !peta) return
    let aktif = true
    const lapisan = lapisanRef.current
    const lapisanPerKode = lapisanPerKodeRef.current
    const koleksiTersimpan = koleksiRef.current
    const sedangDimuat = sedangDimuatRef.current
    const grup = L.layerGroup().addTo(peta)

    const muatKabupaten = async (kab: KabupatenBatas) => {
      if (lapisan.has(kab.kode) || sedangDimuat.has(kab.kode)) return
      sedangDimuat.add(kab.kode)
      try {
        const koleksi: KoleksiBatas = await ambilBatasKabupaten(kab.berkas)
        if (!aktif) return
        const lapisanKab = L.geoJSON<PropertiBatas>(koleksi, {
          style: (fitur) => gayaUntuk(fitur?.properties?.kode),
          interactive: true,
          onEachFeature: (fitur, layer) => {
            const properti = fitur.properties
            if (properti.kode && layer instanceof L.Path) {
              lapisanPerKodeRef.current.set(properti.kode, layer)
            }
            layer.on('click', () => {
              const dipilih = pilihWilayahDariProperti(properti, levelRef.current)
              if (!dipilih) return
              // Klik/tap wilayah aktif (untuk men-deselect Area) tetap
              // memusatkan peta tanpa mengubah zoom; memilih/mengganti Area
              // memusatkan sekaligus zoom in ringan.
              pusatkanKeRegion(koleksi, dipilih.kode, areaRef.current !== dipilih.kode)
              pilihRef.current?.(dipilih)
            })
            const perbaruiHover = (event: L.LeafletMouseEvent) => {
              if (!properti.kode || !hoverDariMouse(event, pointerTerakhirRef.current)) return
              aturHover(properti, event.containerPoint)
            }
            layer.on('mouseover', perbaruiHover)
            layer.on('mousemove', perbaruiHover)
            layer.on('mouseout', (event) => {
              if (!hoverDariMouse(event, pointerTerakhirRef.current)) return
              aturHover(properti, null)
            })
          },
        })
        lapisanKab.addTo(grup)
        lapisan.set(kab.kode, lapisanKab)
        koleksiRef.current.set(kab.kode, koleksi)
        setVersiKoleksi((versi) => versi + 1)
      } catch {
        // Coba lagi saat peta digeser/di-zoom berikutnya.
      } finally {
        sedangDimuat.delete(kab.kode)
      }
    }

    const muatYangTerlihat = () => {
      const b = peta.getBounds()
      const tampak = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()] as const
      for (const kab of index.kabupaten) {
        if (!bboxBerpotongan(tampak, kab.bbox)) continue
        void muatKabupaten(kab)
      }
    }

    muatKabupatenRef.current = muatKabupaten
    void muatYangTerlihat()
    peta.on('moveend zoomend', muatYangTerlihat)
    peta.on('movestart zoomstart', bersihkanHover)
    return () => {
      aktif = false
      muatKabupatenRef.current = null
      peta.off('moveend zoomend', muatYangTerlihat)
      peta.off('movestart zoomstart', bersihkanHover)
      grup.remove()
      lapisan.clear()
      lapisanPerKode.clear()
      koleksiTersimpan.clear()
      sedangDimuat.clear()
    }
  }, [siap, index])

  // Sinyal reset dari Katalog (Escape) mengembalikan peta ke seluruh Bali dengan
  // `fitBounds` yang sama seperti tombol "Semua Bali". Nilai awal mount diabaikan.
  useEffect(() => {
    if (sinyalSebelumnyaRef.current === sinyalTampilkanSemuaBali) return
    sinyalSebelumnyaRef.current = sinyalTampilkanSemuaBali
    tampilkanSeluruhBali(petaRef.current)
  }, [sinyalTampilkanSemuaBali])

  // Ukuran peta berubah saat Panel Daftar ditutup/dibuka; beri tahu Leaflet
  // agar polygon dan posisi Badge Area dihitung ulang untuk lebar baru.
  useEffect(() => {
    if (!siap) return
    const bingkai = requestAnimationFrame(() => petaRef.current?.invalidateSize())
    return () => cancelAnimationFrame(bingkai)
  }, [siap, panelTerbuka])

  // Area yang dipulihkan dari URL tetap dimuat kabupatennya walau belum terlihat
  // di viewport, sehingga highlight tidak menunggu peta digeser.
  useEffect(() => {
    if (!siap || !index || !area) return
    const kodeKabupaten = kodeKabupatenDariArea(area)
    if (!kodeKabupaten) return
    const kabupaten = index.kabupaten.find((kab) => kab.kode === kodeKabupaten)
    if (kabupaten) void muatKabupatenRef.current?.(kabupaten)
  }, [siap, index, area])

  // Lapisan kabupaten dimuat ulang saat index berganti; hover lama bisa
  // menunjuk Region yang sudah tidak tampil, jadi bersihkan.
  useEffect(() => {
    bersihkanHover()
    lapisanPerKodeRef.current.clear()
  }, [index])

  // Panel Daftar buka/tutup mengubah lebar wadah peta, sehingga koordinat kursor
  // relatif peta bisa bergeser; bersihkan hover agar Label Region tidak tertinggal.
  useEffect(() => {
    bersihkanHover()
  }, [panelTerbuka])

  // Perubahan level Area mengubah cakupan hover; bersihkan agar Label dan
  // highlight tidak menunjuk cakupan level lama.
  useEffect(() => {
    bersihkanHover()
  }, [levelArea])

  // Highlight Area aktif baik yang dipilih lewat klik maupun dipulihkan dari URL,
  // termasuk file kabupaten yang baru selesai dimuat belakangan. Saat Panel
  // Daftar tertutup, polygon kembali ke style biasa. Gaya juga di-refresh saat
  // Mode Sebaran aktif/nonaktif atau agregasi sebaran (filter/level) berubah.
  useEffect(() => {
    for (const lapisanKab of lapisanRef.current.values()) lapisanKab.resetStyle()
  }, [area, panelTerbuka, modeSebaran, sebaran])

  // Badge Area: overlay Leaflet di centroid Region saat Panel Daftar tertutup.
  // Centroid dihitung dari geometri file batas kabupaten Area yang sudah dimuat.
  // Klik membuka kembali Panel Daftar; Area tetap tersimpan di Katalog/URL.
  useEffect(() => {
    const peta = petaRef.current
    if (!siap || !peta || panelTerbuka || !area) return
    const kodeKabupaten = kodeKabupatenDariArea(area)
    const koleksi = kodeKabupaten ? koleksiRef.current.get(kodeKabupaten) : undefined
    if (!koleksi) return
    const centroidArea = centroidWilayahDariKoleksi(koleksi, area)
    if (!centroidArea) return

    const wadah = document.createElement('div')
    wadah.style.transform = 'translate(-50%, -50%)'
    const akar = createRoot(wadah)
    akar.render(
      <BadgeArea
        jumlahArtikel={jumlahArtikelArea}
        onBuka={() => bukaPanelRef.current?.()}
      />,
    )

    const ikon = L.divIcon({
      className: 'badge-area',
      html: wadah,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    })
    const penanda = L.marker([centroidArea.lat, centroidArea.lng], {
      icon: ikon,
      interactive: true,
      keyboard: false,
      zIndexOffset: 1000,
    }).addTo(peta)

    return () => {
      penanda.remove()
      queueMicrotask(() => akar.unmount())
    }
  }, [siap, panelTerbuka, area, jumlahArtikelArea, versiKoleksi])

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

      {hover ? (
        <LabelRegion
          nama={hover.nama}
          jumlahArtikel={jumlahArtikelDalamCakupan(jumlahArtikelPerRegion, hover.kode)}
          posisi={hover.posisi}
        />
      ) : null}

      {/* Mulai di bawah tombol toggle Panel Info (top-3 right-3) agar tidak menabrak. */}
      <div
        data-slot="kontrol-peta"
        className="pointer-events-none absolute top-14 right-3 z-[500] flex flex-col items-end gap-1.5"
      >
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
