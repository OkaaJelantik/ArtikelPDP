import type { Artikel, DataWeb } from '@/types'

export const artikelBaru: Artikel = {
  id: 2,
  kategori: 'Tradisi',
  judul: 'Artikel Baru',
  ringkasan: 'Ringkasan artikel baru yang cukup panjang untuk ditampilkan sebagai cuplikan.',
  penulis: 'Penulis Baru',
  tanggal: '2026-10-13',
  lokasi: null,
  url: 'https://budayabali.com/id/artikel-baru',
  titikLokasi: null,
  region: null,
}

export const artikelTengah: Artikel = {
  id: 3,
  kategori: 'Seni',
  judul: 'Artikel Tengah',
  ringkasan: 'Ringkasan artikel tengah.',
  penulis: 'Penulis Tengah',
  tanggal: '2026-01-01',
  lokasi: 'Ubud, Gianyar',
  url: 'https://budayabali.com/id/artikel-tengah',
  titikLokasi: null,
  region: null,
}

export const artikelLama: Artikel = {
  id: 1,
  kategori: 'Pura',
  judul: 'Artikel Lama',
  ringkasan: 'Ringkasan artikel lama.',
  penulis: 'Penulis Lama',
  tanggal: '2025-05-05',
  lokasi: 'Besakih, Karangasem',
  url: 'https://budayabali.com/id/artikel-lama',
  titikLokasi: null,
  region: null,
}

export const artikelBeduluPura: Artikel = {
  id: 20,
  kategori: 'Pura',
  judul: 'Artikel Bedulu Pura',
  ringkasan: 'Ringkasan artikel Bedulu Pura.',
  penulis: 'Penulis Bedulu',
  tanggal: '2026-05-01',
  lokasi: 'Bedulu, Gianyar',
  url: 'https://budayabali.com/id/artikel-bedulu-pura',
  titikLokasi: { lat: -8.5201, lng: 115.2901 },
  region: { kode: '51.04.02.2007', nama: 'Bedulu' },
}

export const artikelBeduluTradisi: Artikel = {
  id: 21,
  kategori: 'Tradisi',
  judul: 'Artikel Bedulu Tradisi',
  ringkasan: 'Ringkasan artikel Bedulu Tradisi.',
  penulis: 'Penulis Bedulu',
  tanggal: '2025-01-01',
  lokasi: 'Bedulu, Gianyar',
  url: 'https://budayabali.com/id/artikel-bedulu-tradisi',
  titikLokasi: { lat: -8.5202, lng: 115.2902 },
  region: { kode: '51.04.02.2007', nama: 'Bedulu' },
}

export const artikelMasPura: Artikel = {
  id: 22,
  kategori: 'Pura',
  judul: 'Artikel Mas Pura',
  ringkasan: 'Ringkasan artikel Mas Pura.',
  penulis: 'Penulis Mas',
  tanggal: '2026-08-01',
  lokasi: 'Mas, Gianyar',
  url: 'https://budayabali.com/id/artikel-mas-pura',
  titikLokasi: { lat: -8.5001, lng: 115.2601 },
  region: { kode: '51.04.05.2002', nama: 'Mas' },
}

export const artikelUmumPura: Artikel = {
  id: 23,
  kategori: 'Pura',
  judul: 'Artikel Umum Pura',
  ringkasan: 'Ringkasan artikel umum.',
  penulis: 'Penulis Umum',
  tanggal: '2026-09-01',
  lokasi: null,
  url: 'https://budayabali.com/id/artikel-umum-pura',
  titikLokasi: null,
  region: null,
}

export const artikelLuarBaliPura: Artikel = {
  id: 24,
  kategori: 'Pura',
  judul: 'Artikel Luar Bali Pura',
  ringkasan: 'Ringkasan artikel luar Bali.',
  penulis: 'Penulis Luar',
  tanggal: '2026-06-01',
  lokasi: 'Jawa Timur',
  url: 'https://budayabali.com/id/artikel-luar-bali-pura',
  titikLokasi: null,
  region: null,
}

export function buatDataWeb(artikel: Artikel[] = [artikelLama, artikelBaru, artikelTengah]): DataWeb {
  return {
    dibuat: '2026-12-26T00:00:00.000Z',
    totalArtikel: artikel.length,
    denganTitikLokasi: artikel.filter((a) => a.titikLokasi !== null).length,
    tanpaTitikLokasi: artikel.filter((a) => a.titikLokasi === null).length,
    artikel,
  }
}
