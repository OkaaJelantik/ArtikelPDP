import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Vitest tanpa `globals` tidak memicu auto-cleanup dari @testing-library/react.
afterEach(() => {
  cleanup()
})
