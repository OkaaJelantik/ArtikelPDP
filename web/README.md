# Web Katalog ArtikelPDP

Katalog Artikel budaya Bali statis (Vite + React + TypeScript + Tailwind CSS v4 + shadcn/ui).
Data dimuat saat build dari `src/data/artikel.json`, hasil `node src/cli.mjs export-web` (ADR-0002).

## Perintah

```bash
# dari root repo
npm run export:web    # tulis ulang src/data/artikel.json dari data/artikel.db
npm run web:dev       # dev server Vite
npm run web:build     # typecheck + build ke web/dist
npm run web:preview   # sajikan hasil build (http://localhost:4173) untuk cek statis
npm run web:test      # Vitest (jsdom, @testing-library/react)
npm run typecheck

# atau langsung di web/
npm run dev
npm run build
npm run preview
npm run test
npm run typecheck
```

Build tidak memanggil jaringan: font `Inter` dan `Source Serif 4` dibundel dari
`@fontsource-variable/*`, data berasal dari file statis yang di-commit.

## Deploy Vercel

`vercel.json` di root repo menjalankan `npm --prefix web ci --include=dev` lalu
`npm --prefix web run build` dan menyajikan `web/dist` sebagai situs statis
(`framework: null`). Root Directory proyek = root repo; `web/` tidak perlu dijadikan
Root Directory terpisah. `.vercelignore` tidak mengunggah `data/`, `src/`, `scripts/`,
`test/`, `docs/`, `prototypes/`, atau `node_modules/`. Tidak ada database hosted,
environment variable runtime, rewrite SPA, atau cron; setiap push ke `main` memicu
redeploy setelah crawl → `export-web` lokal di-commit. Alur lengkap dan verifikasi ada
di [`../README.md`](../README.md) bagian "Publikasi ke Vercel".

## Kontrak data

`src/data/artikel.json` (bentuk tetap, lihat `src/types.ts`):

