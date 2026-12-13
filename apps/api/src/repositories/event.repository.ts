import { BookingStatus, Event, EventCategory, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

export interface SerializedEvent {
  id: string;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  imageUrl: string | null;
  category: EventCategory;
  startAt: Date;
  endAt: Date | null;
  ticketPrice: string;
  totalSeats: number;
  availableSeats: number;
  createdAt: Date;
  updatedAt: Date;
}

export function serializeEvent(event: Event): SerializedEvent {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    description: event.description,
    venue: event.venue,
    imageUrl: event.imageUrl,
    category: event.category,
    startAt: event.startAt,
    endAt: event.endAt,
    ticketPrice: event.ticketPrice.toFixed(2),
    totalSeats: event.totalSeats,
    availableSeats: event.availableSeats,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

export const eventRepository = {
  async findActiveById(id: string): Promise<Event | null> {
    return prisma.event.findFirst({
      where: {
        id,
        deletedAt: null,
      },
    });
  },

  async findByCodeCaseInsensitive(eventCode: string, excludeId?: string): Promise<Event | null> {
    return prisma.event.findFirst({
      where: {
        eventCode: {
          equals: eventCode.trim(),
          mode: 'insensitive',
        },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  },

  async listEvents(options: {
    page: number;
    limit: number;
    includePast: boolean;
  }): Promise<{ events: Event[]; total: number }> {
    const where: Prisma.EventWhereInput = {
      deletedAt: null,
      ...(options.includePast ? {} : { startAt: { gte: new Date() } }),
    };

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        orderBy: { startAt: 'asc' },
        skip: (options.page - 1) * options.limit,
        take: options.limit,
      }),
      prisma.event.count({ where }),
    ]);

    return { events, total };
  },

  async searchEvents(filters: {
    q?: string;
    name?: string;
    venue?: string;
    category?: EventCategory;
    startDate?: Date;
    endDate?: Date;
    minPrice?: number;
    maxPrice?: number;
    includePast: boolean;
    page: number;
    limit: number;
    sortBy: 'startAt' | 'ticketPrice' | 'name' | 'availableSeats';
    sortOrder: 'asc' | 'desc';
  }): Promise<{ events: Event[]; total: number }> {
    const andConditions: Prisma.EventWhereInput[] = [{ deletedAt: null }];

    if (!filters.includePast && !filters.startDate) {
      andConditions.push({ startAt: { gte: new Date() } });
    }

    if (filters.q) {
      andConditions.push({
        OR: [
          { name: { contains: filters.q, mode: 'insensitive' } },
          { venue: { contains: filters.q, mode: 'insensitive' } },
          { eventCode: { contains: filters.q, mode: 'insensitive' } },
          { description: { contains: filters.q, mode: 'insensitive' } },
        ],
      });
    }

    if (filters.name) {
      andConditions.push({ name: { contains: filters.name, mode: 'insensitive' } });
    }

    if (filters.venue) {
      andConditions.push({ venue: { contains: filters.venue, mode: 'insensitive' } });
    }

    if (filters.category) {
      andConditions.push({ category: filters.category });
    }

    if (filters.startDate || filters.endDate) {
      andConditions.push({
        startAt: {
          ...(filters.startDate ? { gte: filters.startDate } : {}),
          ...(filters.endDate ? { lte: filters.endDate } : {}),
        },
      });
    }

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      andConditions.push({
        ticketPrice: {
          ...(filters.minPrice !== undefined
            ? { gte: new Prisma.Decimal(filters.minPrice.toFixed(2)) }
            : {}),
          ...(filters.maxPrice !== undefined
            ? { lte: new Prisma.Decimal(filters.maxPrice.toFixed(2)) }
            : {}),
        },
      });
    }

    const where: Prisma.EventWhereInput = { AND: andConditions };

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        orderBy: { [filters.sortBy]: filters.sortOrder },
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
      }),
      prisma.event.count({ where }),
    ]);

    return { events, total };
  },

  async createEvent(data: Prisma.EventCreateInput): Promise<Event> {
    return prisma.event.create({ data });
  },

  async updateEvent(id: string, data: Prisma.EventUpdateInput): Promise<Event> {
    return prisma.event.update({
      where: { id },
      data,
    });
  },

  async countConfirmedBookings(eventId: string): Promise<number> {
    return prisma.booking.count({
      where: {
        eventId,
        status: BookingStatus.CONFIRMED,
      },
    });
  },

  async softDeleteEvent(id: string): Promise<Event> {
    return prisma.event.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });
  },

  async addSeatsAtomically(id: string, seats: number): Promise<Event | null> {
    return prisma.$transaction(
      async (tx) => {
        const updatedCount = await tx.$executeRaw`
        UPDATE "events"
        SET "total_seats" = "total_seats" + ${seats},
            "available_seats" = "available_seats" + ${seats},
            "updated_at" = NOW()
        WHERE "id" = ${id}::uuid
          AND "deleted_at" IS NULL
      `;

        if (updatedCount === 0) {
          return null;
        }

        return tx.event.findUnique({ where: { id } });
      },
      { maxWait: 10_000, timeout: 15_000 },
    );
  },
};
