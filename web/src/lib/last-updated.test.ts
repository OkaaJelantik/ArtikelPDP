import { describe, expect, it } from 'vitest'
import {
  formatWaktuLastUpdated,
  pilihWaktuLastUpdated,
} from '@/lib/last-updated'

describe('formatWaktuLastUpdated', () => {
  it('memformat ISO UTC ke tanggal + jam id-ID di zona Asia/Makassar (WITA)', () => {
    expect(formatWaktuLastUpdated('2026-12-08T05:19:58.000Z')).toBe('8 Des 2026, 13.19')
  })

  it('menggeser tanggal saat UTC masih hari sebelumnya tetapi WITA sudah hari berikutnya', () => {
    expect(formatWaktuLastUpdated('2026-12-08T16:30:00.000Z')).toBe('9 Des 2026, 00.30')
  })

  it('mengembalikan null untuk input kosong atau tidak valid', () => {
    expect(formatWaktuLastUpdated(null)).toBeNull()
    expect(formatWaktuLastUpdated(undefined)).toBeNull()
    expect(formatWaktuLastUpdated('')).toBeNull()
    expect(formatWaktuLastUpdated('bukan-tanggal')).toBeNull()
  })
})

describe('pilihWaktuLastUpdated', () => {
  it('memakai diperbarui bila valid, dalam bentuk ISO dan teks WITA', () => {
    expect(
      pilihWaktuLastUpdated({
        diperbarui: '2026-12-08T05:19:58.000Z',
        dibuat: '2026-12-26T00:00:00.000Z',
      }),
    ).toEqual({ iso: '2026-12-08T05:19:58.000Z', teks: '8 Des 2026, 13.19' })
  })

  it('jatuh ke dibuat bila diperbarui tidak ada atau tidak valid', () => {
    expect(
      pilihWaktuLastUpdated({ dibuat: '2026-12-26T00:00:00.000Z' }),
    ).toEqual({ iso: '2026-12-26T00:00:00.000Z', teks: '26 Des 2026, 08.00' })
    expect(
      pilihWaktuLastUpdated({
        diperbarui: 'bukan-tanggal',
        dibuat: '2026-12-26T00:00:00.000Z',
      }),
    ).toEqual({ iso: '2026-12-26T00:00:00.000Z', teks: '26 Des 2026, 08.00' })
  })

  it('mengembalikan null bila keduanya tidak valid', () => {
    expect(pilihWaktuLastUpdated({})).toBeNull()
    expect(
      pilihWaktuLastUpdated({ diperbarui: '', dibuat: 'bukan-tanggal' }),
    ).toBeNull()
  })
})