```jsonc
{
  "dibuat": "2026-12-26T13:27:00.000Z",
  "diperbarui": "2026-12-08T05:19:58.000Z",
  "totalArtikel": 1080,
  "denganTitikLokasi": 525,
  "tanpaTitikLokasi": 555,
  "artikel": [
    {
      "id": 781,
      "kategori": "Kisah",
      "judul": "…",
      "ringkasan": "…",
      "penulis": "…",
      "tanggal": "2026-08-18",
      "lokasi": "Bedulu, Gianyar",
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
- Kontrak null/"Bali (Umum)"/luar Bali ditegakkan oleh `export-web` sendiri (memakai
  `infoLokasi`), bukan hanya status cache: nilai `umum` atau `luar` selalu menghasilkan
  `titikLokasi: null` dan `region: null`; `spesifik`/`kabupaten` boleh punya titik bila
  cache berstatus `ok`. Tanpa `titikLokasi` selalu `region: null`.
- Hanya Artikel `status = 'publish'` yang diekspor, urut tanggal terbaru lalu `id` terbesar.
- `denganTitikLokasi`/`tanpaTitikLokasi` dihitung dari field `titikLokasi`.
- `diperbarui` (opsional, ISO 8601 UTC) adalah waktu database Artikel terakhir diperbarui:
  `export-web` mengambil timestamp `artikel.diperbarui` terbaru di tabel `artikel` (string UTC
  SQLite seperti `2026-12-08 05:19:58` dikonversi menjadi `2026-12-08T05:19:58.000Z`), dan jatuh
  ke nilai `dibuat` bila tidak ada timestamp yang valid. `dibuat` tetap waktu ekspor JSON
  dijalankan. Tidak ada field `diperbarui` per Artikel dan kontrak Artikel lain tidak berubah.

## State & URL Katalog

State Katalog disimpan di query string agar tautan bisa dibagikan dan refresh/back/forward bekerja:

| Parameter | Nilai | Arti |
| --- | --- | --- |
| `area` | kode Kemendagri, mis. `51.04.02.2007` (desa), `51.04.02` (kecamatan), `51.04` (kabupaten) | Kode wilayah yang dipilih sebagai Area aktif pada Level Area tertentu. Hanya satu Area; tanpa `area` berarti tidak ada Area. |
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
(`AdapterPeta`) dengan props `{ area, namaArea, panelTerbuka, jumlahArtikelArea,
jumlahArtikelPerRegion, sinyalTampilkanSemuaBali, onPilihRegion, onHapusArea, onBukaPanel,
tampilan }`; `jumlahArtikelPerRegion` adalah map `kode Region → jumlah Artikel` yang cocok dengan
filter kategori + pencarian aktif tanpa memfilter Area (dipakai Label Region saat hover; Region
tanpa Artikel cocok tidak ada di map). `sinyalTampilkanSemuaBali` adalah angka yang dinaikkan
`Katalog` setiap `Escape` meminta peta kembali ke seluruh Bali; `PetaBali` memanggil `fitBounds`
Bali saat nilainya berubah (nilai awal saat mount diabaikan). Test menginjeksi peta palsu lewat
prop ini, sedangkan default-nya `AreaPeta` (Leaflet). Tidak ada prop slot peta statis terpisah;
adapter peta adalah satu-satunya seam.

## Tata letak responsif & seam viewport

- Breakpoint memakai `lg` Tailwind (64rem = 1024px): viewport < 64rem disebut **sempit** (ponsel).
  `Katalog` menerima prop `adapterViewport` (`AdapterViewport`: `sempit()`, `langgan(listener)`)
  dari `src/lib/adapter-viewport.ts`; default-nya `adapterViewportBrowser()` yang memakai
  `window.matchMedia('(max-width: 1023.98px)')`. `useSempit(adapter)` berlangganan perubahan
  (rotasi/ubah ukuran jendela). Test menginjeksi `buatAdapterViewport(...)` dari
  `src/test/adapter-viewport-palsu.ts`; di jsdom tanpa matchMedia default-nya desktop sehingga
  test lama tetap menguji tata letak desktop. `adapterViewport` juga diteruskan ke adapter peta
  sebagai `tampilan: 'sempit' | 'lebar'`.
- **Sempit**: `PanelNavigasi` menjadi top bar ringkas (48px + safe-area atas) berisi emblem/judul
  "Katalog Budaya Bali" dan item "Artikel" aktif; akar Katalog memakai kolom `h-dvh` dengan peta
  di atas (`AreaPeta` tidak lagi `hidden lg:block`) dan Panel Daftar sebagai **bottom sheet**
  shadcn `Sheet` (`side="bottom"`, `modal={false}`, `showOverlay={false}`), default terbuka.
  Sheet bukan modal: peta di atasnya tetap terlihat dan bisa di-tap/di-zoom saat sheet terbuka;
  interaksi di luar sheet tidak menutupnya (tutup lewat tombol `aria-label` "Tutup Panel Daftar"
  di header Panel Daftar, atau Escape). Saat sheet terbuka, `Escape` hanya menutup sheet dan
  **Area** tetap aktif; saat sheet sudah tertutup, `Escape` melepas **Area** dan mengembalikan
  peta ke seluruh Bali seperti di desktop. Tinggi sheet dan ruang yang disisihkan peta sama-sama
  memakai variabel CSS `--tinggi-sheet-ponsel` (62dvh, maks 560px) sehingga atlas Bali dan atribusi
  Leaflet tetap di area peta yang terlihat; saat panel tertutup peta menyisihkan ruang untuk bilah
  bawah (`--tinggi-bilah-buka`).
- **Sempit, panel tertutup**: Badge Area tetap overlay Leaflet di centroid Region (nantinya ikut
  filter aktif, termasuk 0) dan bilah bawah "Buka Panel Daftar" (shadcn `Button`, `aria-label`
  "Buka Panel Daftar") selalu tampil; mengetuk salah satunya membuka sheet dan menampilkan highlight
  Area lagi. Tanpa Area, menutup sheet tidak menampilkan badge, bilah buka panel tetap ada. Area
  tetap tersimpan di URL karena buka/tutup panel hanya state lokal.
- Panel Daftar memakai prop `varian="lembar"` di sheet (lebar penuh, tanpa border kanan, gagang
  seret dekoratif) dan `FilterKatalog` varian `lembar` menampilkan chip kategori sebagai rel gulir
  horizontal satu baris; di desktop chip tetap membungkus. `PanelDaftar`/`FilterKatalog` tidak
  mengubah state & URL Katalog.
- **Sentuhan**: di sempit, `PetaBali` memakai renderer kanvas Leaflet dengan `tolerance` 8px dan
  melonggarkan `clickTolerance` drag menjadi 8px agar tap jari yang bergeser sedikit tetap memilih
  Region (bukan dianggap geser peta); klik/tap dibatalkan saat peta benar-benar digeser. Klik/tap
  Region lain menggantikan Area, tap Region yang sama atau "Hapus Area" menghapusnya. Tidak ada
  Titik Lokasi Artikel yang digambar, kotak bebas, atau perubahan teks atribusi OSM/OCHA.
- **Z-index**: `AreaPeta` memakai `isolate` sehingga pane/kontrol Leaflet (z-index internal) tidak
  bisa menimpa sheet (`z-50`); bilah "Buka Panel Daftar" di ponsel `z-[1100]`. Atribusi di ponsel
  hanya lewat kontrol atribusi Leaflet (© OpenStreetMap + OCHA/BPS CC BY 3.0 IGO); catatan footer
  peta yang menduplikasi atribusi hanya tampil di desktop. `index.html` memakai
  `viewport-fit=cover` agar padding `env(safe-area-inset-*)` bekerja.
- **Desktop** (≥ 64rem): tidak ada sheet; Panel Navigasi tetap panel kiri 56px (`w-14`) dalam
  keadaan collapsed ikon-saja (tanpa label teks, tidak bisa di-extend), Panel Daftar inline di
  kiri peta, dan perilaku #3–#7
  tidak berubah. Saat viewport berubah, `Katalog` berpindah
  tata letak tanpa kehilangan state Area/filter/panel.
- **Warna Panel Navigasi**: panel kiri desktop dan top bar ponsel memakai latar `ivory`
  (`#FAF8F4`) senada Panel Daftar, bukan hijau laut `segara`. Teks memakai `basalt` (`#1C1917`)
  dan teks sekunder `ink-muted` (`#5E574F`). Emblem dan ikon "Artikel" aktif memakai aksen terakota
  `terra` (`#B44B2A`) dengan ikon putih `#FFFFFF`; item "Artikel" aktif berlatar `parchment`
  (`#F2EDE4`) dengan ikon `terra` dan ring `#8A8178`; nama emblem/item tersedia lewat `title`
  dan `aria-label`, dan cincin fokus memakai `terra`. Semua warna berasal dari token
  `sidebar-*` di `src/index.css` sehingga Panel Daftar, peta, dan komponen lain tidak berubah;
  kontrasnya diuji di `src/lib/tema-navigasi.test.ts`.

