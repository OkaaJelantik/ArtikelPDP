/**
 * Batas antara Katalog dan URL/history browser.
 * Test menginjeksi adapter palsu lewat prop `adapterUrl` untuk memutar back/forward.
 */
export interface AdapterUrlState {
  baca(): string
  tulis(search: string, opsi?: { replace?: boolean }): void
  langgan(listener: () => void): () => void
}

/** Adapter bawaan: `window.location.search`, `history.pushState`/`replaceState`, dan `popstate`. */
export function adapterUrlBrowser(): AdapterUrlState {
  return {
    baca: () => window.location.search,
    tulis: (search, opsi) => {
      const url = `${window.location.pathname}${search}${window.location.hash}`
      if (opsi?.replace) window.history.replaceState(window.history.state, '', url)
      else window.history.pushState(window.history.state, '', url)
    },
    langgan: (listener) => {
      window.addEventListener('popstate', listener)
      return () => window.removeEventListener('popstate', listener)
    },
  }
}
