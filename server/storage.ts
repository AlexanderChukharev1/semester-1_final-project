import { mkdir, readFile, writeFile, rename, rm } from 'node:fs/promises'
import type { Booking, Item } from '../src/models/types.ts'
import { isRecord } from '../src/domain/validation.ts'
import { dataDir, itemsFile, bookingsFile, seedItemsFile, seedBookingsFile } from './paths.ts'

function isItem(value: unknown): value is Item {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    (value.category === 'architecture' ||
      value.category === 'objects' ||
      value.category === 'city-history') &&
    typeof value.description === 'string' &&
    typeof value.feature === 'string' &&
    typeof value.capacity === 'number' &&
    Number.isInteger(value.capacity) &&
    value.capacity >= 3 &&
    value.capacity <= 20
  )
}

function isBooking(value: unknown): value is Booking {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.itemId === 'string' &&
    typeof value.name === 'string' &&
    typeof value.email === 'string' &&
    typeof value.quantity === 'number' &&
    Number.isInteger(value.quantity) &&
    value.quantity > 0 &&
    typeof value.comment === 'string' &&
    (value.status === 'active' || value.status === 'cancelled') &&
    typeof value.createdAt === 'string'
  )
}

async function readArray<T>(file: string, isRow: (value: unknown) => value is T): Promise<T[]> {
  const text = await readFile(file, 'utf8')
  const value: unknown = JSON.parse(text)

  if (!Array.isArray(value) || !value.every(isRow)) {
    throw new Error(`Некорректные данные в файле ${file}`)
  }

  return value
}

async function writeArray<T>(file: string, rows: T[]): Promise<void> {
  await mkdir(dataDir, { recursive: true })

  const temporary = `${file}.tmp`

  try {
    await writeFile(temporary, JSON.stringify(rows, null, 2), 'utf8')
    await rename(temporary, file)
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => undefined)
    throw error
  }
}

async function readOrSeed<T>(
  file: string,
  seedFile: string,
  isRow: (value: unknown) => value is T,
): Promise<T[]> {
  try {
    return await readArray(file, isRow)
  } catch (error) {
    if (!isRecord(error) || error.code !== 'ENOENT') {
      throw error
    }

    const rows = await readArray(seedFile, isRow)

    await writeArray(file, rows)

    return rows
  }
}

export function readItems(): Promise<Item[]> {
  return readOrSeed(itemsFile, seedItemsFile, isItem)
}

export function readBookings(): Promise<Booking[]> {
  return readOrSeed(bookingsFile, seedBookingsFile, isBooking)
}

export async function writeBookings(bookings: Booking[]): Promise<void> {
  await writeArray(bookingsFile, bookings)
}

export async function resetData(): Promise<void> {
  const items = await readArray(seedItemsFile, isItem)
  const bookings = await readArray(seedBookingsFile, isBooking)

  await writeArray(itemsFile, items)
  await writeArray(bookingsFile, bookings)
}
