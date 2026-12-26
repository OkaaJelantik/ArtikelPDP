import { useSyncExternalStore } from 'react'

/**
 * Seam viewport: Katalog memutuskan tata letak ponsel (< breakpoint `lg`)
 * lewat adapter ini, bukan langsung membaca matchMedia, sehingga test bisa
 * menyuntikkan ukuran layar palsu lewat prop `adapterViewport`.
 */
export interface AdapterViewport {
  /** true bila lebar viewport sempit (di bawah breakpoint `lg` Tailwind). */
  sempit(): boolean
  /** Berlangganan perubahan hasil `sempit()`; kembalikan fungsi berhenti. */
  langgan(listener: () => void): () => void
}

/**
 * Breakpoint `lg` Tailwind v4 = 64rem = 1024px (pada root 16px).
 * Layar sempit berarti lebar < 64rem.
 */
export const KUERI_SEMPIT = '(max-width: 1023.98px)'

/** Adapter bawaan browser: matchMedia reaktif terhadap perubahan ukuran layar. */
export function adapterViewportBrowser(): AdapterViewport {
  const media =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(KUERI_SEMPIT)
      : null

  return {
    sempit: () => media?.matches ?? false,
    langgan: (listener) => {
      if (!media) return () => {}
      media.addEventListener('change', listener)
      return () => media.removeEventListener('change', listener)
    },
  }
}

/** Hook: status sempit reaktif terhadap perubahan viewport. */
export function useSempit(adapter: AdapterViewport): boolean {
  return useSyncExternalStore(
    adapter.langgan,
    adapter.sempit,
    // Di lingkungan tanpa layout (SSR/jsdom) anggap desktop agar perilaku lama aman.
    () => false,
  )
}
