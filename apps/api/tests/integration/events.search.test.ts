import { EventCategory } from '@prisma/client';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { createTestEvent, resetDatabase } from '../helpers/db';

const app = createApp();

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await resetDatabase();

    const now = Date.now();
    await createTestEvent({
      eventCode: 'SRC-CON-1',
      name: 'Midnight Jazz Collective',
      venue: 'Blue Note Hall, Mumbai',
      category: EventCategory.CONCERT,
      startAt: new Date(now + 5 * 24 * 60 * 60 * 1000),
      ticketPrice: '1200.00',
      totalSeats: 100,
    });
    await createTestEvent({
      eventCode: 'SRC-CNF-1',
      name: 'Distributed Systems Conference',
      venue: 'Tech Concourse, Bengaluru',
      category: EventCategory.CONFERENCE,
      startAt: new Date(now + 12 * 24 * 60 * 60 * 1000),
      ticketPrice: '3500.00',
      totalSeats: 200,
    });
    await createTestEvent({
      eventCode: 'SRC-THE-1',
      name: 'Hamlet Reimagined',
      venue: 'Prithvi Theatre, Mumbai',
      category: EventCategory.THEATRE,
      startAt: new Date(now + 20 * 24 * 60 * 60 * 1000),
      ticketPrice: '800.00',
      totalSeats: 150,
    });
    await createTestEvent({
      eventCode: 'SRC-DEL-1',
      name: 'Deleted Jazz Show',
      venue: 'Mumbai',
      category: EventCategory.CONCERT,
      startAt: new Date(now + 6 * 24 * 60 * 60 * 1000),
      ticketPrice: '500.00',
      deletedAt: new Date(),
    });
  });

  it('filters events by name case-insensitively and excludes deleted events', async () => {
    const response = await request(app).get('/api/events/search').query({ name: 'jazz' });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.events).toHaveLength(1);
    expect(response.body.data.events[0].eventCode).toBe('SRC-CON-1');
  });

  it('filters events by venue case-insensitively', async () => {
    const response = await request(app).get('/api/events/search').query({ venue: 'mumbai' });

    expect(response.status).toBe(200);
    expect(response.body.data.events).toHaveLength(2);
  });

  it('filters events by category', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .query({ category: EventCategory.CONFERENCE });

    expect(response.status).toBe(200);
    expect(response.body.data.events).toHaveLength(1);
    expect(response.body.data.events[0].eventCode).toBe('SRC-CNF-1');
  });

  it('filters events by date range', async () => {
    const startDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
    const endDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString();

    const response = await request(app)
      .get('/api/events/search')
      .query({ startDate, endDate });

    expect(response.status).toBe(200);
    expect(response.body.data.events).toHaveLength(1);
    expect(response.body.data.events[0].eventCode).toBe('SRC-CNF-1');
  });

  it('filters events by price range and supports sorting', async () => {
    const response = await request(app).get('/api/events/search').query({
      minPrice: 900,
      maxPrice: 4000,
      sortBy: 'ticketPrice',
      sortOrder: 'desc',
    });

    expect(response.status).toBe(200);
    expect(response.body.data.events).toHaveLength(2);
    expect(response.body.data.events[0].eventCode).toBe('SRC-CNF-1');
    expect(response.body.data.events[1].eventCode).toBe('SRC-CON-1');
  });

  it('paginates results and returns pagination metadata', async () => {
    const page1 = await request(app)
      .get('/api/events/search')
      .query({ page: 1, limit: 2, sortBy: 'startAt', sortOrder: 'asc' });

    expect(page1.status).toBe(200);
    expect(page1.body.data.events).toHaveLength(2);
    expect(page1.body.data.pagination).toEqual({
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
    });

    const page2 = await request(app)
      .get('/api/events/search')
      .query({ page: 2, limit: 2, sortBy: 'startAt', sortOrder: 'asc' });

    expect(page2.status).toBe(200);
    expect(page2.body.data.events).toHaveLength(1);
    expect(page2.body.data.events[0].eventCode).toBe('SRC-THE-1');
  });

  it('rejects invalid price range or excessive page limit', async () => {
    const badRange = await request(app)
      .get('/api/events/search')
      .query({ minPrice: 2000, maxPrice: 500 });
    expect(badRange.status).toBe(400);

    const badLimit = await request(app).get('/api/events/search').query({ limit: 500 });
    expect(badLimit.status).toBe(400);
  });
});
