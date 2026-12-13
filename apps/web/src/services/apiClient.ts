import axios, { AxiosError } from 'axios';
import { ApiErrorResponse } from '../types/api';

const baseURL = import.meta.env.VITE_API_URL || '/api';

export const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Array<{ field: string; message: string }>;

  constructor(
    message: string,
    status: number,
    code: string,
    details?: Array<{ field: string; message: string }>,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function extractApiError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) {
    return error;
  }
  if (error instanceof AxiosError) {
    const status = error.response?.status ?? 500;
    const payload = error.response?.data as ApiErrorResponse | undefined;
    return new ApiClientError(
      payload?.message || 'Unable to complete request. Please try again.',
      status,
      payload?.code || 'REQUEST_FAILED',
      payload?.details,
    );
  }
  if (error instanceof Error) {
    return new ApiClientError(error.message, 500, 'UNKNOWN_ERROR');
  }
  return new ApiClientError('An unexpected error occurred', 500, 'UNKNOWN_ERROR');
}
