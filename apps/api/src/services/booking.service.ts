import {
  bookingRepository,
  serializeBooking,
  SerializedBooking,
} from '../repositories/booking.repository';

export const bookingService = {
  async bookTickets(params: {
    userId: string;
    eventId: string;
    tickets: number;
  }): Promise<SerializedBooking> {
    const booking = await bookingRepository.createBookingTransaction(params);
    return serializeBooking(booking);
  },

  async getMyBookings(userId: string): Promise<SerializedBooking[]> {
    const bookings = await bookingRepository.findByUserId(userId);
    return bookings.map(serializeBooking);
  },
};
