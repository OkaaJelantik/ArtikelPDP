import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronUp, List } from 'lucide-react'
import type { DataWeb } from '@/types'
import {
  daftarKategori,
  filterArtikel,
  hitungArtikelPerRegion,
  sortArtikel,
} from '@/lib/katalog'
import {
  kodeAreaPadaLevel,
  levelDariKodeArea,
  muatNamaRegion,
  normalisasiKodeArea,
  type LevelArea,
} from '@/lib/area'
import { parseStateUrl, serializeStateUrl, type KatalogState } from '@/lib/state-url'
import { adapterUrlBrowser, type AdapterUrlState } from '@/lib/adapter-url'
import { adapterViewportBrowser, useSempit, type AdapterViewport } from '@/lib/adapter-viewport'
import type { AdapterPeta, RegionDipilih } from '@/lib/adapter-peta'
import { cn } from 'cn'
import { aksiAturUlangFilter, aksiHapusAreaLihatSemua, hitungJumlahBadgeArea } from '@/lib/panel-daftar'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { PanelNavigasi } from '@/components/PanelNavigasi'
import { PanelDaftar } from '@/components/PanelDaftar'
import { AreaPeta } from '@/components/AreaPeta'
import { PanelInfo, type TabInfo } from '@/components/PanelInfo'
import { TOP_MIN_PANEL_INFO, topPanelInfoDesktop } from '@/lib/panel-info'

export interface KatalogProps {
  /** Data dari `web/src/data/artikel.json`; test menginjeksi fixture lewat props ini. */
  data: DataWeb
  /**
   * Adapter peta yang menerima state Area + panel (highlight, Badge Area,
   * jumlah Artikel Area, tata letak) dan callback
   * `onPilihRegion`/`onHapusArea`/`onBukaPanel`.
   * Default: `AreaPeta` (Leaflet). Test menginjeksi peta palsu lewat prop ini.
   */
  adapterPeta?: AdapterPeta
  /** Adapter URL/history; default memakai window.location + history + popstate. */
  adapterUrl?: AdapterUrlState
  /**
   * Adapter viewport untuk seam responsif; default memakai `matchMedia`
   * (lebar < breakpoint `lg` = layar sempit/ponsel). Test menginjeksi adapter
   * palsu lewat prop ini.
   */
  adapterViewport?: AdapterViewport
}

/**
 * True bila target event keyboard adalah kontrol input/teks (input, textarea,
 * select, contenteditable, atau peran ARIA teks/combobox). Shortcut Escape
 * diabaikan di kontrol ini agar tidak mengganggu penyuntingan/pencarian.
 */
function diKontrolTeks(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  if (target.closest('[contenteditable=""], [contenteditable="true"]')) return true
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (target.closest('[role="menu"], [role="menuitemcheckbox"], [role="menuitem"]')) return true
  const role = target.getAttribute('role')
  return role === 'searchbox' || role === 'textbox' || role === 'combobox'
}

