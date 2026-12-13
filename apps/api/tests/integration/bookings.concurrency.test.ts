import { BookingStatus, Role } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { signAuthToken } from '../../src/utils/jwt';
import { createTestEvent, createTestUser, resetDatabase } from '../helpers/db';

const app = createApp();

describe('Concurrent Ticket Booking Safety (PostgreSQL)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('prevents overselling when two users simultaneously request 4 seats out of 5 available', async () => {
    const event = await createTestEvent({
      eventCode: 'CONC-5-SEATS',
      totalSeats: 5,
      availableSeats: 5,
    });

    const userA = await createTestUser({ email: 'conc-a@example.com', role: Role.USER });
    const userB = await createTestUser({ email: 'conc-b@example.com', role: Role.USER });

    const tokenA = signAuthToken({ sub: userA.id, email: userA.email, role: userA.role });
    const tokenB = signAuthToken({ sub: userB.id, email: userB.email, role: userB.role });

    const [resA, resB] = await Promise.all([
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ tickets: 4 }),
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ tickets: 4 }),
    ]);

    const responses = [resA, resB];
    const successes = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(successes).toHaveLength(1);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].body.code).toBe('INSUFFICIENT_SEATS');

    const refreshedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(refreshedEvent?.availableSeats).toBe(1);
    expect(refreshedEvent?.totalSeats).toBe(5);

    const confirmedSum = await prisma.booking.aggregate({
      where: { eventId: event.id, status: BookingStatus.CONFIRMED },
      _sum: { tickets: true },
    });
    expect(confirmedSum._sum.tickets).toBe(4);
  });

  it('allows only 3 winners when 12 users simultaneously compete for the final 3 seats', async () => {
    const event = await createTestEvent({
      eventCode: 'CONC-FINAL-3',
      totalSeats: 10,
      availableSeats: 3,
    });

    const users = await Promise.all(
      Array.from({ length: 12 }, (_, idx) =>
        createTestUser({ email: `racer-${idx}@example.com`, role: Role.USER }),
      ),
    );

    const results = await Promise.all(
      users.map((user) => {
        const token = signAuthToken({ sub: user.id, email: user.email, role: user.role });
        return request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets: 1 });
      }),
    );

    const successes = results.filter((r) => r.status === 201);
    const failures = results.filter((r) => r.status === 409);

    expect(successes).toHaveLength(3);
    expect(failures).toHaveLength(9);

    const refreshedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(refreshedEvent?.availableSeats).toBe(0);

    const confirmedSum = await prisma.booking.aggregate({
      where: { eventId: event.id, status: BookingStatus.CONFIRMED },
      _sum: { tickets: true },
    });
    expect(confirmedSum._sum.tickets).toBe(3);
  });
});
