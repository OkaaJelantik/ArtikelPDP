# Riset Sumber Data Batas Wilayah Administratif Bali (Kabupaten/Kota, Kecamatan, Desa/Kelurahan)

Tanggal akses/verifikasi: **26 Desember 2026** (WITA). Semua URL dan angka di bawah adalah hasil pengecekan langsung dari mesin ini kecuali bagian yang ditandai **[belum terverifikasi]**.

Kebutuhan: penggantian area gambar bebas dengan pemilihan region berdasarkan batas wilayah, untuk peta Leaflet/MapLibre pada katalog Artikel budaya Bali (data artikel hanya punya teks `lokasi`, mis. "Tamblingan, Buleleng", "Ubud, Gianyar", "Denpasar", "Bali (Umum)").

---

## Ringkasan temuan

1. **Ina-Geoportal (BIG) adalah sumber paling resmi secara nominal, tetapi tidak bisa diunduh anonim.** Dataset `ADMINISTRASI_AR_DESAKEL` (batas desa/kelurahan, edisi 2022/revisi 27 Des 2022; ada juga edisi September 2023) memang ada di katalog Ina-Geoportal, tetapi halamannya menolak akses non-browser (HTTP 403) dan endpoint unduhnya (`/api-inageo/unduh`) mengembalikan `403 {"message":"No token provided!"}` — artinya **wajib login/akun**. Lisensinya menurut sumber sekunder adalah **penggunaan non-komersial dengan mencantumkan BIG**; halaman S&K resmi BIG tidak berhasil dibuka dari sini **[perlu diverifikasi ulang di portal]**.
2. **Layanan ArcGIS REST BIG tidak lengkap untuk level di bawah kabupaten/kota.** Layanan `BATASWILAYAH/BATAS_WILAYAH` punya layer poligon kab/kota (layer 13, Bali = **9** fitur, terverifikasi), tetapi layer poligon kecamatan (layer 14) hanya berisi **66 fitur nasional (Sulawesi Tenggara, 0 di Bali)**, layer "desa/kelurahan" (layer 15) bertipe **polyline**, bukan poligon. Layanan `DISIGT/Batas_Adm_Bali2` hanya punya 4 kabupaten (Badung, Gianyar, Bangli, Tabanan). Layanan `DISIGT/BatasWilayah` hanya berisi kab/kota.
3. **Temuan terbaik untuk level desa/kelurahan saat ini: HDX COD-AB Indonesia.** Dataset OCHA/BPS ini menyediakan Admin 0–4 lengkap, termasuk **GeoJSON zip** (375,9 MB) dan SHP zip (465,9 MB). Hasil pengukuran langsung pada arsip GeoJSON: di dalam Bali ada **9 kab/kota, 57 kecamatan, dan 716 desa/kelurahan** (`adm1_name":"Bali"`). Lisensi: **CC BY 3.0 IGO** (per metadata HDX). Ekstraksi 716 fitur Bali dari file `idn_admin4.geojson` berukuran sekitar **14,1 MB** mentah.
4. **OSM juga lengkap dan aktual untuk Bali:** relasi provinsi `1615621` (admin_level 4), lalu di dalam Bali terhitung **9** relasi admin_level 5 (kab/kota), **57** admin_level 6 (kecamatan), dan **716** admin_level 7 (desa/kelurahan). Lisensi **ODbL**. OSM dapat diambil lewat Overpass atau Geofabrik; catatan: nama/kelengkapan batas desa perlu diuji kualitas geometri/penamaannya.
5. **Alternatif lain:** GADM 4.1 punya level 4 (Bali 712 fitur: 669 desa + 43 kelurahan; 59 kecamatan — beda dari 57), tetapi lisensinya **hanya non-komersial** dan melarang redistribusi/komersial tanpa izin. geoBoundaries hanya sampai ADM2 (tidak ada desa). WFS Kemendagri (`map.kemendagri.go.id`) saat ini hanya punya **44 fitur desa untuk Bali (semuanya Buleleng)** dari 1.419 fitur nasional — belum bisa dipakai. Portal BPS tidak dapat diakses dari lingkungan ini.

---

## Perbandingan sumber

