import { EventCategory } from '@prisma/client';
import { z } from 'zod';

export function normalizeEventCode(code: string): string {
  return code.trim().toUpperCase();
}

export const uuidParamSchema = z.string().uuid('Invalid resource ID format');

const optionalImageUrl = z
  .union([z.string().trim().url('Image URL must be a valid URL'), z.literal('')])
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined));

export const createEventSchema = z
  .object({
    eventCode: z
      .string()
      .trim()
      .min(2, 'Event code must be at least 2 characters')
      .max(64, 'Event code must not exceed 64 characters')
      .transform(normalizeEventCode),
    name: z.string().trim().min(2, 'Event name must be at least 2 characters').max(200),
    description: z.string().trim().min(10, 'Description must be at least 10 characters').max(5000),
    venue: z.string().trim().min(2, 'Venue must be at least 2 characters').max(200),
    imageUrl: optionalImageUrl,
    category: z.nativeEnum(EventCategory),
    startAt: z.coerce.date({ message: 'Valid start date/time is required' }),
    endAt: z.coerce.date().optional().nullable(),
    ticketPrice: z.coerce
      .number()
      .min(0, 'Ticket price cannot be negative')
      .refine((val) => Number.isFinite(val), 'Ticket price must be a finite number')
      .refine(
        (val) => Math.round(val * 100) === val * 100,
        'Ticket price can have at most two decimal places',
      ),
    totalSeats: z
      .number({ message: 'Total seats must be a number' })
      .int('Total seats must be a whole integer')
      .min(0, 'Total seats cannot be negative'),
  })
  .refine((data) => !data.endAt || data.endAt > data.startAt, {
    message: 'End date/time must be after start date/time',
    path: ['endAt'],
  });

export const updateEventSchema = z
  .object({
    eventCode: z
      .string()
      .trim()
      .min(2, 'Event code must be at least 2 characters')
      .max(64, 'Event code must not exceed 64 characters')
      .transform(normalizeEventCode)
      .optional(),
    name: z.string().trim().min(2).max(200).optional(),
    description: z.string().trim().min(10).max(5000).optional(),
    venue: z.string().trim().min(2).max(200).optional(),
    imageUrl: optionalImageUrl.nullable(),
    category: z.nativeEnum(EventCategory).optional(),
    startAt: z.coerce.date().optional(),
    endAt: z.coerce.date().optional().nullable(),
    ticketPrice: z.coerce
      .number()
      .min(0, 'Ticket price cannot be negative')
      .refine((val) => Number.isFinite(val), 'Ticket price must be a finite number')
      .refine(
        (val) => Math.round(val * 100) === val * 100,
        'Ticket price can have at most two decimal places',
      )
      .optional(),
    totalSeats: z
      .number()
      .int('Total seats must be a whole integer')
      .min(0, 'Total seats cannot be negative')
      .optional(),
  })
  .refine((data) => !data.endAt || !data.startAt || data.endAt > data.startAt, {
    message: 'End date/time must be after start date/time',
    path: ['endAt'],
  });

export const addSeatsSchema = z.object({
  seats: z
    .number({ message: 'Seats must be a number' })
    .int('Seats to add must be an integer')
    .min(1, 'Must add at least 1 seat'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
