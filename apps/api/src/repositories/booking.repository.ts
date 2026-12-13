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

export function serializeBooking(
  booking: Booking & { event?: Event },
): SerializedBooking {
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

    return prisma.$transaction(async (tx) => {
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
    });
  },

  async findByUserId(userId: string): Promise<Array<Booking & { event: Event }>> {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  },
};
