import type { AdapterViewport } from '@/lib/adapter-viewport'

/**
 * Adapter viewport palsu untuk Seam 2: status sempit bisa ditentukan dari test
 * dan diubah di tengah test untuk mensimulasikan rotasi/ubah ukuran jendela.
 */
export function buatAdapterViewport(awalSempit = false) {
  let sempit = awalSempit
  const pendengar = new Set<() => void>()

  return {
    adapter: {
      sempit: () => sempit,
      langgan: (listener: () => void) => {
        pendengar.add(listener)
        return () => {
          pendengar.delete(listener)
        }
      },
    } satisfies AdapterViewport,
    aturSempit: (nilai: boolean) => {
      sempit = nilai
      pendengar.forEach((listener) => listener())
    },
  }
}
