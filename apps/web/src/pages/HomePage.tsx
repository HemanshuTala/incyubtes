import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowRight, Calendar, CalendarX2, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { EventCard } from '../components/EventCard';
import { EventsGridSkeleton } from '../components/LoadingState';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { eventService } from '../services/eventService';
import { EventSearchParams } from '../types/api';
import {
  formatCurrency,
  formatEventDate,
  formatEventTime,
  getCategoryLabel,
  getEventImage,
} from '../utils/formatters';

const DEFAULT_FILTERS: EventSearchParams = {
  q: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
  page: 1,
  limit: 9,
  sortBy: 'startAt',
  sortOrder: 'asc',
};

export function HomePage() {
  const [filters, setFilters] = useState<EventSearchParams>(DEFAULT_FILTERS);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['events', 'search', filters],
    queryFn: () => eventService.searchEvents(filters),
  });

  const events = data?.events ?? [];
  const pagination = data?.pagination;
  const hasActiveSearch = Boolean(
    filters.q ||
      filters.venue ||
      filters.category ||
      filters.startDate ||
      filters.endDate ||
      filters.minPrice ||
      filters.maxPrice,
  );
  const featuredEvent = !hasActiveSearch && filters.page === 1 && events.length > 0 ? events[0] : null;
  const gridEvents = featuredEvent ? events.slice(1) : events;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <section className="border-b border-[var(--color-border)] pb-10">
        <p className="text-xs uppercase tracking-[0.22em] text-[var(--color-accent)] font-semibold mb-3">
          Seasonal Programme · Real-Time Seat Inventory
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.06] max-w-3xl">
            Curated live concerts, theatre &amp; ideas worth showing up for.
          </h1>
          <p className="text-sm sm:text-base text-[var(--color-ink-muted)] max-w-md">
            Browse upcoming performances and conferences across venues. Reserve verified seats
            instantly with transparent pricing and flexible pre-event cancellation.
          </p>
        </div>
      </section>

      <SearchFilterBar
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />

      {isLoading ? (
        <EventsGridSkeleton />
      ) : isError ? (
        <div className="bg-[var(--color-paper)] border border-[var(--color-border)] p-10 text-center max-w-xl mx-auto">
          <h2 className="text-xl font-semibold mb-2">Unable to load events</h2>
          <p className="text-sm text-[var(--color-ink-muted)] mb-5">
            We could not reach the event catalogue right now. Please try again.
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="px-5 py-2.5 bg-[var(--color-ink)] text-white text-sm font-medium hover:bg-[var(--color-accent)] transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarX2}
          title="No events match your filters"
          description="Try broadening your date range, clearing price bounds, or switching back to all categories."
          action={
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="px-5 py-2.5 bg-[var(--color-ink)] text-white text-sm font-medium hover:bg-[var(--color-accent)] transition-colors cursor-pointer"
            >
              Show All Upcoming Events
            </button>
          }
        />
      ) : (
        <div className="space-y-12">
          {featuredEvent && (
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              aria-label="Featured Event"
              className="bg-[var(--color-paper)] border border-[var(--color-border)] grid grid-cols-1 lg:grid-cols-12 overflow-hidden"
            >
              <div className="lg:col-span-7 relative min-h-[280px] sm:min-h-[360px] bg-[var(--color-surface)]">
                <img
                  src={getEventImage(featuredEvent.imageUrl, featuredEvent.category)}
                  alt={featuredEvent.name}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-4 left-4 px-3 py-1 bg-[var(--color-ink)] text-white text-[11px] font-semibold uppercase tracking-widest">
                  Featured Event
                </span>
              </div>

              <div className="lg:col-span-5 p-6 sm:p-9 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-[var(--color-ink-muted)] mb-3">
                    <span className="uppercase tracking-wider font-semibold text-[var(--color-accent)]">
                      {getCategoryLabel(featuredEvent.category)}
                    </span>
                    <span className="font-[var(--font-mono)]">{featuredEvent.eventCode}</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-semibold leading-tight mb-3">
                    {featuredEvent.name}
                  </h2>
                  <p className="text-sm text-[var(--color-ink-muted)] line-clamp-3 mb-6">
                    {featuredEvent.description}
                  </p>
                  <div className="space-y-2 text-sm text-[var(--color-ink)]">
                    <p className="inline-flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[var(--color-accent)]" />
                      {formatEventDate(featuredEvent.startAt)} ·{' '}
                      {formatEventTime(featuredEvent.startAt)}
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[var(--color-accent)] shrink-0" />
                      <span>{featuredEvent.venue}</span>
                    </p>
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-[var(--color-border)] flex items-center justify-between">
                  <div>
                    <span className="text-xs text-[var(--color-ink-muted)] block">
                      {featuredEvent.availableSeats > 0
                        ? `${featuredEvent.availableSeats} of ${featuredEvent.totalSeats} seats left`
                        : 'Sold Out'}
                    </span>
                    <span className="font-[var(--font-mono)] text-xl font-semibold">
                      {formatCurrency(featuredEvent.ticketPrice)}
                    </span>
                  </div>
                  <Link
                    to={`/events/${featuredEvent.id}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--color-ink)] text-white text-sm font-medium hover:bg-[var(--color-accent)] transition-colors"
                  >
                    Reserve Seats
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </motion.section>
          )}

          {gridEvents.length > 0 && (
            <section aria-label="Upcoming Events">
              <div className="flex items-baseline justify-between mb-6">
                <h2 className="text-2xl font-semibold">
                  {hasActiveSearch ? 'Matching Events' : 'Upcoming Programme'}
                </h2>
                {pagination && (
                  <span className="text-xs text-[var(--color-ink-muted)] font-[var(--font-mono)]">
                    {pagination.total} event{pagination.total === 1 ? '' : 's'}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {gridEvents.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            </section>
          )}

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 pt-4">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page ?? 1) - 1 }))}
                className="inline-flex items-center gap-1 px-4 py-2 border border-[var(--color-border)] bg-[var(--color-paper)] text-sm font-medium disabled:opacity-40 hover:border-[var(--color-ink)] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <span className="text-sm font-[var(--font-mono)] text-[var(--color-ink-muted)]">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page ?? 1) + 1 }))}
                className="inline-flex items-center gap-1 px-4 py-2 border border-[var(--color-border)] bg-[var(--color-paper)] text-sm font-medium disabled:opacity-40 hover:border-[var(--color-ink)] cursor-pointer"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