/** Kerangka Katalog: Panel Navigasi + Panel Daftar + area peta. */
export function Katalog({
  data,
  adapterPeta,
  adapterUrl,
  adapterViewport,
}: KatalogProps) {
  const adapter = useMemo(() => adapterUrl ?? adapterUrlBrowser(), [adapterUrl])
  const viewport = useMemo(
    () => adapterViewport ?? adapterViewportBrowser(),
    [adapterViewport],
  )
  const sempit = useSempit(viewport)
  const tampilan = sempit ? 'sempit' : 'lebar'
  const [state, setState] = useState<KatalogState>(() => parseStateUrl(adapter.baca()))
  const [namaPerArea, setNamaPerArea] = useState<Record<string, string>>({})
  // Buka/tutup Panel Daftar adalah state lokal, bukan bagian URL; default terbuka.
  const [panelTerbuka, setPanelTerbuka] = useState(true)
  // Buka/tutup Panel Info dan tab aktif juga state lokal, bukan URL.
  // Default: terbuka di desktop (`tampilan === 'lebar'`), tertutup di layar sempit.
  const [panelInfoTerbuka, setPanelInfoTerbuka] = useState(() => !sempit)
  const [tabInfo, setTabInfo] = useState<TabInfo>('recent')
  const [topPanelInfo, setTopPanelInfo] = useState(TOP_MIN_PANEL_INFO)
  const wadahPetaRef = useRef<HTMLDivElement>(null)
  const sempitSebelumnyaRef = useRef(sempit)
  // Level Area Pilihan lokal; bila Area aktif, levelnya mengikuti panjang kode Area di URL.
  const [levelPilihan, setLevelPilihan] = useState<LevelArea>('desa')
  // Sinyal reset tampilan peta ke seluruh Bali; dinaikkan saat Escape.
  const [sinyalTampilkanSemuaBali, setSinyalTampilkanSemuaBali] = useState(0)
  const namaArea = state.area ? (namaPerArea[state.area] ?? null) : null
  const levelArea = levelDariKodeArea(state.area) ?? levelPilihan

  // Saat viewport berganti antara desktop dan ponsel, Panel Info kembali ke
  // default tampilan baru (desktop terbuka, ponsel tertutup).
  useEffect(() => {
    if (sempitSebelumnyaRef.current === sempit) return
    sempitSebelumnyaRef.current = sempit
    setPanelInfoTerbuka(!sempit)
  }, [sempit])

  useEffect(() => {
    const search = adapter.baca()
    const awal = parseStateUrl(search)
    const kanonik = serializeStateUrl(awal)
    if (search !== kanonik) adapter.tulis(kanonik, { replace: true })
    return adapter.langgan(() => setState(parseStateUrl(adapter.baca())))
  }, [adapter])

  // Ukur bagian bawah baris chip dan tumpukan kontrol peta agar Panel Info
  // mengambang selalu dimulai di bawahnya, termasuk saat chip membungkus.
  useEffect(() => {
    if (sempit || !panelInfoTerbuka) return
    const wadah = wadahPetaRef.current
    if (!wadah) return
    const ukur = () => {
      const batas = wadah.getBoundingClientRect()
      let bawah = 0
      const elemen = wadah.querySelectorAll<HTMLElement>(
        '[data-slot="baris-chip"], [data-slot="kontrol-peta"]',
      )
      for (const el of elemen) {
        const kotak = el.getBoundingClientRect()
        if (kotak.width === 0 && kotak.height === 0) continue
        bawah = Math.max(bawah, kotak.bottom - batas.top)
      }
      setTopPanelInfo(topPanelInfoDesktop(bawah))
    }
    ukur()
    const amati = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(ukur) : null
    if (amati) {
      amati.observe(wadah)
      for (const el of wadah.querySelectorAll(
        '[data-slot="baris-chip"], [data-slot="kontrol-peta"]',
      )) {
        amati.observe(el)
      }
    }
    window.addEventListener('resize', ukur)
    return () => {
      amati?.disconnect()
      window.removeEventListener('resize', ukur)
    }
  }, [sempit, panelInfoTerbuka])

  // Nama Region untuk tampilan datang dari data batas, terpisah dari kesiapan peta.
  useEffect(() => {
    const kode = state.area
    if (!kode || namaPerArea[kode]) return
    let aktif = true
    void muatNamaRegion(kode).then((nama) => {
      if (aktif && nama) {
        setNamaPerArea((sebelumnya) =>
          sebelumnya[kode] === nama ? sebelumnya : { ...sebelumnya, [kode]: nama },
        )
      }
    })
    return () => {
      aktif = false
    }
  }, [state.area, namaPerArea])

  const kategoriTersedia = useMemo(() => daftarKategori(data.artikel), [data.artikel])
  const artikel = useMemo(
    () =>
      sortArtikel(
        filterArtikel(data.artikel, {
          kategori: state.kategori,
          q: state.q,
          area: state.area,
        }),
        state.sort,
      ),
    [data.artikel, state.kategori, state.q, state.area, state.sort],
  )
  const jumlahArtikelArea = hitungJumlahBadgeArea(artikel, state.area)
  // Preview jumlah Artikel per Region untuk Label Region: ikut kategori +
  // pencarian, tetapi tidak memfilter Area aktif (sort juga tidak berpengaruh).
  const jumlahArtikelPerRegion = useMemo(
    () =>
      hitungArtikelPerRegion(data.artikel, { kategori: state.kategori, q: state.q }),
    [data.artikel, state.kategori, state.q],
  )

  function perbarui(perubahan: Partial<KatalogState>, opsi?: { replace?: boolean }) {
    const baru = { ...state, ...perubahan }
    setState(baru)
    const target = serializeStateUrl(baru)
    if (adapter.baca() !== target) adapter.tulis(target, opsi)
  }

  function pilihRegion(region: RegionDipilih) {
    const kode = normalisasiKodeArea(region.kode)
    if (!kode) return
    if (state.area === kode) {
      hapusArea()
      return
    }
    setNamaPerArea((sebelumnya) => ({ ...sebelumnya, [kode]: region.nama }))
    perbarui({ area: kode })
  }

  function hapusArea() {
    perbarui({ area: null })
  }

  function aturPanelDaftar(buka: boolean) {
    setPanelTerbuka(buka)
    // Di layar sempit kedua bottom sheet saling eksklusif; di desktop bebas.
    if (buka && sempit) setPanelInfoTerbuka(false)
  }

  function aturPanelInfo(buka: boolean) {
    setPanelInfoTerbuka(buka)
    if (buka && sempit) setPanelTerbuka(false)
  }

  function togglePanelInfo() {
    aturPanelInfo(!panelInfoTerbuka)
  }

  function bukaPanelDaftar() {
    aturPanelDaftar(true)
  }

  /**
   * Ganti level Area lewat chip level. Bila ada Area aktif, memperluas ke level
   * yang lebih tinggi memotong kode Area ke leluhurnya (mis. desa -> kecamatan),
   * sedangkan mempersempit ke level yang tidak bisa diturunkan dari kode saat
   * ini akan menghapus Area agar pengguna memilih wilayah baru di peta.
   */
  function ubahLevelArea(level: LevelArea) {
    setLevelPilihan(level)
    if (!state.area) return
    const kode = kodeAreaPadaLevel(state.area, level)
    if (!kode || levelDariKodeArea(kode) !== level) {
      perbarui({ area: null })
      return
    }
    if (kode !== state.area) perbarui({ area: kode })
  }

  // Escape: di ponsel saat bottom sheet Panel Daftar terbuka hanya menutup sheet
  // (Area tetap aktif). Selain itu melepas Area lewat jalur yang sama dengan
  // "Hapus Area" (filter lain dipertahankan) dan meminta peta kembali ke seluruh Bali.
  useEffect(() => {
    function tanganiTombol(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (diKontrolTeks(event.target)) return
      if (sempit && panelInfoTerbuka) {
        setPanelInfoTerbuka(false)
        return
      }
      if (sempit && panelTerbuka) {
        setPanelTerbuka(false)
        return
      }
      if (state.area) hapusArea()
      setSinyalTampilkanSemuaBali((sinyal) => sinyal + 1)
    }
    document.addEventListener('keydown', tanganiTombol)
    return () => document.removeEventListener('keydown', tanganiTombol)
  }, [sempit, panelTerbuka, panelInfoTerbuka, state, adapter])

  const PetaInteraktif: AdapterPeta = adapterPeta ?? AreaPeta
  const elemenPeta = (
    <PetaInteraktif
      area={state.area}
      namaArea={namaArea}
      tampilan={tampilan}
      panelTerbuka={panelTerbuka}
      levelArea={levelArea}
      onLevelChange={ubahLevelArea}
      modeSebaran={state.mode === 'sebaran'}
      onModeSebaranChange={(aktif) => perbarui({ mode: aktif ? 'sebaran' : null })}
      panelInfoTerbuka={panelInfoTerbuka}
      onPanelInfoToggle={togglePanelInfo}
      diperbarui={data.diperbarui}
      dibuat={data.dibuat}
      jumlahArtikelArea={jumlahArtikelArea}
      jumlahArtikelPerRegion={jumlahArtikelPerRegion}
      sinyalTampilkanSemuaBali={sinyalTampilkanSemuaBali}
      onPilihRegion={pilihRegion}
      onHapusArea={hapusArea}
      onBukaPanel={bukaPanelDaftar}
    />
  )

  function panelDaftar(varian: 'samping' | 'lembar') {
    return (
      <PanelDaftar
        artikel={artikel}
        kategoriTersedia={kategoriTersedia}
        kategoriTerpilih={state.kategori}
        onKategoriChange={(kategori) => perbarui({ kategori })}
        q={state.q}
        // Mengetik tidak perlu menambah satu entri riwayat per huruf.
        onQChange={(q) => perbarui({ q }, { replace: true })}
        sort={state.sort}
        onSortChange={(sort) => perbarui({ sort })}
        namaArea={state.area ? (namaArea ?? state.area) : null}
        onReset={() => perbarui(aksiAturUlangFilter(state))}
        onHapusAreaLihatSemua={() => perbarui(aksiHapusAreaLihatSemua(state))}
        onTutup={() => aturPanelDaftar(false)}
        varian={varian}
      />
    )
  }

  function panelInfo(varian: 'mengambang' | 'lembar') {
    return (
      <PanelInfo
        artikel={artikel}
        tabAktif={tabInfo}
        onTabChange={setTabInfo}
        onTutup={() => aturPanelInfo(false)}
        varian={varian}
      />
    )
  }

  if (sempit) {
    return (
      <div
        data-tampilan="sempit"
        className="flex h-dvh flex-col overflow-hidden bg-ivory text-basalt"
      >
        <PanelNavigasi sempit />
        <main
          className={cn(
            'relative flex min-h-0 min-w-0 flex-1 flex-col',
            // Sisihkan ruang bottom sheet (atau bilah buka panel) agar peta
            // tidak tertutup dan atribusi Leaflet tetap terlihat.
            panelTerbuka || panelInfoTerbuka
              ? 'pb-[var(--tinggi-sheet-ponsel)]'
              : 'pb-[var(--tinggi-bilah-buka)]',
          )}
        >
          {elemenPeta}

          {!panelTerbuka && !panelInfoTerbuka ? (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1100] flex p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <Button
                type="button"
                variant="secondary"
                aria-label="Buka Panel Daftar"
                onClick={bukaPanelDaftar}
                className="pointer-events-auto h-auto w-full items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-left whitespace-normal shadow-[0_6px_16px_rgba(28,25,23,0.16)] ring-1 ring-basalt/10 hover:bg-white"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-terra-soft text-terra-dark"
                  >
                    <List className="size-4" />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="font-serif text-sm font-semibold text-basalt">
                      Buka Panel Daftar
                    </span>
                    <span className="truncate text-[11px] text-ink-muted">
                      {state.area
                        ? `${jumlahArtikelArea} Artikel di Area`
                        : 'Filter, cari, dan urutkan Artikel'}
                    </span>
                  </span>
                </span>
                <ChevronUp aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
              </Button>
            </div>
          ) : null}

          <Sheet
            open={panelTerbuka}
            onOpenChange={(buka) => aturPanelDaftar(buka)}
            modal={false}
          >
            <SheetContent
              side="bottom"
              showCloseButton={false}
              showOverlay={false}
              // Bottom sheet adalah panel inline non-modal: jangan memindahkan fokus
              // ke tombol tutup saat sheet terbuka agar peta/fokus pengguna tidak terganggu.
              onOpenAutoFocus={(event) => event.preventDefault()}
              // Peta di atas sheet tetap bisa di-tap saat sheet terbuka (non-modal):
              // jangan tutup sheet saat pengguna berinteraksi dengan peta.
              onInteractOutside={(event) => event.preventDefault()}
              className="gap-0 overflow-hidden rounded-t-2xl bg-ivory p-0 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(28,25,23,0.16)] data-[side=bottom]:h-[var(--tinggi-sheet-ponsel)] data-[side=bottom]:max-h-[calc(100dvh-3rem)]"
            >
              <SheetTitle className="sr-only">Panel Daftar</SheetTitle>
              <SheetDescription className="sr-only">
                Daftar Artikel budaya Bali beserta filter, pencarian, dan urutan.
              </SheetDescription>
              {panelTerbuka ? panelDaftar('lembar') : null}
            </SheetContent>
          </Sheet>

          <Sheet
            open={panelInfoTerbuka}
            onOpenChange={(buka) => aturPanelInfo(buka)}
            modal={false}
          >
            <SheetContent
              side="bottom"
              showCloseButton={false}
              showOverlay={false}
              onOpenAutoFocus={(event) => event.preventDefault()}
              onInteractOutside={(event) => event.preventDefault()}
              className="gap-0 overflow-hidden rounded-t-2xl bg-ivory p-0 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(28,25,23,0.16)] data-[side=bottom]:h-[var(--tinggi-sheet-ponsel)] data-[side=bottom]:max-h-[calc(100dvh-3rem)]"
            >
              <SheetTitle className="sr-only">Panel Info</SheetTitle>
              <SheetDescription className="sr-only">
                Artikel terbaru dan statistik Artikel budaya Bali sesuai filter aktif.
              </SheetDescription>
              {panelInfoTerbuka ? panelInfo('lembar') : null}
            </SheetContent>
          </Sheet>
        </main>
      </div>
    )
  }

  return (
    <div
      data-tampilan="lebar"
      className="flex h-dvh overflow-hidden bg-ivory text-basalt"
    >
      <PanelNavigasi />
      <main className="flex min-w-0 flex-1">
        {panelTerbuka ? panelDaftar('samping') : null}
        <div ref={wadahPetaRef} className="relative flex min-h-0 min-w-0 flex-1">
          {elemenPeta}
          {panelInfoTerbuka ? (
            <div
              data-slot="panel-info-mengambang"
              style={{ top: topPanelInfo }}
              className="pointer-events-none absolute right-3 bottom-3 z-[550] flex max-w-[calc(100%-1.5rem)] items-start justify-end"
            >
              <div className="pointer-events-auto flex max-h-full min-h-0">
                {panelInfo('mengambang')}
              </div>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  )
}
