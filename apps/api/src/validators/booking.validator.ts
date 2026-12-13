import { z } from 'zod';

export const createBookingSchema = z.object({
  tickets: z
    .number({ message: 'Ticket quantity must be a number' })
    .int('Ticket quantity must be a whole integer')
    .min(1, 'You must book at least 1 ticket'),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
