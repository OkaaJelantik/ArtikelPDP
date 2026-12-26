import { describe, expect, it } from 'vitest'
import { parseStateUrl, serializeStateUrl } from '@/lib/state-url'

describe('state URL Katalog dengan area', () => {
  it('menjadikan area state resmi dan menulis bentuk kanonik dengan area lebih dulu', () => {
    const state = parseStateUrl(
      '?sort=judul&q=bedulu&area=51.04.02.2007&kategori=Pura&utm=abc',
    )

    expect(state.area).toBe('51.04.02.2007')
    expect(state.parameterLain).toEqual([['utm', 'abc']])
    expect(serializeStateUrl(state)).toBe(
      '?area=51.04.02.2007&kategori=Pura&q=bedulu&sort=judul&utm=abc',
    )
  })

  it('mengabaikan area yang bukan kode Kemendagri valid dan memakai area valid pertama', () => {
    expect(parseStateUrl('?area=abc').area).toBeNull()
    expect(parseStateUrl('?area=abc&area=51.04.02.2007').area).toBe('51.04.02.2007')

    const state = parseStateUrl('?area=abc&kategori=Pura')
    expect(state.area).toBeNull()
    expect(serializeStateUrl(state)).toBe('?kategori=Pura')
  })
})
