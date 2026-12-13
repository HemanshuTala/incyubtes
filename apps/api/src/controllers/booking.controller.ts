import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { bookingService } from '../services/booking.service';
import { sendSuccess } from '../utils/apiResponse';
import { createBookingSchema } from '../validators/booking.validator';
import { uuidParamSchema } from '../validators/event.validator';

export const bookingController = {
  async bookEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
      }

      const eventId = uuidParamSchema.parse(req.params.id);
      const input = createBookingSchema.parse(req.body);

      const booking = await bookingService.bookTickets({
        userId: req.user.id,
        eventId,
        tickets: input.tickets,
      });

      sendSuccess(res, 201, 'Booking confirmed successfully', { booking });
    } catch (error) {
      next(error);
    }
  },

  async getMyBookings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
      }

      const bookings = await bookingService.getMyBookings(req.user.id);
      sendSuccess(res, 200, 'Booking history fetched successfully', { bookings });
    } catch (error) {
      next(error);
    }
  },

  async cancelBooking(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
      }

      const bookingId = uuidParamSchema.parse(req.params.id);
      const booking = await bookingService.cancelBooking({
        bookingId,
        userId: req.user.id,
      });

      sendSuccess(res, 200, 'Booking cancelled and seats restored successfully', { booking });
    } catch (error) {
      next(error);
    }
  },
};
