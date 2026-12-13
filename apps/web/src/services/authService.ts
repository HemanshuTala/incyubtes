import { ApiSuccessResponse, User } from '../types/api';
import { apiClient, extractApiError, setAccessToken } from './apiClient';

export interface AuthPayload {
  user: User;
  token: string;
}

export const authService = {
  async register(input: { name: string; email: string; password: string }): Promise<AuthPayload> {
    try {
      const response = await apiClient.post<ApiSuccessResponse<AuthPayload>>(
        '/auth/register',
        input,
      );
      setAccessToken(response.data.data.token);
      return response.data.data;
    } catch (error) {
      throw extractApiError(error);
    }
  },

  async login(input: { email: string; password: string }): Promise<AuthPayload> {
    try {
      const response = await apiClient.post<ApiSuccessResponse<AuthPayload>>('/auth/login', input);
      setAccessToken(response.data.data.token);
      return response.data.data;
    } catch (error) {
      throw extractApiError(error);
    }
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } catch (error) {
      throw extractApiError(error);
    } finally {
      setAccessToken(null);
    }
  },

  async me(): Promise<User | null> {
    try {
      const response =
        await apiClient.get<ApiSuccessResponse<{ user: User | null }>>('/auth/session');
      return response.data.data.user;
    } catch (error) {
      const apiErr = extractApiError(error);
      if (apiErr.status === 401) {
        return null;
      }
      throw apiErr;
    }
  },
};
