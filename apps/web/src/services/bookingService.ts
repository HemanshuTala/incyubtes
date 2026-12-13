import { ApiSuccessResponse, BookingItem } from '../types/api';
import { apiClient, extractApiError } from './apiClient';

export const bookingService = {
  async bookTickets(eventId: string, tickets: number): Promise<BookingItem> {
    try {
      const response = await apiClient.post<ApiSuccessResponse<{ booking: BookingItem }>>(
        `/events/${eventId}/book`,
        { tickets },
      );
      return response.data.data.booking;
    } catch (error) {
      throw extractApiError(error);
    }
  },

  async getMyBookings(): Promise<BookingItem[]> {
    try {
      const response = await apiClient.get<ApiSuccessResponse<{ bookings: BookingItem[] }>>(
        '/bookings/me',
      );
      return response.data.data.bookings;
    } catch (error) {
      throw extractApiError(error);
    }
  },

  async cancelBooking(bookingId: string): Promise<BookingItem> {
    try {
      const response = await apiClient.post<ApiSuccessResponse<{ booking: BookingItem }>>(
        `/bookings/${bookingId}/cancel`,
      );
      return response.data.data.booking;
    } catch (error) {
      throw extractApiError(error);
    }
  },
};
