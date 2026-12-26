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
  "denganTitikLokasi": 525,
  "tanpaTitikLokasi": 555,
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
      "titikLokasi": { "lat": -8.5291115, "lng": 115.2970269 },
      "region": { "kode": "51.04.02.2007", "nama": "Bedulu" }
    }
  ]
}
```

- Field Artikel mengikuti nama kolom DB; `titikLokasi` dan `region` adalah field turunan
  (camelCase) yang diisi dari cache geocoding + titik-dalam-poligon saat ekspor.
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
## Peta & batas wilayah

- `src/components/AreaPeta.tsx` — panel peta; memuat `index.json` batas wilayah lalu merender
  `PetaBali` (Leaflet + tile OSM). Tidak ada pin/marker Artikel.
- `src/components/peta/PetaBali.tsx` — peta interaktif: `fitBounds` Bali, zoom (tombol shadcn/ui),
  dan memuat batas desa/kelurahan per kabupaten/kota berdasarkan bbox saat viewport berubah.
- `src/lib/batas-wilayah.ts` — tipe `index.json`, URL file batas, bbox.
- `public/batas-wilayah/` — data statis turunan HDX COD-AB Admin 4 (OCHA/BPS, CC BY 3.0 IGO):
  `index.json` + 9 file `<kodeKab>.geojson` (716 desa/kelurahan, disederhanakan 10% dengan
  mapshaper `keep-shapes`, 44–219 KB per file). Tiap fitur berproperti
  `{ kode, nama, kabupaten, kecamatan, kodeSumber }`; `kode` = kode Kemendagri resmi bertitik
  (hasil pencocokan nama+kecamatan+kabupaten dengan daftar kode Kemendagri 2025; `kodeSumber` =
  `adm4_srcid` HDX tanpa `ID`). Dimuat per kabupaten saat bbox kabupaten masuk viewport.
- Atribusi tampil di kontrol atribusi Leaflet (© OpenStreetMap contributors + OCHA/BPS
  CC BY 3.0 IGO) dan catatan footer panel peta.
- `src/data/artikel.json` diisi `titikLokasi`/`region` oleh `node src/cli.mjs export-web`
  memakai `data/geocoding/lokasi.json` + `public/batas-wilayah/`. Ekspor tidak memanggil jaringan.

## Struktur

- `src/components/Katalog.tsx` — kerangka: Panel Navigasi + Panel Daftar + area peta; menerima
  `data`, slot `peta`, dan `adapterUrl` lewat props, sehingga test dan tiket lanjutan bisa menginjeksinya.
- `src/components/PanelNavigasi.tsx` — nav kiri: logo "Budaya" + item "Artikel" aktif.
- `src/components/PanelDaftar.tsx` — daftar kartu Artikel yang bisa digulir + empty state.
- `src/components/FilterKatalog.tsx` — chip kategori, pencarian, dan select sort (shadcn/ui).
- `src/components/PesanKosong.tsx` — empty state yang menjelaskan filter/pencarian + reset.
- `src/components/KartuArtikel.tsx` — kartu Artikel = tautan ke budayabali.com (tab baru).
- `src/components/AreaPeta.tsx` — area peta (lihat "Peta & batas wilayah").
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