## Last Updated di Baris Chip Peta

- `Last Updated` tampil sebagai chip tersendiri (`LastUpdatedChip`, pill putih ber-ring, satu
  baris horizontal) di dalam baris chip overlay peta (`data-slot="baris-chip"`) bersama chip
  level Area, chip Area aktif, tombol Hapus Area, dan chip jumlah desa/kelurahan. Semua chip
  memakai tinggi, padding, radius pill, dan tipografi `11px` yang sama serta disusun
  horizontal dengan `flex-wrap` di kiri atas peta (tidak bertumpuk vertikal).
  Chip berisi label teks `Last Updated` beserta elemen `<time dateTime>` timestamp
  `DataWeb.diperbarui`; bila `diperbarui` absen/tidak valid, UI jatuh ke `dibuat`, dan bila
  keduanya tidak valid chip tidak dirender sama sekali.
- Timestamp diformat murni di klien dengan `Intl.DateTimeFormat('id-ID', …)` (tanggal + jam) di
  zona waktu Bali `Asia/Makassar` (WITA), mis. `2026-12-08T05:19:58.000Z` menjadi
  `8 Des 2026, 13.19`. Tidak ada panggilan jaringan atau database saat runtime; nilainya berasal
  dari data statis yang di-commit. Logika murninya ada di `src/lib/last-updated.ts`
  (`pilihWaktuLastUpdated`, `formatWaktuLastUpdated`) dan diuji di `src/lib/last-updated.test.ts`.
- Label tampil di desktop maupun ponsel di baris chip peta, tetap terlihat tanpa membuka Panel
  Daftar dan saat Panel Daftar ditutup. Teks label selalu terlihat, bukan hanya `title`.
  `Katalog` meneruskan `diperbarui`/`dibuat` dari `data` lewat `PropsPetaAdapter` ke `AreaPeta`.

