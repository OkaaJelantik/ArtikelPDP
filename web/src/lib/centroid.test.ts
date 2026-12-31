import { describe, expect, it } from 'vitest'
import type { Polygon } from 'geojson'
import {
  centroidGeometri,
  centroidRegionDariKoleksi,
  centroidWilayahDariKoleksi,
} from '@/lib/centroid'
import type { KoleksiBatas } from '@/lib/batas-wilayah'

describe('centroid geometri Region', () => {
  it('memakai centroid geometri poligon, bukan tengah bbox', () => {
    // Huruf L: bbox 4×4 punya tengah (2, 2), tetapi centroid luasnya (9.5/7, 9.5/7).
    const l: Polygon = {
      type: 'Polygon',
      coordinates: [
        [
          [0, 0],
          [4, 0],
          [4, 1],
          [1, 1],
          [1, 4],
          [0, 4],
          [0, 0],
        ],
      ],
    }
    const centroid = centroidGeometri(l)
    expect(centroid?.lng).toBeCloseTo(9.5 / 7, 10)
    expect(centroid?.lat).toBeCloseTo(9.5 / 7, 10)
  })

  it('menghitung poligon tanpa titik penutup dan urutan [lng, lat]', () => {
    const persegi: Polygon = {
      type: 'Polygon',
      coordinates: [
        [
          [115, -8.5],
          [115.1, -8.5],
          [115.1, -8.4],
          [115, -8.4],
        ],
      ],
    }
    const centroid = centroidGeometri(persegi)
    expect(centroid?.lng).toBeCloseTo(115.05, 8)
    expect(centroid?.lat).toBeCloseTo(-8.45, 8)
  })

  it('mengurangi luas lubang (ring dalam) dari centroid poligon', () => {
    const berlubang: Polygon = {
      type: 'Polygon',
      coordinates: [
        [
          [0, 0],
          [4, 0],
          [4, 4],
          [0, 4],
          [0, 0],
        ],
        [
          [1, 1],
          [2, 1],
          [2, 2],
          [1, 2],
          [1, 1],
        ],
      ],
    }
    const centroid = centroidGeometri(berlubang)
    expect(centroid?.lng).toBeCloseTo(30.5 / 15, 10)
    expect(centroid?.lat).toBeCloseTo(30.5 / 15, 10)
  })

  it('menimbang MultiPolygon berdasarkan luas tiap poligon', () => {
    const dua: Polygon['coordinates'] = [
      [
        [0, 0],
        [2, 0],
        [2, 2],
        [0, 2],
        [0, 0],
      ],
    ]
    const centroid = centroidGeometri({
      type: 'MultiPolygon',
      coordinates: [
        dua,
        [
          [
            [10, 10],
            [11, 10],
            [11, 11],
            [10, 11],
            [10, 10],
          ],
        ],
      ],
    })
    // 4 satuan luas di (1,1) + 1 satuan luas di (10.5,10.5)
    expect(centroid?.lng).toBeCloseTo(14.5 / 5, 10)
    expect(centroid?.lat).toBeCloseTo(14.5 / 5, 10)
  })

  it('mengembalikan koordinat titik untuk geometri Point', () => {
    expect(
      centroidGeometri({ type: 'Point', coordinates: [115, -8.5] }),
    ).toEqual({ lat: -8.5, lng: 115 })
  })

  it('mencari centroid Region berdasarkan kode di koleksi batas', () => {
    const koleksi: KoleksiBatas = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {
            kode: '51.04.02.2007',
            nama: 'Bedulu',
            kabupaten: 'Kabupaten Gianyar',
            kecamatan: 'Blahbatuh',
          },
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [115, -8.5],
                [115.2, -8.5],
                [115.2, -8.3],
                [115, -8.3],
                [115, -8.5],
              ],
            ],
          },
        },
      ],
    }
    const centroid = centroidRegionDariKoleksi(koleksi, '51.04.02.2007')
    expect(centroid?.lat).toBeCloseTo(-8.4, 8)
    expect(centroid?.lng).toBeCloseTo(115.1, 8)
    expect(centroidRegionDariKoleksi(koleksi, '51.04.99.9999')).toBeNull()
  })

  it('menghitung centroid gabungan Area kecamatan/kabupaten dari semua Region di dalamnya', () => {
    const persegi = (barat: number, timur: number) => ({
      type: 'Polygon' as const,
      coordinates: [
        [
          [barat, -8.5],
          [timur, -8.5],
          [timur, -8.3],
          [barat, -8.3],
          [barat, -8.5],
        ],
      ],
    })
    const fitur = (kode: string, barat: number, timur: number) => ({
      type: 'Feature' as const,
      properties: { kode, nama: kode, kabupaten: 'Kabupaten Gianyar', kecamatan: 'Blahbatuh' },
      geometry: persegi(barat, timur),
    })
    const koleksi: KoleksiBatas = {
      type: 'FeatureCollection',
      features: [
        fitur('51.04.02.2007', 115.0, 115.2),
        fitur('51.04.02.2008', 115.2, 115.4),
        fitur('51.04.05.2002', 115.4, 115.6),
      ],
    }
    // Kecamatan 51.04.02 mencakup dua fitur pertama (luas sama → pusat 115.2).
    const kecamatan = centroidWilayahDariKoleksi(koleksi, '51.04.02')
    expect(kecamatan?.lng).toBeCloseTo(115.2, 8)
    expect(kecamatan?.lat).toBeCloseTo(-8.4, 8)
    // Kabupaten 51.04 mencakup ketiganya (luas sama → pusat 115.3).
    const kabupaten = centroidWilayahDariKoleksi(koleksi, '51.04')
    expect(kabupaten?.lng).toBeCloseTo(115.3, 8)
    expect(centroidWilayahDariKoleksi(koleksi, '51.03')).toBeNull()
  })
})
