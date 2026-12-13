import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)]/60 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <p className="font-[var(--font-display)] text-lg font-semibold">Stagecraft</p>
          <p className="text-xs text-[var(--color-ink-muted)] mt-1">
            Curated concerts, theatre, conferences &amp; live experiences backed by transactional
            seat reservations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-xs text-[var(--color-ink-muted)]">
          <Link to="/" className="hover:text-[var(--color-ink)]">
            Upcoming Events
          </Link>
          <Link to="/bookings" className="hover:text-[var(--color-ink)]">
            My Bookings
          </Link>
          <a
            href="/api/docs"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--color-ink)]"
          >
            API Documentation
          </a>
        </div>
      </div>
    </footer>
  );
}