| Sumber | Level tersedia untuk Bali | Kelengkapan Bali (terverifikasi) | Format unduhan | Lisensi | URL |
|---|---|---|---|---|---|
| **Ina-Geoportal / BIG** (`ADMINISTRASI_AR_DESAKEL`) | Kab/kota, kecamatan, desa/kelurahan (klaim katalog) | Tidak dapat diverifikasi isi file; unduhan butuh login/token | Geodatabase/SHP (menurut deskripsi; **belum terverifikasi**) | Non-komersial + atribusi BIG (sumber sekunder); S&K resmi **[belum terverifikasi]** | [dataset](https://tanahair.indonesia.go.id/sdi/dataset/administrasi_ar_desakel), [edisi 2023](https://tanahair.indonesia.go.id/sdi/dataset/administrasi_ar_desakel1) |
| **BIG ArcGIS REST** `BATASWILAYAH/BATAS_WILAYAH` | Kab/kota (layer 13), kecamatan (layer 14), desa/kelurahan berupa polyline (layer 15) | Kab/kota: **9/9** Bali. Kecamatan: **0/57** Bali (hanya 66 nasional). Desa: garis batas, bukan poligon | Query REST → JSON/GeoJSON (`f=geojson`) | Sama dengan data BIG (atribusi, non-komersial; **[belum terverifikasi]**) | [layers](https://geoservices.big.go.id/rbi/rest/services/BATASWILAYAH/BATAS_WILAYAH/MapServer/layers?f=pjson), [layer 13 query Bali](https://geoservices.big.go.id/rbi/rest/services/BATASWILAYAH/BATAS_WILAYAH/MapServer/13/query?where=wadmpr%3D'Bali'&outFields=*&f=geojson) |
| **BIG ArcGIS REST** `DISIGT/Batas_Adm_Bali2` | Kab/kota (4 layer) | Hanya **4 dari 9** kab/kota (Badung, Gianyar, Bangli, Tabanan) | REST/GeoJSON | Atribusi BIG | [MapServer](https://geoservices.big.go.id/gis/rest/services/DISIGT/Batas_Adm_Bali2/MapServer) |
| **HDX COD-AB Indonesia** (OCHA/BPS) | Admin 0–4: provinsi, kab/kota, kecamatan, desa/kelurahan | Bali: **9 kab/kota, 57 kecamatan, 716 desa/kelurahan** (diukur langsung) | **GeoJSON zip** 375,9 MB; SHP zip 465,9 MB; GDB zip 219,3 MB; XLSX | **CC BY 3.0 IGO** (CC BY-IGO) | [dataset](https://data.humdata.org/dataset/cod-ab-idn), [API](https://data.humdata.org/api/3/action/package_show?id=cod-ab-idn), [GeoJSON zip](https://data.humdata.org/dataset/84a1d98a-790b-4d66-9d14-bbfa48500802/resource/54b70ea8-1606-45b3-8f71-fbfb22734559/download/idn_admin_boundaries.geojson.zip) |
| **OSM** (Overpass / Geofabrik) | admin_level 4 (provinsi), 5 (kab/kota), 6 (kecamatan), 7 (desa/kelurahan) | Bali: **1 provinsi, 9 kab/kota, 57 kecamatan, 716 desa/kelurahan** (dihitung via Overpass 26 Des 2026) | Overpass JSON/XML; Geofabrik `indonesia-latest-free.shp.zip` | **ODbL 1.0** | [relasi provinsi](https://www.openstreetmap.org/relation/1615621), [Overpass API](https://overpass-api.de/api/interpreter), [Geofabrik Indonesia](https://download.geofabrik.de/asia/indonesia.html) |
| **GADM 4.1** | Level 1–4 | Bali: **9 kab/kota, 59 kecamatan, 712 desa/kelurahan** (669 desa, 43 kelurahan). Catatan: 59 ≠ 57 | GeoJSON per level (IDN_1..4.json) | **Non-komersial saja**; redistribusi/komersial butuh izin tertulis | [level 4](https://geodata.ucdavis.edu/gadm/gadm4.1/json/gadm41_IDN_4.json), [lisensi](https://gadm.org/license.html) |
| **geoBoundaries gbOpen** | ADM0–ADM2 saja (tidak ada ADM3/4) | Bali: 9 kab/kota di ADM2 (nama "Karang Asem", "Kota Denpasar"); **tidak ada desa** | GeoJSON, TopoJSON, SHP | ADM2: **CC BY 3.0 IGO**; ADM0/1: ODbL | [API](https://www.geoboundaries.org/api/current/gbOpen/IDN/ALL/), [ADM2 GeoJSON](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/IDN/ADM2/geoBoundaries-IDN-ADM2.geojson) |
| **Kemendagri GeoServer WFS** | Desa (`geonode:igt_batasdesa_062024`, `geonode:batas_desa_fixed`) | Bali: **44 fitur, semuanya di Buleleng** (dari 1.419 fitur nasional) — **belum lengkap** | WFS (GeoJSON/GML/SHAPE-ZIP); banyak resource di data.go.id berstatus 403 | **[belum terverifikasi]** (halaman data.go.id: "Not Specified: The original author did not specify a license" pada metadata akses) | [WFS](https://map.kemendagri.go.id/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=geonode:igt_batasdesa_062024&outputFormat=application/json), [halaman dataset](https://data.go.id/dataset/dataset/peta-batas-adiministrasi-desa-desa-adat-2025) |
| **BPS** | Tabel statistik jumlah wilayah; geoportal BPS (SP2020) | Angka resmi: **57 kecamatan** (tabel BPS Bali 2022; rincian desa/kelurahan di tabel terkait) | Tidak ada unduhan vektor yang terverifikasi; `geoportal.bps.go.id` menolak koneksi dari mesin ini | S&K BPS | [tabel BPS Bali 2022](https://bali.bps.go.id/id/statistics-table/1/NTkjMQ==/nama-ibu-kota-kabupaten--jumlah-kecamatan--desa--dan-kelurahan-di-provinsi-bali--2022.html), [geoportal BPS](https://geoportal.bps.go.id/server/rest/services/Peta_SP2020_Online_MIL1/MapServer/0) |

Catatan verifikasi tambahan:

- Jumlah resmi yang umum dirujuk untuk Bali: **8 kabupaten + 1 kota, 57 kecamatan, 80 kelurahan + 636 desa (= 716)**. Angka 57/716 cocok dengan hasil hitung OSM dan HDX; GADM (59/712) berbeda sehingga perlu hati-hati.
- `geoportal.bps.go.id` menghasilkan `Connection reset by peer` berulang (26 Des 2026) — tidak bisa diverifikasi isi layanan BPS. Status ketersediaan GeoJSON/SHP dari BPS tetap **[belum terverifikasi]**.
- Halaman Ina-Geoportal menolak `curl` dengan HTTP 403, tetapi shell SPA-nya (`/portal-web/`) memuat normal dan bundle JS-nya mengonfirmasi API `https://tanahair.indonesia.go.id/api-inageo/` serta endpoint `/unduh` yang mensyaratkan token.
- Untuk HDX, `package_show` melaporkan `last_modified`/tanggal edit 2020 dan "30 October 2025: dataset reviewed for accuracy and completeness"; file geoJSON zip bertanda `Last-Modified: Fri, 18 Dec 2026`. Field kunci level desa: `adm4_pcode`, `adm4_name`, `adm3_name`, `adm2_name`, `adm1_name`, `adm4_srcid` (kode Kemendagri, mis. `ID5101010001`), `area_sqkm`.
- Pengambilan OSM via `overpass-api.de` gagal (HTTP 406 di anotasi tool); pengujian berhasil memakai mirror `https://maps.mail.ru/osm/tools/overpass/api/interpreter`. Ini masalah akses mesin, bukan data.
- Geofabrik menyediakan ekstrak Indonesia (`indonesia-latest-free.shp.zip` dan turunannya); batas administrasi berada di layer `gis_osm_admin_*` (format SHP). **[Detail ketersediaan layer admin di ekstrak Geofabrik belum diverifikasi]**.

---

## Rekomendasi

Mengingat pengguna memilih **level desa/kelurahan**, urutan pilihan:

1. **Utama: HDX COD-AB Indonesia (Admin 4) → ekstrak Bali.** Lisensi CC BY 3.0 IGO (paling longgar di antara sumber resmi), struktur atribut lengkap (kode Kemendagri + nama hierarki kab/kecamatan/desa), jumlah 716 cocok dengan angka resmi, tersedia GeoJSON langsung. Unduh `idn_admin_boundaries.geojson.zip`, ambil `idn_admin4.geojson`, filter `adm1_name == "Bali"` (hasil ukur ±14,1 MB, 716 fitur) lalu simpan sebagai GeoJSON/TopoJSON Bali.
   - Catatan: file nasional 375,9 MB — jangan disajikan langsung ke browser; lakukan ekstraksi + simplifikasi sekali di build script.
2. **Cadangan/verifikasi silang: OSM admin_level 7 (relasi dalam relasi `1615621`).** Lisensi ODbL (wajib atribusi dan share-alike untuk database turunan; untuk tampilan peta cukup atribusi). Jumlah 716 sesuai. Ambil per-relasi via Overpass (query dibatasi polygon relasi provinsi) atau dari ekstrak Geofabrik. Cocok sebagai pembanding bila ada nama desa yang tidak cocok dengan HDX, dan lebih sering diperbarui.
3. **Jangan jadikan satu-satunya sumber: Ina-Geoportal/BIG.** Secara status paling otoritatif dan menjadi acuan resmi, tetapi unduhan butuh akun/token dan lisensi non-komersial. Sebaiknya **konfirmasi ke BIG / unduh manual lewat browser berakun** untuk mendapat edisi terbaru (2023) dan S&K resmi sebelum dipakai di situs publik; jangan mengandalkan API tanpa token.
4. **Hindari GADM** untuk proyek ini: lisensi non-komersial + larangan redistribusi tanpa izin, dan jumlah kecamatan/desa tidak cocok (59/712 vs 57/716).
5. **geoBoundaries** hanya berguna jika cukup sampai kab/kota (ADM2). Tidak ada desa.
6. **Kemendagri WFS** belum layak saat ini (Bali hanya 44 fitur, Buleleng saja). Bisa dipantau ulang karena datanya terus ditambah.
7. **Jika batas desa bermasalah di beberapa lokasi:** fallback berjenjang — tampilkan batas kab/kota dulu (9 poligon dari BIG layer 13 atau HDX ADM2), lalu kecamatan (57), lalu desa (716) saat tersedia. Cakupan minimal kab/kota + kecamatan sudah cukup untuk mengelompokkan `lokasi` seperti "Ubud, Gianyar".

---

## Catatan performa & implementasi

- **Ukuran file (terukur):**
  - BIG layer 13, 9 kab/kota Bali: GeoJSON mentah **22,5 MB** (526.369 vertex; compact JSON 21,9 MB).
  - HDX Admin 4 Bali: **≈14,1 MB** untuk 716 fitur (rata-rata ≈20,7 KB/fitur; rentang 2,6–97,5 KB). Ini file mentah resolusi penuh — terlalu berat untuk dimuat langsung oleh pengguna mobile.
  - Simplifikasi Douglas-Peucker (non-topologi) pada 9 kab/kota BIG dengan toleransi derajat: ~50 m → 172 KB (4.103 vertex); ~100 m → 97 KB; ~200 m → 53 KB; ~500 m → 26 KB. Gunakan angka ini sebagai gambaran kasar; toleransi efektif bervariasi menurut lintang.
- **Simpan per level & lazy-load:** kab/kota (kecil) selalu dimuat; kecamatan dan desa dimuat saat user memilih kab/kota (`fetch` per kabupaten, mis. `bali/desa/{kode_kab}.geojson`). Ini menghindari unduhan 14 MB sekaligus.
- **Simplifikasi & TopoJSON:** gunakan `mapshaper` (CLI/JS) dengan `-simplify` yang mendukung `-keep-shapes` dan output TopoJSON, supaya batas antardaerah berbagi edge (tidak ada celah/overlap setelah disederhanakan). TopoJSON juga biasanya lebih kecil daripada GeoJSON (mis. `topojson-server` + `topojson-simplify` + `topojson-client`). Untuk batas desa di Bali, targetkan total per kab/kota di bawah ~100–300 KB setelah simplifikasi, dan naikkan detail hanya saat zoom besar.
- **Point-in-polygon:** untuk klik region dan pencocokan `lokasi` teks, pilihan praktis:
  - Leaflet: `leaflet-pip` untuk poligon kecil, atau `@turf/boolean-point-in-polygon` pada GeoJSON yang sudah dimuat.
  - Lebih scalable: `supercluster`/spatial index (`flatbush`, `rbush`) untuk prefilter bbox sebelum uji poligon; atau `geojson-vt` + map library jika peta berpindah ke MapLibre.
  - Untuk mengubah `lokasi` teks artikel menjadi region, cocokkan `nama desa/kecamatan` dari `adm4_name`/`adm3_name`/`adm2_name` (HDX) atau `name` (OSM) secara case-insensitive; sediakan alias ("Kuta", "Ubud" muncul sebagai desa sekaligus kecamatan — perlu aturan prioritas: cek kecamatan/desa berdasarkan konteks "X, Kab").
  - "Bali (Umum)" / "Denpasar" → cocokkan ke ADM2 (`Kota Denpasar`) atau level provinsi; simpan kode wilayah di DB agar filter deterministik.
- **Atribusi & lisensi:** HDX CC BY 3.0 IGO → tampilkan kredit "OCHA/BPS". OSM ODbL → "© OpenStreetMap contributors". Penyesuaian dengan S&K situs Artikel perlu dicatat di halaman atribusi/tentang.
- **CRS:** semua sumber di atas memakai EPSG:4326 (WGS84) — cocok langsung untuk Leaflet/MapLibre.
- **Kualitas data OSM:** jumlah 716 cocok, tetapi sebelum rilis sebaiknya cek validitas geometri (self-intersection, poligon kosong) dan kelengkapan `name`/kode wilayah. Untuk HDX, field `adm4_srcid`/`adm4_pcode` konsisten dengan kode Kemendagri sehingga lebih aman untuk join ke data artikel.

---

### Daftar URL konkret (diakses 26 Des 2026)

1. Ina-Geoportal dataset desa/kelurahan — https://tanahair.indonesia.go.id/sdi/dataset/administrasi_ar_desakel (HTTP 403 ke `curl`; akses via SPA) dan edisi 2023 — https://tanahair.indonesia.go.id/sdi/dataset/administrasi_ar_desakel1
2. Referensi lisensi BIG (sumber sekunder) — https://osgeo.id/basic-atlas/id/03-finding-data.html ; S&K BIG resmi belum terverifikasi.
3. BIG REST batas wilayah — https://geoservices.big.go.id/rbi/rest/services/BATASWILAYAH/BATAS_WILAYAH/MapServer/layers?f=pjson
4. BIG REST Bali per kabupaten (tidak lengkap) — https://geoservices.big.go.id/gis/rest/services/DISIGT/Batas_Adm_Bali2/MapServer
5. HDX COD-AB Indonesia — https://data.humdata.org/dataset/cod-ab-idn ; API `package_show` — https://data.humdata.org/api/3/action/package_show?id=cod-ab-idn
6. HDX GeoJSON zip — https://data.humdata.org/dataset/84a1d98a-790b-4d66-9d14-bbfa48500802/resource/54b70ea8-1606-45b3-8f71-fbfb22734559/download/idn_admin_boundaries.geojson.zip
7. OSM relasi Bali — https://www.openstreetmap.org/relation/1615621 ; Overpass — https://overpass-api.de/api/interpreter (mirror yang berhasil saat uji: https://maps.mail.ru/osm/tools/overpass/api/interpreter)
8. Geofabrik Indonesia — https://download.geofabrik.de/asia/indonesia.html
9. GADM level 4 — https://geodata.ucdavis.edu/gadm/gadm4.1/json/gadm41_IDN_4.json ; lisensi — https://gadm.org/license.html
10. geoBoundaries Indonesia — https://www.geoboundaries.org/api/current/gbOpen/IDN/ALL/
11. Kemendagri WFS — https://map.kemendagri.go.id/geoserver/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=geonode:igt_batasdesa_062024&outputFormat=application/json ; data.go.id — https://data.go.id/dataset/dataset/peta-batas-adiministrasi-desa-desa-adat-2025
12. BPS Bali tabel wilayah 2022 — https://bali.bps.go.id/id/statistics-table/1/NTkjMQ==/nama-ibu-kota-kabupaten--jumlah-kecamatan--desa--dan-kelurahan-di-provinsi-bali--2022.html
