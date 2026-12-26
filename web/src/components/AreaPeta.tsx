import { Map } from 'lucide-react'

/**
 * Slot area peta (placeholder untuk tiket #5).
 * Tiket peta mengganti komponen ini dengan Leaflet + batas wilayah Bali;
 * Katalog sudah menyediakan tempatnya di sisi kanan Panel Daftar.
 */
export function AreaPeta() {
  return (
    <section
      aria-label="Area Peta"
      data-slot="slot-peta"
      className="relative hidden min-w-0 flex-1 overflow-hidden bg-map-sea lg:block"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-40 [background-image:linear-gradient(to_right,var(--map-boundary)_1px,transparent_1px),linear-gradient(to_bottom,var(--map-boundary)_1px,transparent_1px)] [background-size:48px_48px]"
      />
      <div
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 h-[68%] w-[76%] -translate-x-1/2 -translate-y-1/2 rounded-[48%_52%_46%_54%/52%_44%_56%_48%] bg-map-land shadow-[inset_0_0_0_1px_var(--map-boundary),0_18px_40px_rgba(28,25,23,0.08)]"
      />

      <div className="relative flex h-full items-center justify-center p-8">
        <div className="flex max-w-xs flex-col items-center gap-2 rounded-2xl border border-basalt/10 bg-white/90 px-6 py-5 text-center shadow-sm backdrop-blur-sm">
          <span
            aria-hidden="true"
            className="flex size-10 items-center justify-center rounded-xl bg-terra-soft text-terra-dark"
          >
            <Map className="size-5" strokeWidth={1.7} />
          </span>
          <p className="font-serif text-base font-semibold text-basalt">Peta Bali</p>
          <p className="text-xs leading-relaxed text-ink-muted">
            Batas desa dan kelurahan segera hadir di sini untuk menjelajahi Artikel berdasarkan
            wilayah.
          </p>
        </div>
      </div>
    </section>
  )
}
