import { useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { EventCategory, EventSearchParams } from '../types/api';

const CATEGORIES: Array<{ value: EventCategory | ''; label: string }> = [
  { value: '', label: 'All Events' },
  { value: 'CONCERT', label: 'Concert' },
  { value: 'CONFERENCE', label: 'Conference' },
  { value: 'THEATRE', label: 'Theatre' },
  { value: 'SPORTS', label: 'Sports' },
  { value: 'OTHER', label: 'Salon & Culture' },
];

interface SearchFilterBarProps {
  filters: EventSearchParams;
  onChange: (next: EventSearchParams) => void;
  onReset: () => void;
}

export function SearchFilterBar({ filters, onChange, onReset }: SearchFilterBarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const update = (patch: Partial<EventSearchParams>) => {
    onChange({ ...filters, ...patch, page: 1 });
  };

  const hasActiveFilters = Boolean(
    filters.q ||
    filters.venue ||
    filters.category ||
    filters.startDate ||
    filters.endDate ||
    filters.minPrice ||
    filters.maxPrice,
  );

  return (
    <section aria-label="Search and filter events" className="space-y-4">
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={filters.q ?? ''}
            onChange={(e) => update({ q: e.target.value })}
            placeholder="Search events, venues, or codes..."
            aria-label="Search events"
            className="w-full pl-10 pr-4 py-2.5 bg-[var(--color-paper)] border border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-ink)]"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border transition-colors cursor-pointer ${
              showAdvanced
                ? 'bg-[var(--color-ink)] text-white border-[var(--color-ink)]'
                : 'bg-[var(--color-paper)] text-[var(--color-ink)] border-[var(--color-border)] hover:border-[var(--color-ink)]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>

          <select
            aria-label="Sort events"
            value={`${filters.sortBy ?? 'startAt'}:${filters.sortOrder ?? 'asc'}`}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split(':') as [
                EventSearchParams['sortBy'],
                EventSearchParams['sortOrder'],
              ];
              update({ sortBy, sortOrder });
            }}
            className="px-3.5 py-2.5 bg-[var(--color-paper)] border border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-ink)]"
          >
            <option value="startAt:asc">Soonest Date</option>
            <option value="ticketPrice:asc">Price: Low to High</option>
            <option value="ticketPrice:desc">Price: High to Low</option>
            <option value="availableSeats:desc">Most Available</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium text-[var(--color-accent)] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Categories">
        {CATEGORIES.map((cat) => {
          const active = (filters.category ?? '') === cat.value;
          return (
            <button
              key={cat.label}
              type="button"
              onClick={() => update({ category: cat.value })}
              className={`px-3.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--color-ink)] text-white border-[var(--color-ink)]'
                  : 'bg-[var(--color-paper)] text-[var(--color-ink-muted)] border-[var(--color-border)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {showAdvanced && (
        <div className="bg-[var(--color-paper)] border border-[var(--color-border)] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label
              htmlFor="filter-venue"
              className="block text-xs font-medium text-[var(--color-ink-muted)] mb-1"
            >
              Venue / City
            </label>
            <input
              id="filter-venue"
              type="text"
              value={filters.venue ?? ''}
              onChange={(e) => update({ venue: e.target.value })}
              placeholder="e.g. Mumbai"
              className="w-full px-3 py-2 border border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-ink)]"
            />
          </div>
          <div>
            <label
              htmlFor="filter-start-date"
              className="block text-xs font-medium text-[var(--color-ink-muted)] mb-1"
            >
              From date
            </label>
            <input
              id="filter-start-date"
              type="date"
              value={filters.startDate ?? ''}
              onChange={(e) => update({ startDate: e.target.value })}
              className="w-full px-3 py-2 border border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-ink)]"
            />
          </div>
          <div>
            <label
              htmlFor="filter-end-date"
              className="block text-xs font-medium text-[var(--color-ink-muted)] mb-1"
            >
              To date
            </label>
            <input
              id="filter-end-date"
              type="date"
              value={filters.endDate ?? ''}
              onChange={(e) => update({ endDate: e.target.value })}
              className="w-full px-3 py-2 border border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-ink)]"
            />
          </div>
          <div>
            <label
              htmlFor="filter-min-price"
              className="block text-xs font-medium text-[var(--color-ink-muted)] mb-1"
            >
              Min price (INR)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              value={filters.minPrice ?? ''}
              onChange={(e) => update({ minPrice: e.target.value })}
              placeholder="0"
              className="w-full px-3 py-2 border border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-ink)]"
            />
          </div>
          <div>
            <label
              htmlFor="filter-max-price"
              className="block text-xs font-medium text-[var(--color-ink-muted)] mb-1"
            >
              Max price (INR)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              value={filters.maxPrice ?? ''}
              onChange={(e) => update({ maxPrice: e.target.value })}
              placeholder="10000"
              className="w-full px-3 py-2 border border-[var(--color-border)] text-sm focus:outline-none focus:border-[var(--color-ink)]"
            />
          </div>
        </div>
      )}
    </section>
  );
}
