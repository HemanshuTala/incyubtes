import { NextFunction, Request, Response } from 'express';
import { eventService } from '../services/event.service';
import { sendSuccess } from '../utils/apiResponse';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
  uuidParamSchema,
} from '../validators/event.validator';

export const eventController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = req.query.page ? Number(req.query.page) : 1;
      const limit = req.query.limit ? Number(req.query.limit) : 12;
      const includePast = req.query.includePast === 'true';

      const data = await eventService.listUpcomingEvents({ page, limit, includePast });
      sendSuccess(res, 200, 'Events fetched successfully', data);
    } catch (error) {
      next(error);
    }
  },

  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filters = searchEventsSchema.parse(req.query);
      const data = await eventService.searchEvents(filters);
      sendSuccess(res, 200, 'Events filtered successfully', data);
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = uuidParamSchema.parse(req.params.id);
      const event = await eventService.getEventById(id);
      sendSuccess(res, 200, 'Event details fetched successfully', { event });
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const input = createEventSchema.parse(req.body);
      const event = await eventService.createEvent(input);
      sendSuccess(res, 201, 'Event created successfully', { event });
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = uuidParamSchema.parse(req.params.id);
      const input = updateEventSchema.parse(req.body);
      const event = await eventService.updateEvent(id, input);
      sendSuccess(res, 200, 'Event updated successfully', { event });
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = uuidParamSchema.parse(req.params.id);
      const result = await eventService.deleteEvent(id);
      const message =
        result.activeConfirmedBookings > 0
          ? 'Event archived; existing confirmed bookings remain preserved in booking history'
          : 'Event deleted successfully';
      sendSuccess(res, 200, message, result);
    } catch (error) {
      next(error);
    }
  },

  async addSeats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = uuidParamSchema.parse(req.params.id);
      const input = addSeatsSchema.parse(req.body);
      const event = await eventService.addSeats(id, input.seats);
      sendSuccess(res, 200, `Added ${input.seats} seats successfully`, { event });
    } catch (error) {
      next(error);
    }
  },
};
