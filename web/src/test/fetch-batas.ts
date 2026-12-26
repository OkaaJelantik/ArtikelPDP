import { vi } from 'vitest'

// Data batas asli yang di-commit ikut dibundel sebagai teks oleh Vite, tanpa
// akses berkas Node (tsconfig web hanya memuat tipe `vite/client`).
const BERKAS_BATAS = import.meta.glob('../../public/batas-wilayah/*.{json,geojson}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

function isiBerkas(nama: string): string | null {
  const kunci = Object.keys(BERKAS_BATAS).find((jalur) => jalur.endsWith(`/${nama}`))
  return kunci ? BERKAS_BATAS[kunci] : null
}

/**
 * Ganti `fetch` dengan data batas wilayah asli yang di-commit, sehingga
 * resolve nama Region dari file kabupaten berjalan tanpa jaringan.
 */
export function pasangFetchBatas() {
  vi.stubGlobal('fetch', async (masukan: string | URL | Request) => {
    const url =
      typeof masukan === 'string'
        ? masukan
        : masukan instanceof URL
          ? masukan.href
          : masukan.url
    const nama = url.split('/').pop() ?? ''
    if (!/^(\d{4}\.geojson|index\.json)$/.test(nama)) {
      return new Response('', { status: 404 })
    }
    const isi = isiBerkas(nama)
    if (isi === null) return new Response('', { status: 404 })
    return new Response(isi, { status: 200, headers: { 'content-type': 'application/json' } })
  })
}
