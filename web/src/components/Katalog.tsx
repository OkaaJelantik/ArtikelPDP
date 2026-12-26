import type { ReactNode } from 'react'
import type { DataWeb } from '@/types'
import { urutkanArtikelTerbaru } from '@/lib/artikel'
import { PanelNavigasi } from '@/components/PanelNavigasi'
import { PanelDaftar } from '@/components/PanelDaftar'
import { AreaPeta } from '@/components/AreaPeta'

export interface KatalogProps {
  /** Data dari `web/src/data/artikel.json`; test menginjeksi fixture lewat props ini. */
  data: DataWeb
  /** Slot area peta; tiket #5 dapat mengganti placeholder dengan peta interaktif. */
  peta?: ReactNode
}

/** Kerangka Katalog: Panel Navigasi + Panel Daftar + area peta. */
export function Katalog({ data, peta }: KatalogProps) {
  const artikel = urutkanArtikelTerbaru(data.artikel)

  return (
    <div className="flex h-dvh overflow-hidden bg-ivory text-basalt">
      <PanelNavigasi />
      <main className="flex min-w-0 flex-1">
        <PanelDaftar artikel={artikel} totalArtikel={data.totalArtikel} />
        {peta ?? <AreaPeta />}
      </main>
    </div>
  )
}