## Area dan Region

- Mengklik polygon Region di peta menjadikan Region itu Area aktif: polygon di-highlight terakota
  (`fill` + `stroke`) dan Panel Daftar langsung terfilter ke Artikel dengan
  `region.kode === area`. Hanya satu Area aktif; klik Region lain menggantikan, klik Region yang
  sama atau tombol "Hapus Area" menghapus Area (parameter `area` hilang dari URL).
- Setiap klik/tap Region memusatkan peta ke centroid luas Region itu dengan animasi. Saat Region
  dipilih menjadi Area atau menggantikan Area lain, peta sekaligus zoom in ringan dalam satu
  animasi: naik maksimal 2 level dari zoom saat ini, dibatasi ceiling zoom 12, tidak pernah zoom
  out, dan tidak berubah bila zoom saat ini sudah di atas ceiling. Klik Region aktif untuk
  men-deselect Area tetap memusatkan peta tetapi tidak mengubah zoom. Centroid dihitung dari
  geometri batas kabupaten yang sudah dimuat, bukan tengah bbox; di ponsel saat bottom sheet Panel
  Daftar terbuka, pusat mengacu pada area peta yang terlihat di atas sheet. Aturan target zoom ada
  di fungsi murni `src/lib/zoom-region.ts` (`targetZoomKlikRegion`). Pemilihan/penggantian/
  penghapusan Area, Badge Area, tombol "Semua Bali", dan state URL tidak berubah.
- Area digabung dengan filter kategori, pencarian, dan sort (#4). Artikel tanpa `region` (termasuk
  "Bali (Umum)", `null`, atau luar Bali) hanya muncul saat tidak ada Area aktif. Saat Area aktif
  dan hasil kosong, empty state menjelaskan Area sebagai penyebab dan kontrol Area tetap tampil.
- Area tetap tersimpan saat Panel Daftar dibuka-tutup, berganti lewat klik Region lain, atau
  dihapus lewat tombol hapus / aksi empty state; `?area` tidak ikut berubah hanya karena panel
  ditutup atau dibuka.
- Menekan `Escape` (di desktop, atau di ponsel saat sheet Panel Daftar tertutup) melepas Area
  aktif lewat jalur yang sama dengan "Hapus Area": hanya parameter `area` yang hilang dari URL
  (kategori/pencarian/sort/parameter lain dipertahankan), highlight Area dan Badge Area hilang,
  dan peta diminta kembali ke tampilan seluruh Bali lewat sinyal `sinyalTampilkanSemuaBali` (sama
  seperti tombol "Semua Bali", juga saat tidak ada Area). Shortcut diabaikan saat fokus berada di
  input/pencarian/textarea/select/contenteditable.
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
- Badge Area adalah overlay Leaflet (`L.marker` + `L.divIcon`) di centroid geometri Region; isinya
  komponen shadcn/ui `Button` yang dirender ke elemen wadah lewat `createRoot` (bukan membuat
  `<button>` dengan string kelas), sehingga tetap menempel saat peta digeser/di-zoom dan dapat
  diklik (`aria-label` "Badge Area: N artikel"). Klik badge atau tombol "Buka Panel Daftar" di peta
  membuka kembali Panel Daftar dan menampilkan highlight Area. Default produksi tetap `AreaPeta`.
- Header Panel Daftar menampilkan jumlah Artikel hasil filter yang sedang tampil (`artikel.length`)
  dan jumlah `Bali (Umum)` di antara hasil itu (keduanya dari daftar yang sama, bukan total tanpa
  filter).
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

## Level Area (desa/kecamatan/kabupaten)

- Chip level (`role="group"` "Level Area": **Desa**, **Kecamatan**, **Kabupaten**) tampil di overlay
  kiri atas peta (`AreaPeta`/`PetaBali`) dan meneruskan `levelArea`/`onLevelChange` lewat
  `PropsPetaAdapter`. Saat Area aktif, level diturunkan dari panjang kode `area` di URL.
- Mengklik polygon Region pada level Desa memilih Region itu; pada level Kecamatan memilih
  kecamatan pemilik polygon (`51.04.02`); pada level Kabupaten memilih kabupaten/kota (`51.04`).
  `filterArtikel` meloloskan semua Artikel yang `region.kode`-nya sama dengan Area atau berawalan
  `area + "."`; highlight polygon dan centroid Badge Area memakai cakupan gabungan yang sama.
