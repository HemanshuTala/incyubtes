import { Link } from 'react-router-dom';
import { Calendar, MapPin, ArrowUpRight } from 'lucide-react';
import { EventItem } from '../types/api';
import {
  formatCurrency,
  formatEventDate,
  formatEventTime,
  getCategoryLabel,
  getEventImage,
  isPastEvent,
} from '../utils/formatters';

interface EventCardProps {
  event: EventItem;
}

export function EventCard({ event }: EventCardProps) {
  const past = isPastEvent(event.startAt);
  const soldOut = event.availableSeats === 0;
  const lowSeats = !past && !soldOut && event.availableSeats <= 15;

  return (
    <article className="group bg-[var(--color-paper)] border border-[var(--color-border)] hover:border-[var(--color-ink)] transition-colors flex flex-col">
      <Link
        to={`/events/${event.id}`}
        className="block relative aspect-[16/10] overflow-hidden bg-[var(--color-surface)]"
      >
        <img
          src={getEventImage(event.imageUrl, event.category)}
          alt={event.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
        />
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="px-2.5 py-1 bg-[var(--color-canvas)]/95 text-[var(--color-ink)] text-[11px] font-semibold uppercase tracking-wider">
            {getCategoryLabel(event.category)}
          </span>
        </div>
        <div className="absolute top-3 right-3">
          {past ? (
            <span className="px-2.5 py-1 bg-[var(--color-ink)] text-white text-[11px] font-medium">
              Past Event
            </span>
          ) : soldOut ? (
            <span className="px-2.5 py-1 bg-[var(--color-accent)] text-white text-[11px] font-semibold">
              Sold Out
            </span>
          ) : lowSeats ? (
            <span className="px-2.5 py-1 bg-[var(--color-warning-soft)] text-[var(--color-warning)] border border-[var(--color-warning)]/30 text-[11px] font-semibold">
              {event.availableSeats} seats left
            </span>
          ) : (
            <span className="px-2.5 py-1 bg-[var(--color-success-soft)] text-[var(--color-success)] text-[11px] font-semibold">
              {event.availableSeats} seats left
            </span>
          )}
        </div>
      </Link>

      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)] mb-2">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[var(--color-accent)]" />
              {formatEventDate(event.startAt)} · {formatEventTime(event.startAt)}
            </span>
            <span className="font-[var(--font-mono)] text-[11px]">{event.eventCode}</span>
          </div>

          <Link
            to={`/events/${event.id}`}
            className="block group-hover:text-[var(--color-accent)] transition-colors"
          >
            <h3 className="text-xl font-semibold leading-snug line-clamp-2 mb-2">{event.name}</h3>
          </Link>

          <p className="text-sm text-[var(--color-ink-muted)] inline-flex items-center gap-1.5 mb-4">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{event.venue}</span>
          </p>
        </div>

        <div className="pt-4 border-t border-[var(--color-border)] flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-[var(--color-ink-muted)] block">
              Ticket Price
            </span>
            <span className="font-[var(--font-mono)] text-base font-semibold">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1 text-sm font-medium text-[var(--color-ink)] group-hover:text-[var(--color-accent)] transition-colors"
          >
            View Details
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
