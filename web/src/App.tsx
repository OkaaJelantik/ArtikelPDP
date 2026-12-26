import artikelJson from '@/data/artikel.json'
import type { DataWeb } from '@/types'
import { Katalog } from '@/components/Katalog'

const dataWeb: DataWeb = artikelJson

export default function App() {
  return <Katalog data={dataWeb} />
}
