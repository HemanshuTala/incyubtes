import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BookingDialog } from '../../src/components/BookingDialog';
import { AuthProvider } from '../../src/context/AuthContext';
import { MyBookingsPage } from '../../src/pages/MyBookingsPage';
import { authService } from '../../src/services/authService';
import { bookingService } from '../../src/services/bookingService';
import { BookingItem, EventItem } from '../../src/types/api';

vi.mock('../../src/services/authService', () => ({
  authService: {
    me: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock('../../src/services/bookingService', () => ({
  bookingService: {
    bookTickets: vi.fn(),
    getMyBookings: vi.fn(),
    cancelBooking: vi.fn(),
  },
}));

const activeEvent: EventItem = {
  id: 'evt-1',
  eventCode: 'CON-100',
  name: 'Chamber Collective Live',
  description: 'Orchestral concert',
  venue: 'Symphony Hall',
  imageUrl: null,
  category: 'CONCERT',
  startAt: new Date(Date.now() + 7 * 86400000).toISOString(),
  endAt: null,
  ticketPrice: '1500.00',
  totalSeats: 100,
  availableSeats: 5,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('BookingDialog and MyBookingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(authService.me).mockResolvedValue({
      id: 'u1',
      name: 'Priya',
      email: 'priya@example.com',
      role: 'USER',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  });

  it('calculates total price as ticket quantity changes and submits booking', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onBooked = vi.fn();

    vi.mocked(bookingService.bookTickets).mockResolvedValue({
      id: 'bk-1',
      userId: 'u1',
      eventId: 'evt-1',
      tickets: 2,
      unitPriceAtBooking: '1500.00',
      totalPrice: '3000.00',
      status: 'CONFIRMED',
      bookedAt: new Date().toISOString(),
      cancelledAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <BookingDialog event={activeEvent} isOpen={true} onClose={onClose} onBooked={onBooked} />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByText(/Chamber Collective Live/i)).toBeInTheDocument();
    expect(screen.getByTestId('booking-total-price')).toHaveTextContent('1,500.00');

    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    expect(screen.getByTestId('booking-total-price')).toHaveTextContent('3,000.00');

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookingService.bookTickets).toHaveBeenCalledWith('evt-1', 2);
      expect(onBooked).toHaveBeenCalled();
    });
    expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();
  });

  it('displays booking history and handles cancellation confirmation flow', async () => {
    const user = userEvent.setup();
    const sampleBooking: BookingItem = {
      id: 'bk-history-1',
      userId: 'u1',
      eventId: 'evt-1',
      tickets: 2,
      unitPriceAtBooking: '1500.00',
      totalPrice: '3000.00',
      status: 'CONFIRMED',
      bookedAt: new Date().toISOString(),
      cancelledAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      event: activeEvent,
    };

    vi.mocked(bookingService.getMyBookings).mockResolvedValue([sampleBooking]);
    vi.mocked(bookingService.cancelBooking).mockResolvedValue({
      ...sampleBooking,
      status: 'CANCELLED',
      cancelledAt: new Date().toISOString(),
    });

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter>
            <MyBookingsPage />
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Chamber Collective Live')).toBeInTheDocument();
    expect(screen.getByText(/CONFIRMED/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel booking/i }));
    expect(await screen.findByText(/confirm cancellation/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /yes, cancel booking/i }));
    await waitFor(() => {
      expect(bookingService.cancelBooking).toHaveBeenCalledWith('bk-history-1');
    });
  });
});
