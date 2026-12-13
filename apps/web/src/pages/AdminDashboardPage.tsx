import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Edit3,
  Plus,
  PlusCircle,
  Search,
  Trash2,
} from 'lucide-react';
import { PageLoader } from '../components/LoadingState';
import { extractApiError } from '../services/apiClient';
import { eventService } from '../services/eventService';
import { EventCategory, EventItem } from '../types/api';
import { formatCurrency, formatEventDate, getCategoryLabel } from '../utils/formatters';

export function AdminDashboardPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<EventCategory | ''>('');
  const [includePast, setIncludePast] = useState(true);
  const [seatModalEvent, setSeatModalEvent] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('25');
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-events', searchTerm, categoryFilter, includePast],
    queryFn: () =>
      eventService.searchEvents({
        q: searchTerm || undefined,
        category: categoryFilter || undefined,
        includePast,
        limit: 50,
        sortBy: 'startAt',
        sortOrder: 'asc',
      }),
  });

  const addSeatsMutation = useMutation({
    mutationFn: ({ id, seats }: { id: string; seats: number }) => eventService.addSeats(id, seats),
    onSuccess: (updated) => {
      setSeatModalEvent(null);
      setFeedback({
        type: 'success',
        text: `Updated capacity for ${updated.name}: ${updated.availableSeats} / ${updated.totalSeats} seats available.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['event', updated.id] });
    },
    onError: (err) => {
      setFeedback({ type: 'error', text: extractApiError(err).message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => eventService.deleteEvent(id),
    onSuccess: (res) => {
      setDeleteTarget(null);
      setFeedback({
        type: 'success',
        text:
          res.activeConfirmedBookings > 0
            ? `${res.event.name} archived. ${res.activeConfirmedBookings} confirmed booking(s) remain preserved in user history.`
            : `${res.event.name} deleted from active listings.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['event'] });
    },
    onError: (err) => {
      setDeleteTarget(null);
      setFeedback({ type: 'error', text: extractApiError(err).message });
    },
  });

  const events = data?.events ?? [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <header className="border-b border-[var(--color-border)] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-accent)] font-semibold mb-1.5">
            Operations Console
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold">Event Inventory &amp; Capacity</h1>
        </div>

        <Link
          to="/admin/events/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--color-ink)] text-white text-sm font-semibold hover:bg-[var(--color-accent)] transition-colors"
        >
          <Plus className="w-4 h-4" />
          Create Event
        </Link>
      </header>

      {feedback && (
        <div
          role="alert"
          className={`flex items-start gap-2.5 p-4 border text-sm ${
            feedback.type === 'success'
              ? 'bg-[var(--color-success-soft)] border-[var(--color-success)]/30 text-[var(--color-success)]'
              : 'bg-[var(--color-accent-soft)] border-[var(--color-accent)]/30 text-[var(--color-accent)]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="bg-[var(--color-paper)] border border-[var(--color-border)] p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by event name, code, or venue..."
              className="w-full pl-9 pr-3 py-2 border border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-ink)]"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as EventCategory | '')}
            className="px-3 py-2 border border-[var(--color-border)] text-sm bg-[var(--color-paper)]"
          >
            <option value="">All Categories</option>
            <option value="CONCERT">Concert</option>
            <option value="CONFERENCE">Conference</option>
            <option value="THEATRE">Theatre</option>
            <option value="SPORTS">Sports</option>
            <option value="OTHER">Salon &amp; Culture</option>
          </select>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--color-ink-muted)] cursor-pointer">
          <input
            type="checkbox"
            checked={includePast}
            onChange={(e) => setIncludePast(e.target.checked)}
            className="accent-[var(--color-ink)]"
          />
          Include past events
        </label>
      </div>

      {isLoading ? (
        <PageLoader label="Loading events..." />
      ) : isError ? (
        <div className="bg-[var(--color-paper)] border border-[var(--color-border)] p-8 text-center">
          <p className="text-sm text-[var(--color-ink-muted)] mb-4">
            Unable to load admin event list.
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="px-4 py-2 bg-[var(--color-ink)] text-white text-sm cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : events.length === 0 ? (
        <div className="bg-[var(--color-paper)] border border-[var(--color-border)] p-10 text-center">
          <p className="text-sm text-[var(--color-ink-muted)]">
            No events match your current filters.
          </p>
        </div>
      ) : (
        <div className="bg-[var(--color-paper)] border border-[var(--color-border)] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface)]/60 text-xs uppercase tracking-wider text-[var(--color-ink-muted)]">
                <th className="py-3.5 px-4 font-semibold">Event</th>
                <th className="py-3.5 px-4 font-semibold">Category</th>
                <th className="py-3.5 px-4 font-semibold">Schedule</th>
                <th className="py-3.5 px-4 font-semibold">Price</th>
                <th className="py-3.5 px-4 font-semibold">Capacity</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {events.map((event) => (
                <tr key={event.id} className="hover:bg-[var(--color-canvas)]/60">
                  <td className="py-4 px-4">
                    <span className="font-[var(--font-mono)] text-xs text-[var(--color-ink-muted)] block">
                      {event.eventCode}
                    </span>
                    <Link
                      to={`/events/${event.id}`}
                      className="font-semibold text-[var(--color-ink)] hover:text-[var(--color-accent)]"
                    >
                      {event.name}
                    </Link>
                    <span className="text-xs text-[var(--color-ink-muted)] block">
                      {event.venue}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-xs font-medium">
                    {getCategoryLabel(event.category)}
                  </td>
                  <td className="py-4 px-4 text-xs text-[var(--color-ink-muted)] whitespace-nowrap">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatEventDate(event.startAt)}
                    </span>
                  </td>
                  <td className="py-4 px-4 font-[var(--font-mono)] font-medium whitespace-nowrap">
                    {formatCurrency(event.ticketPrice)}
                  </td>
                  <td className="py-4 px-4 font-[var(--font-mono)] text-xs whitespace-nowrap">
                    <span className="font-semibold text-[var(--color-ink)]">
                      {event.availableSeats}
                    </span>
                    <span className="text-[var(--color-ink-muted)]">
                      {' '}
                      / {event.totalSeats} avail
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSeatsToAdd('25');
                          setSeatModalEvent(event);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--color-border)] text-xs font-medium hover:border-[var(--color-ink)] cursor-pointer"
                        title="Add Seats"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        Add Seats
                      </button>
                      <Link
                        to={`/admin/events/${event.id}/edit`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--color-border)] text-xs font-medium hover:border-[var(--color-ink)]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(event)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[var(--color-accent)]/40 text-[var(--color-accent)] text-xs font-medium hover:bg-[var(--color-accent)] hover:text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {seatModalEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-sm w-full bg-[var(--color-paper)] border border-[var(--color-border)] p-6 space-y-4">
            <h2 className="text-xl font-semibold">Add Seats</h2>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Atomically increases both total capacity and available seats for{' '}
              <strong className="text-[var(--color-ink)]">{seatModalEvent.name}</strong>.
            </p>
            <div>
              <label
                htmlFor="add-seats-input"
                className="block text-xs font-semibold uppercase mb-1.5"
              >
                Seats to Add
              </label>
              <input
                id="add-seats-input"
                type="number"
                min={1}
                step={1}
                value={seatsToAdd}
                onChange={(e) => setSeatsToAdd(e.target.value)}
                className="w-full px-3 py-2 border border-[var(--color-border)] font-[var(--font-mono)] text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSeatModalEvent(null)}
                className="px-4 py-2 border border-[var(--color-border)] text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={addSeatsMutation.isPending}
                onClick={() => {
                  const parsed = Number.parseInt(seatsToAdd, 10);
                  if (!Number.isInteger(parsed) || parsed < 1) {
                    setFeedback({ type: 'error', text: 'Seats must be a positive integer.' });
                    return;
                  }
                  addSeatsMutation.mutate({ id: seatModalEvent.id, seats: parsed });
                }}
                className="px-4 py-2 bg-[var(--color-ink)] text-white text-sm font-semibold hover:bg-[var(--color-accent)] cursor-pointer"
              >
                {addSeatsMutation.isPending ? 'Adding...' : 'Confirm Seats'}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-md w-full bg-[var(--color-paper)] border border-[var(--color-border)] p-6 space-y-4">
            <h2 className="text-xl font-semibold">Archive &amp; Delete Event</h2>
            <p className="text-sm text-[var(--color-ink-muted)]">
              Remove <strong className="text-[var(--color-ink)]">{deleteTarget.name}</strong> from
              public discovery? Any existing user bookings are preserved for audit and history.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 border border-[var(--color-border)] text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
                className="px-4 py-2 bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] cursor-pointer"
              >
                {deleteMutation.isPending ? 'Removing...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
