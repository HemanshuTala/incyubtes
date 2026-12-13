import { Booking, BookingStatus, Event, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../errors/AppError';
import { serializeEvent, SerializedEvent } from './event.repository';

export interface SerializedBooking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPriceAtBooking: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  event?: SerializedEvent & { deletedAt: Date | null };
}

export function serializeBooking(booking: Booking & { event?: Event }): SerializedBooking {
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    tickets: booking.tickets,
    unitPriceAtBooking: booking.unitPriceAtBooking.toFixed(2),
    totalPrice: booking.totalPrice.toFixed(2),
    status: booking.status,
    bookedAt: booking.bookedAt,
    cancelledAt: booking.cancelledAt,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
    ...(booking.event
      ? {
          event: {
            ...serializeEvent(booking.event),
            deletedAt: booking.event.deletedAt,
          },
        }
      : {}),
  };
}

export const bookingRepository = {
  async createBookingTransaction(params: {
    userId: string;
    eventId: string;
    tickets: number;
  }): Promise<Booking & { event: Event }> {
    const { userId, eventId, tickets } = params;

    return prisma.$transaction(
      async (tx) => {
        const updatedRows = await tx.$queryRaw<
          Array<{ ticketPrice: Prisma.Decimal; availableSeats: number }>
        >`
        UPDATE "events"
        SET "available_seats" = "available_seats" - ${tickets},
            "updated_at" = NOW()
        WHERE "id" = ${eventId}::uuid
          AND "available_seats" >= ${tickets}
          AND "start_at" > CURRENT_TIMESTAMP
          AND "deleted_at" IS NULL
        RETURNING "ticket_price" AS "ticketPrice", "available_seats" AS "availableSeats"
      `;

        if (updatedRows.length === 0) {
          const existingEvent = await tx.event.findUnique({
            where: { id: eventId },
          });

          if (!existingEvent || existingEvent.deletedAt !== null) {
            throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
          }

          if (existingEvent.startAt <= new Date()) {
            throw new AppError(
              'Cannot book tickets for an event that has already started',
              409,
              'EVENT_ALREADY_STARTED',
            );
          }

          throw new AppError(
            existingEvent.availableSeats === 0
              ? 'This event is sold out'
              : `Only ${existingEvent.availableSeats} seat(s) remaining`,
            409,
            'INSUFFICIENT_SEATS',
          );
        }

        const unitPrice = new Prisma.Decimal(updatedRows[0].ticketPrice);
        const totalPrice = unitPrice.mul(tickets);

        return tx.booking.create({
          data: {
            userId,
            eventId,
            tickets,
            unitPriceAtBooking: unitPrice,
            totalPrice,
            status: BookingStatus.CONFIRMED,
          },
          include: {
            event: true,
          },
        });
      },
      { maxWait: 10_000, timeout: 15_000 },
    );
  },

  async findByUserId(userId: string): Promise<Array<Booking & { event: Event }>> {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  },

  async cancelBookingTransaction(params: {
    bookingId: string;
    userId: string;
  }): Promise<Booking & { event: Event }> {
    const { bookingId, userId } = params;

    return prisma.$transaction(
      async (tx) => {
        const lockedRows = await tx.$queryRaw<
          Array<{
            id: string;
            userId: string;
            eventId: string;
            tickets: number;
            status: BookingStatus;
          }>
        >`
        SELECT "id", "user_id" AS "userId", "event_id" AS "eventId", "tickets", "status"
        FROM "bookings"
        WHERE "id" = ${bookingId}::uuid
        FOR UPDATE
      `;

        if (lockedRows.length === 0) {
          throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
        }

        const lockedBooking = lockedRows[0];

        if (lockedBooking.userId !== userId) {
          throw new AppError('You do not have permission to cancel this booking', 403, 'FORBIDDEN');
        }

        if (lockedBooking.status === BookingStatus.CANCELLED) {
          throw new AppError(
            'Booking has already been cancelled',
            409,
            'BOOKING_ALREADY_CANCELLED',
          );
        }

        const eventRows = await tx.$queryRaw<Array<{ id: string; startAt: Date }>>`
        SELECT "id", "start_at" AS "startAt"
        FROM "events"
        WHERE "id" = ${lockedBooking.eventId}::uuid
        FOR UPDATE
      `;

        if (eventRows.length === 0) {
          throw new AppError('Associated event not found', 404, 'EVENT_NOT_FOUND');
        }

        if (eventRows[0].startAt <= new Date()) {
          throw new AppError(
            'Cannot cancel booking after the event has started',
            409,
            'EVENT_ALREADY_STARTED',
          );
        }

        const updatedBooking = await tx.booking.update({
          where: { id: bookingId },
          data: {
            status: BookingStatus.CANCELLED,
            cancelledAt: new Date(),
          },
        });

        await tx.$executeRaw`
        UPDATE "events"
        SET "available_seats" = "available_seats" + ${lockedBooking.tickets},
            "updated_at" = NOW()
        WHERE "id" = ${lockedBooking.eventId}::uuid
      `;

        const refreshed = await tx.booking.findUnique({
          where: { id: updatedBooking.id },
          include: { event: true },
        });

        if (!refreshed) {
          throw new AppError('Booking not found after update', 404, 'BOOKING_NOT_FOUND');
        }

        return refreshed;
      },
      { maxWait: 10_000, timeout: 15_000 },
    );
  },
};
