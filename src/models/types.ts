// Модель предложений и заявок. R6, R8.
export type Category = 'architecture' | 'objects' | 'city-history'

export type BookingStatus = 'active' | 'cancelled'

export interface Item {
  id: string
  title: string
  category: Category
  description: string
  feature: string
  capacity: number
}

export interface ItemWithRemaining extends Item {
  remaining: number
}

export interface NewBooking {
  itemId: string
  name: string
  email: string
  quantity: number
  comment?: string
}

export interface Booking {
  id: string
  itemId: string
  name: string
  email: string
  quantity: number
  comment: string
  status: BookingStatus
  createdAt: string
}
