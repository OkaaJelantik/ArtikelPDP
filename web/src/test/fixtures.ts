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

export function buatDataWeb(artikel: Artikel[] = [artikelLama, artikelBaru, artikelTengah]): DataWeb {
  return {
    dibuat: '2026-12-26T00:00:00.000Z',
    totalArtikel: artikel.length,
    denganTitikLokasi: artikel.filter((a) => a.titikLokasi !== null).length,
    tanpaTitikLokasi: artikel.filter((a) => a.titikLokasi === null).length,
    artikel,
  }
}
