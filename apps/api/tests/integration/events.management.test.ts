import { Role } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { signAuthToken } from '../../src/utils/jwt';
import { createTestEvent, createTestUser, resetDatabase } from '../helpers/db';

const app = createApp();

describe('Event Management & Admin Authorization', () => {
  let adminToken: string;
  let userToken: string;
  let regularUserId: string;

  beforeEach(async () => {
    await resetDatabase();
    const admin = await createTestUser({
      name: 'Admin User',
      email: 'admin@example.com',
      role: Role.ADMIN,
    });
    const user = await createTestUser({
      name: 'Regular User',
      email: 'user@example.com',
      role: Role.USER,
    });
    regularUserId = user.id;
    adminToken = signAuthToken({ sub: admin.id, email: admin.email, role: admin.role });
    userToken = signAuthToken({ sub: user.id, email: user.email, role: user.role });
  });

  const validEventPayload = () => ({
    eventCode: '  con-2026-01 ',
    name: 'Autumn Philharmonic Night',
    description: 'An orchestral gala featuring contemporary acoustic works.',
    venue: 'Symphony Hall',
    category: 'CONCERT',
    startAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
    endAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 1499.5,
    totalSeats: 200,
  });

  it('allows ADMIN to create an event and normalizes eventCode', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(validEventPayload());

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.event).toMatchObject({
      eventCode: 'CON-2026-01',
      name: 'Autumn Philharmonic Night',
      totalSeats: 200,
      availableSeats: 200,
      ticketPrice: '1499.50',
    });
  });

  it('rejects event creation by normal USER (403) and unauthenticated caller (401)', async () => {
    const unauthRes = await request(app).post('/api/events').send(validEventPayload());
    expect(unauthRes.status).toBe(401);

    const userRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(validEventPayload());
    expect(userRes.status).toBe(403);
    expect(userRes.body.code).toBe('FORBIDDEN');
  });

  it('rejects duplicate event code including case variations', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(validEventPayload());

    const dupRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...validEventPayload(),
        eventCode: 'Con-2026-01',
      });

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.code).toBe('EVENT_CODE_EXISTS');
  });

  it('rejects negative price and invalid seat count on creation', async () => {
    const badPrice = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validEventPayload(), ticketPrice: -50 });
    expect(badPrice.status).toBe(400);

    const badSeats = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validEventPayload(), totalSeats: -5 });
    expect(badSeats.status).toBe(400);

    const decimalSeats = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validEventPayload(), totalSeats: 12.5 });
    expect(decimalSeats.status).toBe(400);
  });

  it('allows ADMIN to update an event without overwriting availableSeats', async () => {
    const event = await createTestEvent({
      eventCode: 'UPD-001',
      totalSeats: 100,
      availableSeats: 65,
      ticketPrice: '500.00',
    });

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Updated Gala Title',
        ticketPrice: 750,
      });

    expect(response.status).toBe(200);
    expect(response.body.data.event.name).toBe('Updated Gala Title');
    expect(response.body.data.event.ticketPrice).toBe('750.00');
    expect(response.body.data.event.availableSeats).toBe(65);
    expect(response.body.data.event.totalSeats).toBe(100);
  });

  it('rejects updating an event to another event code (case-insensitive) and rejects USER updates', async () => {
    const eventA = await createTestEvent({ eventCode: 'CODE-A' });
    const eventB = await createTestEvent({ eventCode: 'CODE-B' });

    const userRes = await request(app)
      .put(`/api/events/${eventA.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked' });
    expect(userRes.status).toBe(403);

    const dupCodeRes = await request(app)
      .put(`/api/events/${eventB.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'code-a' });
    expect(dupCodeRes.status).toBe(409);
    expect(dupCodeRes.body.code).toBe('EVENT_CODE_EXISTS');
  });

  it('prevents moving startAt to the past when confirmed bookings exist', async () => {
    const event = await createTestEvent({
      eventCode: 'PAST-GUARD-1',
      totalSeats: 50,
      availableSeats: 48,
    });
    await prisma.booking.create({
      data: {
        userId: regularUserId,
        eventId: event.id,
        tickets: 2,
        unitPriceAtBooking: '500.00',
        totalPrice: '1000.00',
        status: 'CONFIRMED',
      },
    });

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        startAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      });

    expect(response.status).toBe(409);
    expect(response.body.code).toBe('CANNOT_BACKDATE_BOOKED_EVENT');
  });

  it('allows ADMIN to soft-delete an event and hides it from discovery while keeping booking history', async () => {
    const event = await createTestEvent({
      eventCode: 'DEL-001',
      totalSeats: 40,
      availableSeats: 38,
    });
    const booking = await prisma.booking.create({
      data: {
        userId: regularUserId,
        eventId: event.id,
        tickets: 2,
        unitPriceAtBooking: '500.00',
        totalPrice: '1000.00',
        status: 'CONFIRMED',
      },
    });

    const userDelRes = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(userDelRes.status).toBe(403);

    const delRes = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(delRes.status).toBe(200);
    expect(delRes.body.success).toBe(true);
    expect(delRes.body.data.activeConfirmedBookings).toBe(1);

    const listRes = await request(app).get('/api/events');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.events.some((e: { id: string }) => e.id === event.id)).toBe(false);

    const detailRes = await request(app).get(`/api/events/${event.id}`);
    expect(detailRes.status).toBe(404);

    const preservedBooking = await prisma.booking.findUnique({ where: { id: booking.id } });
    expect(preservedBooking).not.toBeNull();
  });

  it('allows ADMIN to add seats atomically and rejects invalid seat amounts or non-admin users', async () => {
    const event = await createTestEvent({
      eventCode: 'SEATS-01',
      totalSeats: 100,
      availableSeats: 25,
    });

    const userRes = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 50 });
    expect(userRes.status).toBe(403);

    for (const invalidSeats of [0, -10, 5.5]) {
      const invalidRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: invalidSeats });
      expect(invalidRes.status).toBe(400);
    }

    const validRes = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(validRes.status).toBe(200);
    expect(validRes.body.data.event.totalSeats).toBe(150);
    expect(validRes.body.data.event.availableSeats).toBe(75);
  });
});
