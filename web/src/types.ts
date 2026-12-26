// Kontrak JSON data web (dihasilkan `node src/cli.mjs export-web`).
// Field Artikel mengikuti nama kolom DB; field turunan memakai camelCase.

export interface TitikLokasi {
  lat: number
  lng: number
}

export interface Region {
  kode: string
  nama: string
}

export interface Artikel {
  id: number
  kategori: string | null
  judul: string
  ringkasan: string | null
  penulis: string | null
  tanggal: string | null
  lokasi: string | null
  url: string
  titikLokasi: TitikLokasi | null
  region: Region | null
}

export interface DataWeb {
  dibuat: string
  totalArtikel: number
  denganTitikLokasi: number
  tanpaTitikLokasi: number
  artikel: Artikel[]
}
