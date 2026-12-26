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
| `area` | kode Kemendagri, mis. `51.04.02.2007` | Kode Region yang dipilih sebagai Area aktif. Hanya satu Area; tanpa `area` berarti tidak ada Area. |
| `kategori` | `Pura,Tradisi` | Chip kategori terpilih (multi-pilih, OR antar chip). Kategori yang tampil hanya yang ada di data, urut jumlah lalu nama A–Z. |
| `q` | teks bebas | Pencarian tidak peka huruf besar-kecil pada judul dan ringkasan Artikel. |
| `sort` | `terbaru` \| `terlama` \| `judul` | Urutan daftar; `judul` memakai locale `id-ID`. Default `terbaru`. |

Bentuk kanonik: `?area=51.04.02.2007&kategori=Pura,Tradisi&q=...&sort=judul` (`area` lebih dulu,
lalu `kategori`, `q`, `sort`). Nilai default tidak ditulis ke URL (`area` kosong, `sort=terbaru`,
`q` kosong, tanpa kategori) dan `sort` tak dikenal diabaikan. Saat halaman dibuka dengan URL
non-kanonik, Katalog menulis ulang dengan `replaceState`. Perubahan Area, chip kategori, dan sort
memakai `pushState`, sedangkan mengetik/menghapus pencarian memakai `replaceState` agar riwayat
tidak dipenuhi tiap ketikan; `popstate` memulihkan state. Kategori diurutkan A–Z di URL.
Kode `area` yang bentuknya bukan kode Kemendagri valid (mis. `?area=abc`) diabaikan dan dibuang dari
URL kanonik. Kode berformat valid yang tidak dikenal datanya (mis. `?area=51.99.99.9999`) tetap
dianggap Area aktif: daftar kosong dengan empty state, nama Region jatuh ke kode, dan Area dapat
dihapus — tidak pernah membuat aplikasi gagal. Parameter URL lain dipertahankan apa adanya setelah
keempat parameter kanonik.

Status buka/tutup Panel Daftar **tidak** masuk URL: disimpan sebagai state lokal `Katalog`
(default terbuka) sehingga refresh selalu mengembalikan panel terbuka, sedangkan `area` tetap di URL.

`Katalog` menerima prop `adapterUrl` (`AdapterUrlState`: `baca()`, `tulis(search, { replace })`,
`langgan(listener)`) agar test bisa menginjeksi history palsu dan memutar back/forward; tanpa prop
itu dipakai `window.location.search` + `history` + `popstate`. Prop `adapterPeta` menerima komponen
(`AdapterPeta`) dengan props `{ area, namaArea, panelTerbuka, jumlahArtikelArea, onPilihRegion,
onHapusArea, onBukaPanel }`; test menginjeksi peta palsu lewat prop ini, sedangkan default-nya
`AreaPeta` (Leaflet). Prop `peta` (ReactNode) tetap didukung sebagai slot statis untuk kompatibilitas
(tanpa badge/bilah buka panel).

## Area dan Region

- Mengklik polygon Region di peta menjadikan Region itu Area aktif: polygon di-highlight terakota
  (`fill` + `stroke`) dan Panel Daftar langsung terfilter ke Artikel dengan
  `region.kode === area`. Hanya satu Area aktif; klik Region lain menggantikan, klik Region yang
  sama atau tombol "Hapus Area" menghapus Area (parameter `area` hilang dari URL).
- Area digabung dengan filter kategori, pencarian, dan sort (#4). Artikel tanpa `region` (termasuk
  "Bali (Umum)", `null`, atau luar Bali) hanya muncul saat tidak ada Area aktif. Saat Area aktif
  dan hasil kosong, empty state menjelaskan Area sebagai penyebab dan kontrol Area tetap tampil.
- Area tetap tersimpan saat Panel Daftar dibuka-tutup, berganti lewat klik Region lain, atau
  dihapus lewat tombol hapus / aksi empty state; `?area` tidak ikut berubah hanya karena panel
  ditutup atau dibuka.
- Nama Region untuk tampilan di-resolve dari data batas, bukan dari daftar Artikel: 4 digit awal
  kode desa menentukan file kabupaten (`51.04.02.2007` → `5104.geojson`), lalu nama diambil dari
  fitur `kode` tersebut. Resolusi ini berjalan di `Katalog` terpisah dari kesiapan Leaflet,
  sehingga nama Area tetap tampil walau peta belum selesai memuat; bila nama belum/tidak diketahui,
  kode Area ditampilkan sebagai fallback.
- `src/lib/area.ts` berisi logika murni validasi kode Area, ekstraksi kode kabupaten, pencarian
  nama Region di koleksi batas, dan loader nama Region; `filterArtikel` di `src/lib/katalog.ts`
  menerima `area`.

## Panel Daftar, Badge Area, dan empty state

- Tombol close `×` di header Panel Daftar (shadcn `Button`, `aria-label` "Tutup Panel Daftar")
  menutup panel. Saat Area aktif, polygon Area kehilangan highlight terakota (kembali ke style
  batas biasa) dan **Badge Area** muncul di centroid Region dengan teks "N artikel". Tanpa Area,
  panel tetap tersembunyi tetapi tidak ada badge. Panel tertutup tidak mengubah `?area`.
- `N` adalah jumlah Artikel yang lolos filter aktif (Area + kategori + pencarian; sort tidak
  memengaruhi), termasuk 0 → "0 artikel". Badge ikut berubah bila filter/Area berubah lewat URL
  (back/forward) saat panel tertutup.
- Badge Area adalah overlay Leaflet (`L.marker` + `L.divIcon` berisi tombol) di centroid geometri
  Region, sehingga tetap menempel saat peta digeser/di-zoom dan dapat diklik
  (`aria-label` "Badge Area: N artikel"). Klik badge atau tombol "Buka Panel Daftar" di peta
  membuka kembali Panel Daftar dan menampilkan highlight Area. Default produksi tetap `AreaPeta`.
