import { BookingStatus, Role } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { signAuthToken } from '../../src/utils/jwt';
import { createTestEvent, createTestUser, resetDatabase } from '../helpers/db';

const app = createApp();

describe('POST /api/bookings/:id/cancel', () => {
  let ownerToken: string;
  let otherToken: string;
  let ownerId: string;

  beforeEach(async () => {
    await resetDatabase();
    const owner = await createTestUser({ email: 'owner@example.com', role: Role.USER });
    const other = await createTestUser({ email: 'other@example.com', role: Role.USER });
    ownerId = owner.id;
    ownerToken = signAuthToken({ sub: owner.id, email: owner.email, role: owner.role });
    otherToken = signAuthToken({ sub: other.id, email: other.email, role: other.role });
  });

  it('allows owner to cancel a confirmed booking before event start and restores exact ticket count', async () => {
    const event = await createTestEvent({ totalSeats: 50, availableSeats: 50 });
    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ tickets: 4 });
    const bookingId = bookRes.body.data.booking.id as string;

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.success).toBe(true);
    expect(cancelRes.body.data.booking.status).toBe('CANCELLED');
    expect(cancelRes.body.data.booking.cancelledAt).not.toBeNull();

    const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(updatedEvent?.availableSeats).toBe(50);
    expect(updatedEvent?.totalSeats).toBe(50);

    const historyRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(historyRes.body.data.bookings).toHaveLength(1);
    expect(historyRes.body.data.bookings[0].status).toBe('CANCELLED');
  });

  it('rejects unauthenticated cancellation (401), another user (403), and missing booking (404)', async () => {
    const event = await createTestEvent({ totalSeats: 20, availableSeats: 17 });
    const booking = await prisma.booking.create({
      data: {
        userId: ownerId,
        eventId: event.id,
        tickets: 3,
        unitPriceAtBooking: '500.00',
        totalPrice: '1500.00',
        status: BookingStatus.CONFIRMED,
      },
    });

    const unauthRes = await request(app).post(`/api/bookings/${booking.id}/cancel`);
    expect(unauthRes.status).toBe(401);

    const otherRes = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(otherRes.status).toBe(403);

    const missingRes = await request(app)
      .post('/api/bookings/00000000-0000-0000-0000-000000000000/cancel')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(missingRes.status).toBe(404);

    const refreshed = await prisma.event.findUnique({ where: { id: event.id } });
    expect(refreshed?.availableSeats).toBe(17);
  });

  it('rejects cancelling an already cancelled booking and cancelling after event start', async () => {
    const futureEvent = await createTestEvent({ totalSeats: 20, availableSeats: 18 });
    const cancelledBooking = await prisma.booking.create({
      data: {
        userId: ownerId,
        eventId: futureEvent.id,
        tickets: 2,
        unitPriceAtBooking: '500.00',
        totalPrice: '1000.00',
        status: BookingStatus.CANCELLED,
        cancelledAt: new Date(),
      },
    });

    const dupCancelRes = await request(app)
      .post(`/api/bookings/${cancelledBooking.id}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(dupCancelRes.status).toBe(409);
    expect(dupCancelRes.body.code).toBe('BOOKING_ALREADY_CANCELLED');

    const startedEvent = await createTestEvent({
      startAt: new Date(Date.now() - 60 * 60 * 1000),
      endAt: new Date(Date.now() + 60 * 60 * 1000),
      totalSeats: 20,
      availableSeats: 18,
    });
    const startedBooking = await prisma.booking.create({
      data: {
        userId: ownerId,
        eventId: startedEvent.id,
        tickets: 2,
        unitPriceAtBooking: '500.00',
        totalPrice: '1000.00',
        status: BookingStatus.CONFIRMED,
      },
    });

    const pastCancelRes = await request(app)
      .post(`/api/bookings/${startedBooking.id}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(pastCancelRes.status).toBe(409);
    expect(pastCancelRes.body.code).toBe('EVENT_ALREADY_STARTED');
  });

  it('prevents double seat restoration under concurrent cancellation requests', async () => {
    const event = await createTestEvent({ totalSeats: 10, availableSeats: 10 });
    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ tickets: 4 });
    const bookingId = bookRes.body.data.booking.id as string;

    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${ownerToken}`),
      ),
    );

    const successes = results.filter((r) => r.status === 200);
    const conflicts = results.filter((r) => r.status === 409);
    expect(successes).toHaveLength(1);
    expect(conflicts).toHaveLength(4);

    const refreshed = await prisma.event.findUnique({ where: { id: event.id } });
    expect(refreshed?.availableSeats).toBe(10);
  });

  it('rolls back booking cancellation status if seat restoration violates constraints', async () => {
    // Force an invariant violation during seat restoration: availableSeats already equals totalSeats
    const event = await createTestEvent({ totalSeats: 10, availableSeats: 10 });
    const booking = await prisma.booking.create({
      data: {
        userId: ownerId,
        eventId: event.id,
        tickets: 2,
        unitPriceAtBooking: '500.00',
        totalPrice: '1000.00',
        status: BookingStatus.CONFIRMED,
      },
    });

    const cancelRes = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(cancelRes.status).toBe(500);
    expect(cancelRes.body.code).not.toBe('ROUTE_NOT_FOUND');

    const refreshedBooking = await prisma.booking.findUnique({ where: { id: booking.id } });
    expect(refreshedBooking?.status).toBe(BookingStatus.CONFIRMED);
    expect(refreshedBooking?.cancelledAt).toBeNull();
  });
});
