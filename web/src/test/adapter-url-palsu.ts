/** Adapter URL/history palsu: merekam riwayat dan bisa memutar back/forward. */
export function buatAdapterUrl(awal = '') {
  let search = awal
  const riwayat = [awal]
  let posisi = 0
  const pendengar = new Set<() => void>()

  return {
    adapter: {
      baca: () => search,
      tulis: (baru: string, opsi?: { replace?: boolean }) => {
        if (opsi?.replace) {
          riwayat[posisi] = baru
        } else {
          riwayat.splice(posisi + 1)
          riwayat.push(baru)
          posisi = riwayat.length - 1
        }
        search = baru
      },
      langgan: (listener: () => void) => {
        pendengar.add(listener)
        return () => {
          pendengar.delete(listener)
        }
      },
    },
    riwayat: () => [...riwayat],
    search: () => search,
    pindahKe: (indeks: number) => {
      posisi = indeks
      search = riwayat[posisi]
      pendengar.forEach((listener) => listener())
    },
  }
}
