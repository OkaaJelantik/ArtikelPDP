import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { DataWeb } from '@/types'
import { daftarKategori, filterArtikel, sortArtikel } from '@/lib/katalog'
import { muatNamaRegion, normalisasiKodeArea } from '@/lib/area'
import { parseStateUrl, serializeStateUrl, type KatalogState } from '@/lib/state-url'
import { adapterUrlBrowser, type AdapterUrlState } from '@/lib/adapter-url'
import type { AdapterPeta, RegionDipilih } from '@/lib/adapter-peta'
import { aksiAturUlangFilter, aksiHapusAreaLihatSemua, hitungJumlahBadgeArea } from '@/lib/panel-daftar'
import { PanelNavigasi } from '@/components/PanelNavigasi'
import { PanelDaftar } from '@/components/PanelDaftar'
import { AreaPeta } from '@/components/AreaPeta'

export interface KatalogProps {
  /** Data dari `web/src/data/artikel.json`; test menginjeksi fixture lewat props ini. */
  data: DataWeb
  /** Slot peta statis (kompatibilitas); untuk peta interaktif gunakan `adapterPeta`. */
  peta?: ReactNode
  /**
   * Adapter peta yang menerima state Area + panel (highlight, Badge Area,
   * jumlah Artikel Area) dan callback `onPilihRegion`/`onHapusArea`/`onBukaPanel`.
   * Default: `AreaPeta` (Leaflet). Test menginjeksi peta palsu lewat prop ini.
   */
  adapterPeta?: AdapterPeta
  /** Adapter URL/history; default memakai window.location + history + popstate. */
  adapterUrl?: AdapterUrlState
}

/** Kerangka Katalog: Panel Navigasi + Panel Daftar + area peta. */
export function Katalog({ data, peta, adapterPeta, adapterUrl }: KatalogProps) {
  const adapter = useMemo(() => adapterUrl ?? adapterUrlBrowser(), [adapterUrl])
  const [state, setState] = useState<KatalogState>(() => parseStateUrl(adapter.baca()))
  const [namaPerArea, setNamaPerArea] = useState<Record<string, string>>({})
  // Buka/tutup Panel Daftar adalah state lokal, bukan bagian URL; default terbuka.
  const [panelTerbuka, setPanelTerbuka] = useState(true)
  const namaArea = state.area ? (namaPerArea[state.area] ?? null) : null

  useEffect(() => {
    const search = adapter.baca()
    const awal = parseStateUrl(search)
    const kanonik = serializeStateUrl(awal)
    if (search !== kanonik) adapter.tulis(kanonik, { replace: true })
    return adapter.langgan(() => setState(parseStateUrl(adapter.baca())))
  }, [adapter])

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

  const PetaInteraktif: AdapterPeta = adapterPeta ?? AreaPeta
  const isiPeta = peta ?? (
    <PetaInteraktif
      area={state.area}
      namaArea={namaArea}
      panelTerbuka={panelTerbuka}
      jumlahArtikelArea={jumlahArtikelArea}
      onPilihRegion={pilihRegion}
      onHapusArea={hapusArea}
      onBukaPanel={() => setPanelTerbuka(true)}
    />
  )

  return (
    <div className="flex h-dvh overflow-hidden bg-ivory text-basalt">
      <PanelNavigasi />
      <main className="flex min-w-0 flex-1">
        {panelTerbuka ? (
          <PanelDaftar
            artikel={artikel}
            totalArtikel={data.totalArtikel}
            kategoriTersedia={kategoriTersedia}
            kategoriTerpilih={state.kategori}
            onKategoriChange={(kategori) => perbarui({ kategori })}
            q={state.q}
            // Mengetik tidak perlu menambah satu entri riwayat per huruf.
            onQChange={(q) => perbarui({ q }, { replace: true })}
            sort={state.sort}
            onSortChange={(sort) => perbarui({ sort })}
            areaNama={state.area ? (namaArea ?? state.area) : null}
            onReset={() => perbarui(aksiAturUlangFilter(state))}
            onHapusAreaLihatSemua={() => perbarui(aksiHapusAreaLihatSemua(state))}
            onTutup={() => setPanelTerbuka(false)}
          />
        ) : null}
        {isiPeta}
      </main>
    </div>
  )
}
