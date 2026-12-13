import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Calendar, Clock, MapPin, Ticket, Users } from 'lucide-react';
import { BookingDialog } from '../components/BookingDialog';
import { PageLoader } from '../components/LoadingState';
import { useAuth } from '../context/AuthContext';
import { eventService } from '../services/eventService';
import {
  formatCurrency,
  formatEventDate,
  formatEventTime,
  getCategoryLabel,
  getEventImage,
  isPastEvent,
} from '../utils/formatters';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [bookingOpen, setBookingOpen] = useState(false);

  const {
    data: event,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventService.getEventById(id!),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return <PageLoader label="Loading event details..." />;
  }

  if (isError || !event) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-3xl font-semibold mb-3">Event not found</h1>
        <p className="text-sm text-[var(--color-ink-muted)] mb-6">
          This event may have been removed or the link is no longer valid.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--color-ink)] text-white text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Events
        </Link>
      </div>
    );
  }

  const past = isPastEvent(event.startAt);
  const soldOut = event.availableSeats <= 0;
  const capacityRatio =
    event.totalSeats > 0
      ? Math.round(((event.totalSeats - event.availableSeats) / event.totalSeats) * 100)
      : 100;

  const handleBookClick = () => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    setBookingOpen(true);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
      >
        <ArrowLeft className="w-4 h-4" />
        All Upcoming Events
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-6">
          <div className="aspect-[16/10] bg-[var(--color-surface)] border border-[var(--color-border)] overflow-hidden">
            <img
              src={getEventImage(event.imageUrl, event.category)}
              alt={event.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-3 py-1 bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-semibold uppercase tracking-wider">
                {getCategoryLabel(event.category)}
              </span>
              <span className="font-[var(--font-mono)] text-xs text-[var(--color-ink-muted)]">
                CODE: {event.eventCode}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-semibold leading-tight">{event.name}</h1>

            <div className="prose max-w-none text-[var(--color-ink-muted)] text-base leading-relaxed whitespace-pre-line">
              {event.description}
            </div>
          </div>
        </div>

        <aside className="lg:col-span-5">
          <div className="bg-[var(--color-paper)] border border-[var(--color-border)] p-6 sm:p-7 space-y-6 sticky top-24">
            <div className="flex items-baseline justify-between pb-5 border-b border-[var(--color-border)]">
              <div>
                <span className="text-xs uppercase tracking-wider text-[var(--color-ink-muted)] block">
                  Ticket Price
                </span>
                <span className="font-[var(--font-mono)] text-3xl font-semibold">
                  {formatCurrency(event.ticketPrice)}
                </span>
              </div>
              {past ? (
                <span className="px-3 py-1 bg-[var(--color-ink)] text-white text-xs font-medium">
                  Past Event
                </span>
              ) : soldOut ? (
                <span className="px-3 py-1 bg-[var(--color-accent)] text-white text-xs font-semibold">
                  Sold Out
                </span>
              ) : (
                <span className="px-3 py-1 bg-[var(--color-success-soft)] text-[var(--color-success)] text-xs font-semibold">
                  Booking Open
                </span>
              )}
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Calendar className="w-4 h-4 text-[var(--color-accent)] mt-0.5 shrink-0" />
                <div>
                  <span className="font-medium block">{formatEventDate(event.startAt)}</span>
                  <span className="text-[var(--color-ink-muted)]">
                    Starts at {formatEventTime(event.startAt)}
                    {event.endAt ? ` · Ends ${formatEventTime(event.endAt)}` : ''}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[var(--color-accent)] mt-0.5 shrink-0" />
                <div>
                  <span className="font-medium block">Venue</span>
                  <span className="text-[var(--color-ink-muted)]">{event.venue}</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Users className="w-4 h-4 text-[var(--color-accent)] mt-0.5 shrink-0" />
                <div className="flex-1">
                  <div className="flex justify-between mb-1.5">
                    <span className="font-medium">Seat Availability</span>
                    <span className="font-[var(--font-mono)] text-xs">
                      {event.availableSeats} / {event.totalSeats} remaining
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[var(--color-surface)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--color-ink)] transition-all"
                      style={{ width: `${capacityRatio}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[var(--color-accent)] mt-0.5 shrink-0" />
                <span className="text-xs text-[var(--color-ink-muted)]">
                  Bookings may be cancelled in full anytime before the event start time.
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={past || soldOut}
              onClick={handleBookClick}
              className="w-full py-3.5 px-5 bg-[var(--color-accent)] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[var(--color-accent-hover)] disabled:bg-[var(--color-border)] disabled:text-[var(--color-ink-muted)] disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Ticket className="w-4 h-4" />
              {past
                ? 'Event Has Already Started'
                : soldOut
                  ? 'Sold Out'
                  : user
                    ? 'Book Tickets'
                    : 'Sign In to Book Tickets'}
            </button>
          </div>
        </aside>
      </div>

      <BookingDialog
        event={event}
        isOpen={bookingOpen}
        onClose={() => setBookingOpen(false)}
        onBooked={() => {
          void refetch();
        }}
      />
    </div>
  );
}
