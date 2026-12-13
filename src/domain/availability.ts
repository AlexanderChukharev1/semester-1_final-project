// Расчёт остатка. R5, R6; проверки U1–U2.
import type { Booking, Item, ItemWithRemaining } from '../models/types.ts'

export function calculateRemaining(item: Item, bookings: Booking[]): number {
  const occupied = bookings
    .filter(booking => booking.itemId === item.id && booking.status === 'active')
    .reduce((sum, booking) => sum + booking.quantity, 0)

  return item.capacity - occupied
}

export function withRemaining(item: Item, bookings: Booking[]): ItemWithRemaining {
  return {
    ...item,
    remaining: calculateRemaining(item, bookings),
  }
}