- Hover pada level Kecamatan/Kabupaten memakai cakupan yang sama: seluruh polygon desa di bawah
  kecamatan/kabupaten yang di-hover ikut ter-highlight, dan Label Region menampilkan nama
  kecamatan/kabupaten serta total Artikel di cakupan itu (`jumlahArtikelDalamCakupan`); level
  Desa tetap menyorot satu desa.
- Mengganti chip level saat Area aktif memperluas Area ke leluhurnya (desa → kecamatan →
  kabupaten) dengan kode dipotong; mempersempit ke level yang tidak bisa diturunkan dari kode
  saat ini akan menghapus Area agar pengguna memilih wilayah baru di peta.
- Nama Area level kecamatan diambil dari properti `kecamatan` fitur batas, level kabupaten dari
  `kabupaten`/index; logika murninya ada di `src/lib/area.ts` (`LevelArea`, `levelDariKodeArea`,
  `kodeAreaPadaLevel`, `areaMencakupKode`, `pilihWilayahDariProperti`).

## Peta & batas wilayah

- `src/components/AreaPeta.tsx` — panel peta; memuat `index.json` batas wilayah lalu merender
  `PetaBali` (Leaflet + tile OSM). Overlay Area aktif (Badge nama Region + Button "Hapus Area",
  shadcn/ui) tampil di atas peta. Di desktop, tombol "Buka Panel Daftar" tampil di kiri atas saat
  Panel Daftar tertutup; di ponsel buka panel memakai bilah bawah milik `Katalog`. Catatan footer
  atribusi (`AtribusiPeta`) hanya tampil di desktop (ponsel memakai kontrol atribusi Leaflet).
  Tidak ada Titik Lokasi Artikel yang digambar dan tidak ada gambar kotak/polygon bebas.
- `src/components/peta/PetaBali.tsx` — peta interaktif: `fitBounds` Bali, zoom (tombol shadcn/ui),
  memuat batas desa/kelurahan per kabupaten/kota berdasarkan bbox saat viewport berubah, serta
  membuat polygon Region dapat diklik/di-tap (kursor pointer, `interactive: true`, renderer kanvas
  dengan toleransi sentuh di layar sempit) dan memanggil
  `onPilihRegion`. Highlight Area aktif hanya tampil saat Panel Daftar terbuka dan diterapkan
  ulang saat `area`/status panel berubah, saat Area dipulihkan dari URL (kabupaten Area ikut
  dimuat walau belum masuk viewport), dan saat file kabupaten baru selesai dimuat belakangan.
  Saat panel tertutup, PetaBali menampilkan Badge Area di centroid Region (overlay Leaflet) dan
  memanggil `onBukaPanel` saat diklik. Handler `click` tiap polygon Region memanggil
  `pusatkanKeRegion`: menghitung centroid luas Region lewat `centroidRegionDariKoleksi`, lalu
  `flyTo` beranimasi ke centroid pada zoom target `targetZoomKlikRegion` saat Region dipilih/
  diganti menjadi Area, atau `panTo` beranimasi pada zoom yang sama saat Region aktif diklik untuk
  melepas Area. Di ponsel, padding `main` di `Katalog` sudah menyisihkan ruang bottom sheet
  sehingga pusat wadah peta adalah pusat area peta yang terlihat di atas sheet. Perubahan prop
  `sinyalTampilkanSemuaBali` (dari `Katalog` saat `Escape`) memanggil `tampilkanSeluruhBali`
  dengan `fitBounds` Bali yang sama seperti tombol "Semua Bali".
