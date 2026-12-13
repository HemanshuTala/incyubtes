import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Calendar, CheckCircle2, MapPin, Ticket, XCircle } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { PageLoader } from '../components/LoadingState';
import { bookingService } from '../services/bookingService';
import { extractApiError } from '../services/apiClient';
import { BookingItem } from '../types/api';
import { formatCurrency, formatEventDate, formatEventTime, isPastEvent } from '../utils/formatters';

export function MyBookingsPage() {
  const queryClient = useQueryClient();
  const [confirmTarget, setConfirmTarget] = useState<BookingItem | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const {
    data: bookings,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: () => bookingService.getMyBookings(),
  });

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => bookingService.cancelBooking(bookingId),
    onSuccess: () => {
      setConfirmTarget(null);
      setBanner({
        type: 'success',
        text: 'Booking cancelled and tickets have been returned to available seats.',
      });
      void queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['event'] });
    },
    onError: (err) => {
      setConfirmTarget(null);
      setBanner({ type: 'error', text: extractApiError(err).message });
    },
  });

  if (isLoading) {
    return <PageLoader label="Loading your booking history..." />;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="border-b border-[var(--color-border)] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-accent)] font-semibold mb-1.5">
            Personal Ledger
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold">My Bookings</h1>
        </div>
        <Link
          to="/"
          className="text-sm font-medium text-[var(--color-ink)] underline underline-offset-4 hover:text-[var(--color-accent)]"
        >
          Browse More Events
        </Link>
      </header>

      {banner && (
        <div
          role="alert"
          className={`flex items-start gap-2.5 p-4 border text-sm ${
            banner.type === 'success'
              ? 'bg-[var(--color-success-soft)] border-[var(--color-success)]/30 text-[var(--color-success)]'
              : 'bg-[var(--color-accent-soft)] border-[var(--color-accent)]/30 text-[var(--color-accent)]'
          }`}
        >
          {banner.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {isError ? (
        <div className="bg-[var(--color-paper)] border border-[var(--color-border)] p-8 text-center">
          <h2 className="text-lg font-semibold mb-2">Could not load booking history</h2>
          <button
            type="button"
            onClick={() => void refetch()}
            className="px-4 py-2 bg-[var(--color-ink)] text-white text-sm font-medium cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : !bookings || bookings.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="No bookings yet"
          description="Once you reserve seats for an upcoming concert, theatre run, or conference, your receipts will appear here."
          action={
            <Link
              to="/"
              className="inline-block px-5 py-2.5 bg-[var(--color-ink)] text-white text-sm font-medium hover:bg-[var(--color-accent)] transition-colors"
            >
              Explore Events
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const event = booking.event;
            const started = event ? isPastEvent(event.startAt) : true;
            const canCancel = booking.status === 'CONFIRMED' && !started;

            return (
              <article
                key={booking.id}
                className="bg-[var(--color-paper)] border border-[var(--color-border)] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6"
              >
                <div className="space-y-2.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                        booking.status === 'CONFIRMED'
                          ? 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                          : 'bg-[var(--color-surface)] text-[var(--color-ink-muted)]'
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="font-[var(--font-mono)] text-xs text-[var(--color-ink-muted)]">
                      ID: {booking.id}
                    </span>
                    {event?.deletedAt && (
                      <span className="px-2 py-0.5 bg-[var(--color-warning-soft)] text-[var(--color-warning)] text-[11px] font-medium">
                        Event Archived
                      </span>
                    )}
                  </div>

                  <h2 className="text-xl font-semibold">
                    {event ? (
                      event.deletedAt ? (
                        event.name
                      ) : (
                        <Link
                          to={`/events/${event.id}`}
                          className="hover:text-[var(--color-accent)]"
                        >
                          {event.name}
                        </Link>
                      )
                    ) : (
                      'Event'
                    )}
                  </h2>

                  {event && (
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--color-ink-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                        {formatEventDate(event.startAt)} · {formatEventTime(event.startAt)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                        {event.venue}
                      </span>
                    </div>
                  )}

                  <p className="text-xs text-[var(--color-ink-muted)]">
                    Booked on {formatEventDate(booking.bookedAt)}
                    {booking.cancelledAt &&
                      ` · Cancelled on ${formatEventDate(booking.cancelledAt)}`}
                  </p>
                </div>

                <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-4 border-t md:border-t-0 pt-4 md:pt-0 border-[var(--color-border)]">
                  <div className="text-left md:text-right">
                    <span className="text-xs text-[var(--color-ink-muted)] block">
                      {booking.tickets} × {formatCurrency(booking.unitPriceAtBooking)}
                    </span>
                    <span className="font-[var(--font-mono)] text-lg font-semibold">
                      {formatCurrency(booking.totalPrice)}
                    </span>
                  </div>

                  {canCancel ? (
                    <button
                      type="button"
                      onClick={() => setConfirmTarget(booking)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 border border-[var(--color-accent)] text-[var(--color-accent)] text-xs font-semibold hover:bg-[var(--color-accent)] hover:text-white transition-colors cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel Booking
                    </button>
                  ) : booking.status === 'CONFIRMED' && started ? (
                    <span className="text-xs text-[var(--color-ink-muted)]">
                      Event already started
                    </span>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {confirmTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-dialog-title"
        >
          <div className="max-w-md w-full bg-[var(--color-paper)] border border-[var(--color-border)] p-6 space-y-4 shadow-xl">
            <h2 id="cancel-dialog-title" className="text-xl font-semibold">
              Confirm Cancellation
            </h2>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Cancel your reservation of{' '}
              <strong className="text-[var(--color-ink)]">{confirmTarget.tickets} ticket(s)</strong>{' '}
              for{' '}
              <strong className="text-[var(--color-ink)]">
                {confirmTarget.event?.name ?? 'this event'}
              </strong>
              ? Your seats will be returned immediately to public availability.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                disabled={cancelMutation.isPending}
                className="px-4 py-2 border border-[var(--color-border)] text-sm font-medium cursor-pointer"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate(confirmTarget.id)}
                className="px-4 py-2 bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] disabled:opacity-50 cursor-pointer"
              >
                {cancelMutation.isPending ? 'Cancelling...' : 'Yes, Cancel Booking'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
