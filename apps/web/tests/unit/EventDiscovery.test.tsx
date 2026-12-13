import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventCard } from '../../src/components/EventCard';
import { HomePage } from '../../src/pages/HomePage';
import { AuthProvider } from '../../src/context/AuthContext';
import { eventService } from '../../src/services/eventService';
import { EventItem } from '../../src/types/api';

vi.mock('../../src/services/authService', () => ({
  authService: {
    me: vi.fn().mockResolvedValue(null),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock('../../src/services/eventService', () => ({
  eventService: {
    searchEvents: vi.fn(),
    listEvents: vi.fn(),
  },
}));

const sampleEvents: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'CON-2026-01',
    name: 'Nocturne Symphony',
    description: 'Evening concert',
    venue: 'Grand Rotunda, Mumbai',
    imageUrl: null,
    category: 'CONCERT',
    startAt: new Date(Date.now() + 7 * 86400000).toISOString(),
    endAt: null,
    ticketPrice: '2500.00',
    totalSeats: 200,
    availableSeats: 42,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'evt-2',
    eventCode: 'CON-SOLD-02',
    name: 'Sold Out Vinyl Session',
    description: 'Intimate acoustic evening',
    venue: 'Brass Room, Delhi',
    imageUrl: null,
    category: 'CONCERT',
    startAt: new Date(Date.now() + 3 * 86400000).toISOString(),
    endAt: null,
    ticketPrice: '1500.00',
    totalSeats: 100,
    availableSeats: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

function renderHome() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('Event Discovery, Cards, Filters & States', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders EventCard availability badges including Sold Out and Past Event states', () => {
    const pastEvent: EventItem = {
      ...sampleEvents[0],
      id: 'evt-past',
      name: 'Past Symposium',
      startAt: new Date(Date.now() - 86400000).toISOString(),
    };

    render(
      <MemoryRouter>
        <EventCard event={sampleEvents[0]} />
        <EventCard event={sampleEvents[1]} />
        <EventCard event={pastEvent} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Nocturne Symphony')).toBeInTheDocument();
    expect(screen.getByText('42 seats left')).toBeInTheDocument();
    expect(screen.getByText('Sold Out')).toBeInTheDocument();
    expect(screen.getByText('Past Event')).toBeInTheDocument();
  });

  it('renders loading skeleton, error state, empty state, and triggers search/category/date/price filters', async () => {
    const user = userEvent.setup();

    vi.mocked(eventService.searchEvents).mockReturnValue(new Promise(() => {}));
    const { unmount } = renderHome();
    expect(screen.getByTestId('events-loading')).toBeInTheDocument();
    unmount();

    vi.mocked(eventService.searchEvents).mockRejectedValueOnce(new Error('Network error'));
    const errorRender = renderHome();
    expect(await screen.findByText(/unable to load events/i)).toBeInTheDocument();
    errorRender.unmount();

    vi.mocked(eventService.searchEvents).mockResolvedValue({
      events: [],
      pagination: { page: 1, limit: 12, total: 0, totalPages: 1 },
    });
    const emptyRender = renderHome();
    expect(await screen.findByText(/no events match your filters/i)).toBeInTheDocument();
    emptyRender.unmount();

    vi.mocked(eventService.searchEvents).mockResolvedValue({
      events: sampleEvents,
      pagination: { page: 1, limit: 12, total: 2, totalPages: 1 },
    });
    renderHome();
    expect(await screen.findAllByText('Nocturne Symphony')).not.toHaveLength(0);

    await user.click(screen.getByRole('button', { name: /theatre/i }));
    await user.type(screen.getByPlaceholderText(/search events, venues, or codes/i), 'Hamlet');
    await user.click(screen.getByRole('button', { name: /filters/i }));
    await user.type(screen.getByLabelText(/min price/i), '500');
    await user.type(screen.getByLabelText(/max price/i), '3000');
    await user.type(screen.getByLabelText(/from date/i), '2026-12-20');

    await waitFor(() => {
      expect(eventService.searchEvents).toHaveBeenCalledWith(
        expect.objectContaining({
          q: 'Hamlet',
          category: 'THEATRE',
          minPrice: '500',
          maxPrice: '3000',
          startDate: '2026-12-20',
        }),
      );
    });
  });
});
