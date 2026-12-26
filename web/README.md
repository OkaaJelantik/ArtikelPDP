# Web Katalog ArtikelPDP

Katalog Artikel budaya Bali statis (Vite + React + TypeScript + Tailwind CSS v4 + shadcn/ui).
Data dimuat saat build dari `src/data/artikel.json`, hasil `node src/cli.mjs export-web` (ADR-0002).

## Perintah

```bash
# dari root repo
npm run export:web    # tulis ulang src/data/artikel.json dari data/artikel.db
npm run web:dev       # dev server Vite
npm run web:build     # typecheck + build ke web/dist
npm run web:test      # Vitest (jsdom, @testing-library/react)
npm run typecheck

# atau langsung di web/
npm run dev
npm run build
npm run test
npm run typecheck
```

Build tidak memanggil jaringan: font `Inter` dan `Source Serif 4` dibundel dari
`@fontsource-variable/*`, data berasal dari file statis yang di-commit.

## Kontrak data

`src/data/artikel.json` (bentuk tetap, lihat `src/types.ts`):

```jsonc
{
  "dibuat": "2026-12-26T13:27:00.000Z",
  "totalArtikel": 1080,
  "denganTitikLokasi": 0,
  "tanpaTitikLokasi": 1080,
  "artikel": [
    {
      "id": 1071,
      "kategori": "Desa Adat",
      "judul": "…",
      "ringkasan": "…",
      "penulis": "…",
      "tanggal": "2026-12-08",
      "lokasi": null,
      "url": "https://budayabali.com/id/…",
      "titikLokasi": null,
      "region": null
    }
  ]
}
```

- Field Artikel mengikuti nama kolom DB; `titikLokasi` dan `region` adalah field turunan
  (camelCase) yang masih `null` sampai tiket geocoding/peta mengisinya.
- `titikLokasi`: `{ lat, lng }`; `region`: `{ kode, nama }` (kode Kemendagri).
- Hanya Artikel `status = 'publish'` yang diekspor, urut tanggal terbaru lalu `id` terbesar.
- `denganTitikLokasi`/`tanpaTitikLokasi` dihitung dari field `titikLokasi`.

## State & URL Katalog

State Katalog disimpan di query string agar tautan bisa dibagikan dan refresh/back/forward bekerja:

| Parameter | Nilai | Arti |
| --- | --- | --- |
| `kategori` | `Pura,Tradisi` | Chip kategori terpilih (multi-pilih, OR antar chip). Kategori yang tampil hanya yang ada di data, urut jumlah lalu nama A–Z. |
| `q` | teks bebas | Pencarian tidak peka huruf besar-kecil pada judul dan ringkasan Artikel. |
| `sort` | `terbaru` \| `terlama` \| `judul` | Urutan daftar; `judul` memakai locale `id-ID`. Default `terbaru`. |

Bentuk kanonik: `?kategori=Pura,Tradisi&q=...&sort=judul`. Nilai default tidak ditulis ke URL
(`sort=terbaru`, `q` kosong, tanpa kategori) dan `sort` tak dikenal diabaikan. Saat halaman dibuka
dengan URL non-kanonik, Katalog menulis ulang dengan `replaceState`. Perubahan chip kategori dan
sort memakai `pushState`, sedangkan mengetik/menghapus pencarian memakai `replaceState` agar riwayat
tidak dipenuhi tiap ketikan; `popstate` memulihkan state. Kategori diurutkan A–Z di URL. Parameter
URL lain (mis. `area` untuk tiket #6) dipertahankan apa adanya.

`Katalog` menerima prop `adapterUrl` (`AdapterUrlState`: `baca()`, `tulis(search, { replace })`,
`langgan(listener)`) agar test bisa menginjeksi history palsu dan memutar back/forward; tanpa prop
itu dipakai `window.location.search` + `history` + `popstate`.

## Struktur

- `src/components/Katalog.tsx` — kerangka: Panel Navigasi + Panel Daftar + area peta; menerima
  `data`, slot `peta`, dan `adapterUrl` lewat props, sehingga test dan tiket lanjutan bisa menginjeksinya.
- `src/components/PanelNavigasi.tsx` — nav kiri: logo "Budaya" + item "Artikel" aktif.
- `src/components/PanelDaftar.tsx` — daftar kartu Artikel yang bisa digulir + empty state.
- `src/components/FilterKatalog.tsx` — chip kategori, pencarian, dan select sort (shadcn/ui).
- `src/components/PesanKosong.tsx` — empty state yang menjelaskan filter/pencarian + reset.
- `src/components/KartuArtikel.tsx` — kartu Artikel = tautan ke budayabali.com (tab baru).
- `src/components/AreaPeta.tsx` — placeholder area peta (diganti tiket peta/Area).
- `src/lib/artikel.ts` — logika murni: format tanggal `id-ID`, lokasi tampil, urutan terbaru,
  nada warna kategori.
- `src/lib/katalog.ts` — logika murni: daftar kategori, filter kategori+pencarian, sort.
- `src/lib/state-url.ts` — logika murni parse/serialisasi state URL kanonik.
- `src/lib/adapter-url.ts` — adapter URL/history browser (`baca`/`tulis`/`langgan`).
- `src/components/ui/*` — komponen shadcn/ui (`button`, `card`, `badge`, `input`, `select`,
  `scroll-area`, `sheet`, `separator`, `toggle-group`, `skeleton`) siap untuk tiket lanjutan.
- `src/test/` — setup Vitest + fixture. Test Katalog merender dengan fixture lewat props.

Tema "Lontar & Peta" (lihat `prototypes/worker-1/DESIGN-NOTES.md`) diterapkan sebagai token
Tailwind/shadcn di `src/index.css` (basalt, ivory, parchment, terra, segara, map-*).
