import { Role } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { signAuthToken } from '../../src/utils/jwt';
import { createTestEvent, createTestUser, resetDatabase } from '../helpers/db';

const app = createApp();

describe('Ticket Booking Business Rules & Transactions', () => {
  let userToken: string;
  let adminToken: string;
  let userId: string;

  beforeEach(async () => {
    await resetDatabase();
    const user = await createTestUser({ email: 'booker@example.com', role: Role.USER });
    const admin = await createTestUser({ email: 'admin@example.com', role: Role.ADMIN });
    userId = user.id;
    userToken = signAuthToken({ sub: user.id, email: user.email, role: user.role });
    adminToken = signAuthToken({ sub: admin.id, email: admin.email, role: admin.role });
  });

  it('rejects unauthenticated booking requests with 401', async () => {
    const event = await createTestEvent();
    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
  });

  it('books one or multiple tickets, decrements availableSeats, and computes exact decimal totalPrice', async () => {
    const event = await createTestEvent({
      ticketPrice: '199.99',
      totalSeats: 20,
      availableSeats: 20,
    });

    const singleRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(singleRes.status).toBe(201);
    expect(singleRes.body.data.booking).toMatchObject({
      userId,
      eventId: event.id,
      tickets: 1,
      unitPriceAtBooking: '199.99',
      totalPrice: '199.99',
      status: 'CONFIRMED',
    });

    const multiRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });

    expect(multiRes.status).toBe(201);
    expect(multiRes.body.data.booking).toMatchObject({
      tickets: 3,
      unitPriceAtBooking: '199.99',
      totalPrice: '599.97',
      status: 'CONFIRMED',
    });

    const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(updatedEvent?.availableSeats).toBe(16);
    expect(updatedEvent?.totalSeats).toBe(20);
  });

  it('preserves original ticket price on booking even if event price changes later', async () => {
    const event = await createTestEvent({ ticketPrice: '500.00', totalSeats: 30 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);

    await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 950 });

    const historyRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);

    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data.bookings).toHaveLength(1);
    expect(historyRes.body.data.bookings[0].unitPriceAtBooking).toBe('500.00');
    expect(historyRes.body.data.bookings[0].totalPrice).toBe('1000.00');
  });

  it('rejects zero, negative, and decimal ticket quantities without changing seats', async () => {
    const event = await createTestEvent({ totalSeats: 10, availableSeats: 10 });

    for (const invalidTickets of [0, -2, 1.5]) {
      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: invalidTickets });
      expect(res.status).toBe(400);
    }

    const refreshed = await prisma.event.findUnique({ where: { id: event.id } });
    expect(refreshed?.availableSeats).toBe(10);
  });

  it('rejects booking when requested tickets exceed availableSeats or event is sold out', async () => {
    const lowSeatEvent = await createTestEvent({ totalSeats: 10, availableSeats: 2 });
    const res = await request(app)
      .post(`/api/events/${lowSeatEvent.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INSUFFICIENT_SEATS');

    const refreshed = await prisma.event.findUnique({ where: { id: lowSeatEvent.id } });
    expect(refreshed?.availableSeats).toBe(2);

    const soldOutEvent = await createTestEvent({ totalSeats: 10, availableSeats: 0 });
    const soldOutRes = await request(app)
      .post(`/api/events/${soldOutEvent.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(soldOutRes.status).toBe(409);
    expect(soldOutRes.body.code).toBe('INSUFFICIENT_SEATS');
  });

  it('rejects booking for past events and soft-deleted events', async () => {
    const pastEvent = await createTestEvent({
      startAt: new Date(Date.now() - 60 * 60 * 1000),
      endAt: new Date(Date.now() + 60 * 60 * 1000),
      totalSeats: 10,
    });
    const pastRes = await request(app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(pastRes.status).toBe(409);
    expect(pastRes.body.code).toBe('EVENT_ALREADY_STARTED');

    const deletedEvent = await createTestEvent({
      deletedAt: new Date(),
      totalSeats: 10,
    });
    const deletedRes = await request(app)
      .post(`/api/events/${deletedEvent.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(deletedRes.status).toBe(404);
    expect(deletedRes.body.code).toBe('EVENT_NOT_FOUND');
  });

  it('rolls back seat deduction if booking record insertion fails mid-transaction', async () => {
    const event = await createTestEvent({ totalSeats: 10, availableSeats: 10 });

    // Force a DB-level FK failure inside the transaction using a nonexistent userId
    const { bookingService } = await import('../../src/services/booking.service');
    await expect(
      bookingService.bookTickets({
        userId: '00000000-0000-0000-0000-000000000000',
        eventId: event.id,
        tickets: 3,
      }),
    ).rejects.toThrow();

    const refreshed = await prisma.event.findUnique({ where: { id: event.id } });
    expect(refreshed?.availableSeats).toBe(10);
  });
});
