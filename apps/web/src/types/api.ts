export type Role = 'USER' | 'ADMIN';

export type EventCategory = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE' | 'OTHER';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  updatedAt: string;
}

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  imageUrl: string | null;
  category: EventCategory;
  startAt: string;
  endAt: string | null;
  ticketPrice: string;
  totalSeats: number;
  availableSeats: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface BookingItem {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPriceAtBooking: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  event?: EventItem;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  code: string;
  details?: Array<{ field: string; message: string }>;
}

export interface EventSearchParams {
  q?: string;
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  includePast?: boolean;
  page?: number;
  limit?: number;
  sortBy?: 'startAt' | 'ticketPrice' | 'name' | 'availableSeats';
  sortOrder?: 'asc' | 'desc';
}