- **Hover Region & Label Region**: `PetaBali` memasang `mouseover`/`mousemove`/`mouseout` pada
  tiap polygon Region untuk memperbarui cakupan hover sesuai level Area aktif (desa/kecamatan/
  kabupaten) + koordinat kursor relatif wadah peta.
  Hanya pointer mouse yang memicu hover: pointer sentuh/pen dan mouse event kompatibilitas
  setelah tap diabaikan, sehingga tap pemilihan Region tidak terganggu. Highlight hanya berlaku
  pada Region dalam cakupan yang di-hover dan memakai `gayaRegion` murni dari
  `src/lib/gaya-region.ts`
  (`normal`, `hover`, `area-aktif`): Area aktif menang atas hover saat Panel Daftar terbuka,
  sedangkan saat panel tertutup Area aktif memakai gaya normal tetapi hover tetap tampil. Hover
  dan Label Region dibersihkan saat kursor keluar Region/peta, peta digeser/di-zoom (`movestart`/
  `zoomstart`), Panel Daftar dibuka/ditutup, level Area diganti, atau lapisan kabupaten dimuat
  ulang. Label Region menampilkan nama wilayah dan jumlah Artikel di cakupan itu sesuai filter
  kategori + pencarian aktif (`jumlahArtikelDalamCakupan(jumlahArtikelPerRegion, hover.kode)`,
  sehingga cakupan kosong tampil `0 Artikel`); Area aktif
  tidak memfilter angka preview, dan angka yang sedang tampil ikut berubah saat filter berubah.
- `src/components/LabelRegion.tsx` — komponen React presentasional reusable untuk **Label Region**
  (props `nama`, `jumlahArtikel`, `posisi`): menampilkan nama Region sebagai baris utama serta
  `N Artikel` sebagai baris sekunder, diposisikan absolut dari koordinat kursor relatif wadah peta
  (`role="tooltip"`, `pointer-events-none`) di dalam `PetaBali` — bukan `bindTooltip`/`L.tooltip`
  dan bukan string HTML. Hanya satu Label Region tampil untuk Region yang sedang di-hover, termasuk
  saat meng-hover Area aktif.
- `src/lib/gaya-region.ts` — fungsi murni `gayaRegion({ kode, kodeHover, area, panelTerbuka })`
  penentu gaya Region (`normal`, `hover`, `area-aktif`) beserta konstanta warnanya; diuji tanpa
  Leaflet di `src/lib/gaya-region.test.ts`.
- `src/lib/batas-wilayah.ts` — tipe `index.json`, URL file batas, bbox, konstanta atribusi
  (`ATRIBUSI_BATAS`/`ATRIBUSI_OSM`) + helper HTML tautan untuk kontrol atribusi Leaflet.
- `src/components/AtribusiPeta.tsx` — catatan atribusi footer panel peta (OCHA/BPS CC BY 3.0 IGO
  dan © OpenStreetMap contributors, ber-tautan), diuji tanpa Leaflet.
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
  `data`, `adapterPeta`, `adapterUrl`, dan `adapterViewport` lewat props, serta
  menyimpan state lokal buka/tutup panel. Di sempit merender top bar, peta, bilah "Buka Panel
  Daftar", dan Sheet non-modal; di desktop merender panel samping. Panel Daftar hanya dirender
  saat terbuka.
- `src/components/PanelNavigasi.tsx` — nav kiri desktop collapsed ikon-saja selebar 56px (logo
  dan item "Artikel" aktif tanpa teks terlihat; nama lewat `aria-label`/`title`) atau top bar
  ringkas ponsel (judul "Katalog Budaya Bali" + item "Artikel" aktif); memakai token
  `sidebar-*` berlatar `ivory` senada Panel Daftar.
- `src/lib/last-updated.ts` — logika murni label Last Updated: memilih `diperbarui` lalu fallback
  `dibuat`, memformat `id-ID` di `Asia/Makassar` ke `{ iso, teks }`, null bila tidak valid.
- `src/lib/tema-navigasi.test.ts` — pemeriksaan rasio kontras WCAG AA token `sidebar-*` terhadap
  latar `ivory` (teks, item aktif, emblem, separator, cincin fokus) dan palet Panel Daftar.
- `src/components/PanelDaftar.tsx` — daftar kartu Artikel yang bisa digulir + empty state + tombol
  tutup panel; varian `samping` (desktop) atau `lembar` (isi bottom sheet ponsel).
- `src/components/FilterKatalog.tsx` — dropdown kategori multi-pilih dengan checkbox
  (`ui/dropdown-menu`), pencarian, dan select sort (shadcn/ui); varian `lembar` menyesuaikan
  padding di bottom sheet ponsel.
- `src/components/LastUpdatedChip.tsx` — chip tersendiri `Last Updated` + `<time dateTime>` bergaya
  pill horizontal, dirender di baris chip `AreaPeta`.
- `src/components/PesanKosong.tsx` — empty state yang menjelaskan filter/pencarian/Area + aksi
  "Atur Ulang Filter" dan (saat Area aktif) "Hapus Area & Lihat Semua".