- Centroid dihitung dari geometri batas wilayah (centroid luas poligon/multipolygon, lubang
  dikurangkan), bukan tengah bbox, lewat `src/lib/centroid.ts`.
- Empty state saat Area aktif + filter menghasilkan 0 Artikel menampilkan dua aksi:
  - **Atur Ulang Filter** — reset kategori, pencarian, dan sort ke default; Area tetap.
  - **Hapus Area & Lihat Semua** — menghapus Area **dan** mereset kategori/pencarian/sort agar
    seluruh Artikel kembali terlihat (dipilih karena label "Lihat Semua").
  Saat hanya filter (tanpa Area) yang membuat kosong, hanya "Atur Ulang Filter" yang tampil.
- Logika murni terkait ada di `src/lib/centroid.ts` (`centroidGeometri`,
  `centroidRegionDariKoleksi`) dan `src/lib/panel-daftar.ts` (`aksiAturUlangFilter`,
  `aksiHapusAreaLihatSemua`, `hitungJumlahBadgeArea`); perilaku utamanya diuji lewat render
  `Katalog` dengan adapter peta palsu (`src/components/KatalogPanel.test.tsx`).

## Peta & batas wilayah

- `src/components/AreaPeta.tsx` — panel peta; memuat `index.json` batas wilayah lalu merender
  `PetaBali` (Leaflet + tile OSM). Overlay Area aktif (Badge nama Region + Button "Hapus Area",
  shadcn/ui) tampil di atas panel, plus tombol "Buka Panel Daftar" saat Panel Daftar tertutup.
  Tidak ada pin/marker Artikel dan tidak ada gambar kotak/polygon bebas.
- `src/components/peta/PetaBali.tsx` — peta interaktif: `fitBounds` Bali, zoom (tombol shadcn/ui),
  memuat batas desa/kelurahan per kabupaten/kota berdasarkan bbox saat viewport berubah, serta
  membuat polygon Region dapat diklik (kursor pointer, `interactive: true`) dan memanggil
  `onPilihRegion`. Highlight Area aktif hanya tampil saat Panel Daftar terbuka dan diterapkan
  ulang saat `area`/status panel berubah, saat Area dipulihkan dari URL (kabupaten Area ikut
  dimuat walau belum masuk viewport), dan saat file kabupaten baru selesai dimuat belakangan.
  Saat panel tertutup, PetaBali menampilkan Badge Area di centroid Region (overlay Leaflet) dan
  memanggil `onBukaPanel` saat diklik.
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
  `data`, slot `peta`, `adapterPeta`, dan `adapterUrl` lewat props, serta menyimpan state lokal
  buka/tutup panel. Panel Daftar hanya dirender saat terbuka.
- `src/components/PanelNavigasi.tsx` — nav kiri: logo "Budaya" + item "Artikel" aktif.
- `src/components/PanelDaftar.tsx` — daftar kartu Artikel yang bisa digulir + empty state + tombol
  tutup panel.
- `src/components/FilterKatalog.tsx` — chip kategori, pencarian, dan select sort (shadcn/ui).
- `src/components/PesanKosong.tsx` — empty state yang menjelaskan filter/pencarian/Area + aksi
  "Atur Ulang Filter" dan (saat Area aktif) "Hapus Area & Lihat Semua".
- `src/components/KartuArtikel.tsx` — kartu Artikel = tautan ke budayabali.com (tab baru).
- `src/components/AreaPeta.tsx` — area peta (lihat "Peta & batas wilayah").
- `src/lib/artikel.ts` — logika murni: format tanggal `id-ID`, lokasi tampil, urutan terbaru,
  nada warna kategori.
- `src/lib/katalog.ts` — logika murni: daftar kategori, filter kategori+pencarian, sort.
- `src/lib/area.ts` — logika murni Area: validasi kode Kemendagri, kode kabupaten dari 4 digit
  awal, resolve nama Region dari data batas (`muatNamaRegion`).
- `src/lib/adapter-peta.ts` — kontrak adapter peta (`AdapterPeta`, `PropsPetaAdapter`,
  `RegionDipilih`). `PropsPetaAdapter` memuat `panelTerbuka`, `jumlahArtikelArea`, dan
  `onBukaPanel` di samping `area`, `namaArea`, `onPilihRegion`, `onHapusArea`.
- `src/lib/centroid.ts` — logika murni centroid geometri Region (poligon/multipolygon + lubang).
- `src/lib/panel-daftar.ts` — logika murni aksi empty state dan hitungan Badge Area.
- `src/lib/state-url.ts` — logika murni parse/serialisasi state URL kanonik.
- `src/lib/adapter-url.ts` — adapter URL/history browser (`baca`/`tulis`/`langgan`).
- `src/components/ui/*` — komponen shadcn/ui (`button`, `card`, `badge`, `input`, `select`,
  `scroll-area`, `sheet`, `separator`, `toggle-group`, `skeleton`) siap untuk tiket lanjutan.
- `src/test/` — setup Vitest + fixture + adapter palsu (`adapter-url-palsu`, `peta-palsu`,
  `fetch-batas`). `peta-palsu` melaporkan centroid tiap Region dan mensimulasikan highlight,
  Badge Area, serta tombol "Buka Panel Daftar". Test Katalog merender dengan fixture lewat props.

Tema "Lontar & Peta" (lihat `prototypes/worker-1/DESIGN-NOTES.md`) diterapkan sebagai token
Tailwind/shadcn di `src/index.css` (basalt, ivory, parchment, terra, segara, map-*).
