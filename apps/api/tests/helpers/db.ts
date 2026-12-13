import bcrypt from 'bcryptjs';
import { EventCategory, Role } from '@prisma/client';
import { prisma } from '../../src/config/prisma';

export async function resetDatabase(): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "bookings", "events", "users" RESTART IDENTITY CASCADE',
  );
}

export async function createTestUser(overrides?: {
  name?: string;
  email?: string;
  password?: string;
  role?: Role;
}) {
  const password = overrides?.password ?? 'Password@123';
  const passwordHash = await bcrypt.hash(password, 10);

  return prisma.user.create({
    data: {
      name: overrides?.name ?? 'Test User',
      email: (overrides?.email ?? `user-${Date.now()}-${Math.random()}@example.com`)
        .trim()
        .toLowerCase(),
      passwordHash,
      role: overrides?.role ?? Role.USER,
    },
  });
}

export async function createTestEvent(overrides?: {
  eventCode?: string;
  name?: string;
  description?: string;
  venue?: string;
  category?: EventCategory;
  startAt?: Date;
  endAt?: Date | null;
  ticketPrice?: string;
  totalSeats?: number;
  availableSeats?: number;
  deletedAt?: Date | null;
}) {
  const startAt = overrides?.startAt ?? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const totalSeats = overrides?.totalSeats ?? 100;
  const availableSeats = overrides?.availableSeats ?? totalSeats;

  return prisma.event.create({
    data: {
      eventCode:
        overrides?.eventCode ??
        `EVT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      name: overrides?.name ?? 'Test Concert Event',
      description:
        overrides?.description ?? 'A live concert event for automated integration tests.',
      venue: overrides?.venue ?? 'Main Auditorium',
      category: overrides?.category ?? EventCategory.CONCERT,
      startAt,
      endAt:
        overrides?.endAt === undefined
          ? new Date(startAt.getTime() + 2 * 60 * 60 * 1000)
          : overrides.endAt,
      ticketPrice: overrides?.ticketPrice ?? '500.00',
      totalSeats,
      availableSeats,
      deletedAt: overrides?.deletedAt ?? null,
    },
  });
}