- `src/components/KartuArtikel.tsx` — kartu Artikel = tautan ke budayabali.com (tab baru).
- `src/components/AreaPeta.tsx` — area peta (lihat "Peta & batas wilayah").
- `src/lib/artikel.ts` — logika murni: format tanggal `id-ID`, lokasi tampil, urutan terbaru,
  nada warna kategori.
- `src/lib/katalog.ts` — logika murni: daftar kategori, filter kategori+pencarian, sort,
  `hitungArtikelPerRegion` (jumlah Artikel per kode Region sesuai filter kategori + pencarian,
  mengabaikan Area aktif dan Artikel tanpa Region), dan `jumlahArtikelDalamCakupan` (total
  Artikel untuk cakupan desa/kecamatan/kabupaten).
- `src/lib/area.ts` — logika murni Area: validasi kode Kemendagri, kode kabupaten dari 4 digit
  awal, resolve nama Region dari data batas (`muatNamaRegion`).
- `src/lib/adapter-peta.ts` — kontrak adapter peta (`AdapterPeta`, `PropsPetaAdapter`,
  `RegionDipilih` yang merupakan alias `Region` dari `src/types.ts`). `PropsPetaAdapter` memuat
  `panelTerbuka`, `jumlahArtikelArea`, `jumlahArtikelPerRegion`, `sinyalTampilkanSemuaBali`, dan
  `onBukaPanel` di samping `area`, `namaArea`, `onPilihRegion`, `onHapusArea`.
- `src/lib/centroid.ts` — logika murni centroid geometri Region (poligon/multipolygon + lubang).
- `src/lib/zoom-region.ts` — logika murni target zoom saat klik Region (`targetZoomKlikRegion`,
  ceiling `CEILING_ZOOM_KLIK_REGION = 12`): naik maksimal 2 level, dibatasi ceiling, tidak pernah
  zoom out.
- `src/lib/gaya-region.ts` — logika murni gaya Region (normal/hover/Area aktif, prioritas hover
  dan status panel) + komponen `src/components/LabelRegion.tsx` untuk Label Region yang mengikuti
  kursor di peta.
- `src/lib/panel-daftar.ts` — logika murni aksi empty state dan hitungan Badge Area.
- `src/lib/state-url.ts` — logika murni parse/serialisasi state URL kanonik.
- `src/lib/adapter-url.ts` — adapter URL/history browser (`baca`/`tulis`/`langgan`).
- `src/lib/adapter-viewport.ts` — seam viewport: `AdapterViewport`, `adapterViewportBrowser`
  (matchMedia), `useSempit`.
- `src/components/ui/*` — komponen shadcn/ui (`button`, `card`, `badge`, `input`, `select`,
  `scroll-area`, `sheet`, `separator`, `toggle-group`, `skeleton`). `sheet.tsx` ditambah prop
  `showOverlay` agar bottom sheet ponsel bisa non-modal tanpa lapisan penghalang.
- `src/test/` — setup Vitest + fixture + adapter palsu (`adapter-url-palsu`, `peta-palsu`,
  `adapter-viewport-palsu`, `fetch-batas`). `peta-palsu` melaporkan centroid tiap Region dan
  mensimulasikan highlight, Badge Area, sinyal `sinyalTampilkanSemuaBali`
  (`data-sinyal-tampilkan-semua-bali`), serta tombol "Buka Panel Daftar" (disembunyikan saat
  `tampilan === 'sempit'` karena bilahnya milik Katalog). Test Katalog merender dengan fixture
  lewat props; `src/components/KatalogResponsif.test.tsx` menguji layout ponsel, sheet, badge,
  tap Region, filter/empty state, dan seam viewport; `src/components/KatalogEscape.test.tsx`
  menguji perilaku `Escape` (pelepasan Area, sinyal reset peta, kontrol input, dan sheet ponsel).

Tema "Lontar & Peta" (lihat `prototypes/worker-1/DESIGN-NOTES.md`) diterapkan sebagai token
Tailwind/shadcn di `src/index.css` (basalt, ivory, parchment, terra, terra-light, segara,
segara-dark, map-*); Panel Navigasi memetakan token `sidebar-*` ke palet senada Panel Daftar
(latar `ivory`).
