import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProtectedRoute } from '../../src/components/ProtectedRoute';
import { AuthProvider } from '../../src/context/AuthContext';
import { AdminEventFormPage } from '../../src/pages/AdminEventFormPage';
import { authService } from '../../src/services/authService';
import { eventService } from '../../src/services/eventService';

vi.mock('../../src/services/authService', () => ({
  authService: {
    me: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock('../../src/services/eventService', () => ({
  eventService: {
    createEvent: vi.fn(),
    updateEvent: vi.fn(),
    getEventById: vi.fn(),
  },
}));

describe('Admin Authorization UI and Event Form', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('blocks non-admin USER from ADMIN protected routes', async () => {
    vi.mocked(authService.me).mockResolvedValue({
      id: 'u1',
      name: 'Regular User',
      email: 'user@example.com',
      role: 'USER',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin']}>
            <Routes>
              <Route path="/" element={<div>Public Home</div>} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAdmin>
                    <div>Secret Admin Workspace</div>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByText(/public home/i)).toBeInTheDocument();
    expect(screen.queryByText(/secret admin workspace/i)).not.toBeInTheDocument();
  });

  it('validates and submits AdminEventFormPage for event creation', async () => {
    const user = userEvent.setup();
    vi.mocked(authService.me).mockResolvedValue({
      id: 'a1',
      name: 'Admin',
      email: 'admin@example.com',
      role: 'ADMIN',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    vi.mocked(eventService.createEvent).mockResolvedValue({
      id: 'new-evt',
      eventCode: 'ADM-2026',
      name: 'Design Architecture Forum',
      description: 'Full day architecture showcase with live reviews.',
      venue: 'Civic Theatre, Pune',
      imageUrl: null,
      category: 'CONFERENCE',
      startAt: '2027-01-15T10:00:00.000Z',
      endAt: null,
      ticketPrice: '1999.00',
      totalSeats: 150,
      availableSeats: 150,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin/events/new']}>
            <Routes>
              <Route path="/admin/events/new" element={<AdminEventFormPage />} />
              <Route path="/admin" element={<div>Admin Dashboard</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>,
    );

    await user.click(screen.getByRole('button', { name: /publish event/i }));
    expect(
      await screen.findByText(/event code must be at least 2 characters/i),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/event code/i), 'ADM-2026');
    await user.type(screen.getByLabelText(/event title/i), 'Design Architecture Forum');
    await user.type(screen.getByLabelText(/venue/i), 'Civic Theatre, Pune');
    await user.selectOptions(screen.getByLabelText(/category/i), 'CONFERENCE');
    await user.type(screen.getByLabelText(/start date/i), '2027-01-15T10:00');
    await user.clear(screen.getByLabelText(/ticket price/i));
    await user.type(screen.getByLabelText(/ticket price/i), '1999');
    await user.clear(screen.getByLabelText(/total seats/i));
    await user.type(screen.getByLabelText(/total seats/i), '150');
    await user.type(
      screen.getByLabelText(/description/i),
      'Full day architecture showcase with live reviews.',
    );

    await user.click(screen.getByRole('button', { name: /publish event/i }));

    await waitFor(() => {
      expect(eventService.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: 'ADM-2026',
          name: 'Design Architecture Forum',
          category: 'CONFERENCE',
          totalSeats: 150,
        }),
      );
    });
  });
});
