import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'

/** Buka dropdown Filter kategori (bila belum terbuka); item menu dirender di portal body. */
export async function bukaFilterKategori(user: UserEvent, akar: HTMLElement = document.body) {
  if (screen.queryAllByRole('menuitemcheckbox').length > 0) return
  await user.click(within(akar).getByRole('button', { name: 'Filter kategori' }))
}

/** Centang/uncentang satu kategori lewat dropdown checkbox. */
export async function klikKategori(user: UserEvent, nama: string, akar: HTMLElement = document.body) {
  await bukaFilterKategori(user, akar)
  await user.click(screen.getByRole('menuitemcheckbox', { name: nama }))
}

/** Status centang satu kategori; membuka dropdown bila perlu. */
export async function kategoriDicentang(
  user: UserEvent,
  nama: string,
  akar: HTMLElement = document.body,
): Promise<boolean> {
  await bukaFilterKategori(user, akar)
  return screen.getByRole('menuitemcheckbox', { name: nama }).getAttribute('aria-checked') === 'true'
}
