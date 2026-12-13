import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const seedDir = fileURLToPath(new URL('../data/', import.meta.url))

export const dataDir = resolve(
  process.env.DATA_DIR ?? fileURLToPath(new URL('../.runtime/', import.meta.url)),
)

export const itemsFile = join(dataDir, 'items.json')
export const bookingsFile = join(dataDir, 'bookings.json')

export const seedItemsFile = join(seedDir, 'items.json')
export const seedBookingsFile = join(seedDir, 'bookings.json')
