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
  `data` dan slot `peta` lewat props, sehingga test dan tiket lanjutan bisa menginjeksinya.
- `src/components/PanelNavigasi.tsx` — nav kiri: logo "Budaya" + item "Artikel" aktif.
- `src/components/PanelDaftar.tsx` — daftar kartu Artikel yang bisa digulir.
- `src/components/KartuArtikel.tsx` — kartu Artikel = tautan ke budayabali.com (tab baru).
- `src/components/AreaPeta.tsx` — area peta (lihat "Peta & batas wilayah").
- `src/lib/artikel.ts` — logika murni: format tanggal `id-ID`, lokasi tampil, urutan terbaru,
  nada warna kategori.
- `src/components/ui/*` — komponen shadcn/ui (`button`, `card`, `badge`, `input`, `select`,
  `scroll-area`, `sheet`, `separator`, `toggle-group`, `skeleton`) siap untuk tiket lanjutan.
- `src/test/` — setup Vitest + fixture. Test Katalog merender dengan fixture lewat props.

Tema "Lontar & Peta" (lihat `prototypes/worker-1/DESIGN-NOTES.md`) diterapkan sebagai token
Tailwind/shadcn di `src/index.css` (basalt, ivory, parchment, terra, segara, map-*).
