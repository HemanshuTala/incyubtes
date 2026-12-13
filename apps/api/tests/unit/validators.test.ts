import { describe, expect, it } from 'vitest';
import { createBookingSchema } from '../../src/validators/booking.validator';
import {
  addSeatsSchema,
  createEventSchema,
  normalizeEventCode,
  searchEventsSchema,
} from '../../src/validators/event.validator';

describe('Backend Validators Unit Tests', () => {
  it('normalizes event codes consistently', () => {
    expect(normalizeEventCode('  evt-2026-abc ')).toBe('EVT-2026-ABC');
  });

  it('rejects endAt earlier than startAt on createEventSchema', () => {
    const result = createEventSchema.safeParse({
      eventCode: 'UNIT-1',
      name: 'Sample Event',
      description: 'Detailed description of more than 10 characters.',
      venue: 'Auditorium',
      category: 'CONCERT',
      startAt: '2026-12-20T18:00:00Z',
      endAt: '2026-12-20T16:00:00Z',
      ticketPrice: 100,
      totalSeats: 50,
    });
    expect(result.success).toBe(false);
  });

  it('validates booking ticket quantity strictly as positive integer', () => {
    expect(createBookingSchema.safeParse({ tickets: 1 }).success).toBe(true);
    expect(createBookingSchema.safeParse({ tickets: 0 }).success).toBe(false);
    expect(createBookingSchema.safeParse({ tickets: -3 }).success).toBe(false);
    expect(createBookingSchema.safeParse({ tickets: 2.5 }).success).toBe(false);
  });

  it('validates addSeatsSchema strictly as positive integer', () => {
    expect(addSeatsSchema.safeParse({ seats: 25 }).success).toBe(true);
    expect(addSeatsSchema.safeParse({ seats: 0 }).success).toBe(false);
    expect(addSeatsSchema.safeParse({ seats: 1.2 }).success).toBe(false);
  });

  it('expands YYYY-MM-DD endDate to end of UTC day in searchEventsSchema', () => {
    const parsed = searchEventsSchema.parse({
      startDate: '2026-12-20',
      endDate: '2026-12-20',
    });
    expect(parsed.startDate?.toISOString()).toBe('2026-12-20T00:00:00.000Z');
    expect(parsed.endDate?.toISOString()).toBe('2026-12-20T23:59:59.999Z');
  });
});
