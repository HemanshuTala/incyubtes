import { Prisma } from '@prisma/client';
import { AppError } from '../errors/AppError';
import { eventRepository, serializeEvent, SerializedEvent } from '../repositories/event.repository';
import {
  CreateEventInput,
  SearchEventsInput,
  UpdateEventInput,
} from '../validators/event.validator';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const eventService = {
  async listUpcomingEvents(options: {
    page?: number;
    limit?: number;
    includePast?: boolean;
  }): Promise<{ events: SerializedEvent[]; pagination: PaginationMeta }> {
    const page = Math.max(1, options.page ?? 1);
    const limit = Math.min(50, Math.max(1, options.limit ?? 12));
    const includePast = Boolean(options.includePast);

    const { events, total } = await eventRepository.listEvents({ page, limit, includePast });

    return {
      events: events.map(serializeEvent),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async searchEvents(
    filters: SearchEventsInput,
  ): Promise<{ events: SerializedEvent[]; pagination: PaginationMeta }> {
    const { events, total } = await eventRepository.searchEvents(filters);

    return {
      events: events.map(serializeEvent),
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / filters.limit)),
      },
    };
  },

  async getEventById(id: string): Promise<SerializedEvent> {
    const event = await eventRepository.findActiveById(id);
    if (!event) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }
    return serializeEvent(event);
  },

  async createEvent(input: CreateEventInput): Promise<SerializedEvent> {
    const existing = await eventRepository.findByCodeCaseInsensitive(input.eventCode);
    if (existing) {
      throw new AppError('An event with this event code already exists', 409, 'EVENT_CODE_EXISTS');
    }

    const created = await eventRepository.createEvent({
      eventCode: input.eventCode,
      name: input.name,
      description: input.description,
      venue: input.venue,
      imageUrl: input.imageUrl ?? null,
      category: input.category,
      startAt: input.startAt,
      endAt: input.endAt ?? null,
      ticketPrice: new Prisma.Decimal(input.ticketPrice.toFixed(2)),
      totalSeats: input.totalSeats,
      availableSeats: input.totalSeats,
    });

    return serializeEvent(created);
  },

  async updateEvent(id: string, input: UpdateEventInput): Promise<SerializedEvent> {
    const existing = await eventRepository.findActiveById(id);
    if (!existing) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    if (input.eventCode && input.eventCode !== existing.eventCode) {
      const codeCollision = await eventRepository.findByCodeCaseInsensitive(input.eventCode, id);
      if (codeCollision) {
        throw new AppError(
          'An event with this event code already exists',
          409,
          'EVENT_CODE_EXISTS',
        );
      }
    }

    const effectiveStartAt = input.startAt ?? existing.startAt;
    const effectiveEndAt = input.endAt === undefined ? existing.endAt : input.endAt;
    if (effectiveEndAt && effectiveEndAt <= effectiveStartAt) {
      throw new AppError('End date/time must be after start date/time', 400, 'VALIDATION_ERROR');
    }

    if (input.startAt && input.startAt <= new Date()) {
      const confirmedBookings = await eventRepository.countConfirmedBookings(id);
      if (confirmedBookings > 0) {
        throw new AppError(
          'Cannot move event start time into the past while confirmed bookings exist',
          409,
          'CANNOT_BACKDATE_BOOKED_EVENT',
        );
      }
    }

    let updatedAvailableSeats: number | undefined;
    if (input.totalSeats !== undefined) {
      const bookedSeats = existing.totalSeats - existing.availableSeats;
      if (input.totalSeats < bookedSeats) {
        throw new AppError(
          `Total seats cannot be reduced below already booked seats (${bookedSeats})`,
          409,
          'SEATS_BELOW_BOOKED_COUNT',
        );
      }
      updatedAvailableSeats = input.totalSeats - bookedSeats;
    }

    const updated = await eventRepository.updateEvent(id, {
      ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.venue !== undefined ? { venue: input.venue } : {}),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl ?? null } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.startAt !== undefined ? { startAt: input.startAt } : {}),
      ...(input.endAt !== undefined ? { endAt: input.endAt } : {}),
      ...(input.ticketPrice !== undefined
        ? { ticketPrice: new Prisma.Decimal(input.ticketPrice.toFixed(2)) }
        : {}),
      ...(input.totalSeats !== undefined
        ? { totalSeats: input.totalSeats, availableSeats: updatedAvailableSeats }
        : {}),
    });

    return serializeEvent(updated);
  },

  async deleteEvent(id: string): Promise<{
    event: SerializedEvent;
    activeConfirmedBookings: number;
  }> {
    const existing = await eventRepository.findActiveById(id);
    if (!existing) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }

    const activeConfirmedBookings = await eventRepository.countConfirmedBookings(id);
    const deleted = await eventRepository.softDeleteEvent(id);

    return {
      event: serializeEvent(deleted),
      activeConfirmedBookings,
    };
  },

  async addSeats(id: string, seats: number): Promise<SerializedEvent> {
    const updated = await eventRepository.addSeatsAtomically(id, seats);
    if (!updated) {
      throw new AppError('Event not found', 404, 'EVENT_NOT_FOUND');
    }
    return serializeEvent(updated);
  },
};
