import {
  ApiSuccessResponse,
  EventCategory,
  EventItem,
  EventSearchParams,
  PaginationMeta,
} from '../types/api';
import { apiClient, extractApiError } from './apiClient';

export interface EventsListResponse {
  events: EventItem[];
  pagination: PaginationMeta;
}

export interface EventMutationPayload {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  imageUrl?: string;
  category: EventCategory;
  startAt: string;
  endAt?: string | null;
  ticketPrice: number;
  totalSeats: number;
}

export const eventService = {
  async listEvents(params?: {
    page?: number;
    limit?: number;
    includePast?: boolean;
  }): Promise<EventsListResponse> {
    try {
      const response = await apiClient.get<ApiSuccessResponse<EventsListResponse>>('/events', {
        params,
      });
      return response.data.data;
    } catch (error) {
      throw extractApiError(error);
    }
  },

  async searchEvents(params: EventSearchParams): Promise<EventsListResponse> {
    try {
      const cleanParams: Record<string, string | number | boolean> = {};
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          cleanParams[key] = value;
        }
      });
      const response = await apiClient.get<ApiSuccessResponse<EventsListResponse>>(
        '/events/search',
        { params: cleanParams },
      );
      return response.data.data;
    } catch (error) {
      throw extractApiError(error);
    }
  },

  async getEventById(id: string): Promise<EventItem> {
    try {
      const response = await apiClient.get<ApiSuccessResponse<{ event: EventItem }>>(
        `/events/${id}`,
      );
      return response.data.data.event;
    } catch (error) {
      throw extractApiError(error);
    }
  },

  async createEvent(payload: EventMutationPayload): Promise<EventItem> {
    try {
      const response = await apiClient.post<ApiSuccessResponse<{ event: EventItem }>>(
        '/events',
        payload,
      );
      return response.data.data.event;
    } catch (error) {
      throw extractApiError(error);
    }
  },

  async updateEvent(id: string, payload: Partial<EventMutationPayload>): Promise<EventItem> {
    try {
      const response = await apiClient.put<ApiSuccessResponse<{ event: EventItem }>>(
        `/events/${id}`,
        payload,
      );
      return response.data.data.event;
    } catch (error) {
      throw extractApiError(error);
    }
  },

  async deleteEvent(
    id: string,
  ): Promise<{ event: EventItem; activeConfirmedBookings: number; message: string }> {
    try {
      const response = await apiClient.delete<
        ApiSuccessResponse<{ event: EventItem; activeConfirmedBookings: number }>
      >(`/events/${id}`);
      return {
        ...response.data.data,
        message: response.data.message,
      };
    } catch (error) {
      throw extractApiError(error);
    }
  },

  async addSeats(id: string, seats: number): Promise<EventItem> {
    try {
      const response = await apiClient.post<ApiSuccessResponse<{ event: EventItem }>>(
        `/events/${id}/add-seats`,
        { seats },
      );
      return response.data.data.event;
    } catch (error) {
      throw extractApiError(error);
    }
  },
};
