import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center">
      <p className="font-[var(--font-mono)] text-xs uppercase tracking-widest text-[var(--color-accent)] mb-2">
        404
      </p>
      <h1 className="text-4xl font-semibold mb-3">Page not found</h1>
      <p className="text-sm text-[var(--color-ink-muted)] mb-8">
        The page you requested does not exist or may have moved.
      </p>
      <Link
        to="/"
        className="inline-block px-5 py-2.5 bg-[var(--color-ink)] text-white text-sm font-medium hover:bg-[var(--color-accent)] transition-colors"
      >
        Return to Event Discovery
      </Link>
    </div>
  );
}
