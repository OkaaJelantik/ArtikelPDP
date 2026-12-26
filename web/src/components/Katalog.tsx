import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { DataWeb } from '@/types'
import { daftarKategori, filterArtikel, sortArtikel } from '@/lib/katalog'
import { parseStateUrl, serializeStateUrl, type KatalogState } from '@/lib/state-url'
import { adapterUrlBrowser, type AdapterUrlState } from '@/lib/adapter-url'
import { PanelNavigasi } from '@/components/PanelNavigasi'
import { PanelDaftar } from '@/components/PanelDaftar'
import { AreaPeta } from '@/components/AreaPeta'

export interface KatalogProps {
  /** Data dari `web/src/data/artikel.json`; test menginjeksi fixture lewat props ini. */
  data: DataWeb
  /** Slot area peta; tiket #5 dapat mengganti placeholder dengan peta interaktif. */
  peta?: ReactNode
  /** Adapter URL/history; default memakai window.location + history + popstate. */
  adapterUrl?: AdapterUrlState
}

/** Kerangka Katalog: Panel Navigasi + Panel Daftar + area peta. */
export function Katalog({ data, peta, adapterUrl }: KatalogProps) {
  const adapter = useMemo(() => adapterUrl ?? adapterUrlBrowser(), [adapterUrl])
  const [state, setState] = useState<KatalogState>(() => parseStateUrl(adapter.baca()))

  useEffect(() => {
    const search = adapter.baca()
    const awal = parseStateUrl(search)
    const kanonik = serializeStateUrl(awal)
    if (search !== kanonik) adapter.tulis(kanonik, { replace: true })
    return adapter.langgan(() => setState(parseStateUrl(adapter.baca())))
  }, [adapter])

  const kategoriTersedia = useMemo(() => daftarKategori(data.artikel), [data.artikel])
  const artikel = useMemo(
    () =>
      sortArtikel(
        filterArtikel(data.artikel, { kategori: state.kategori, q: state.q }),
        state.sort,
      ),
    [data.artikel, state.kategori, state.q, state.sort],
  )

  function perbarui(perubahan: Partial<KatalogState>, opsi?: { replace?: boolean }) {
    const baru = { ...state, ...perubahan }
    setState(baru)
    const target = serializeStateUrl(baru)
    if (adapter.baca() !== target) adapter.tulis(target, opsi)
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-ivory text-basalt">
      <PanelNavigasi />
      <main className="flex min-w-0 flex-1">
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
          onReset={() => perbarui({ kategori: [], q: '', sort: 'terbaru' })}
        />
        {peta ?? <AreaPeta />}
      </main>
    </div>
  )
}
