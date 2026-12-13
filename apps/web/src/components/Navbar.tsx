import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { CalendarDays, LogOut, Menu, Shield, Ticket, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive
        ? 'text-[var(--color-accent)]'
        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[var(--color-canvas)]/95 backdrop-blur border-b border-[var(--color-border)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <span className="w-8 h-8 bg-[var(--color-ink)] text-[var(--color-canvas)] flex items-center justify-center text-sm font-semibold tracking-tight group-hover:bg-[var(--color-accent)] transition-colors">
            S
          </span>
          <div>
            <span className="font-[var(--font-display)] text-xl font-semibold tracking-tight block leading-none">
              Stagecraft
            </span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-[var(--color-ink-muted)]">
              Live Events
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary Navigation">
          <NavLink to="/" end className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4" />
              Discover
            </span>
          </NavLink>

          {user && (
            <NavLink to="/bookings" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5">
                <Ticket className="w-4 h-4" />
                My Bookings
              </span>
            </NavLink>
          )}

          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5">
                <Shield className="w-4 h-4" />
                Admin
              </span>
            </NavLink>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-ink)]">
                <UserIcon className="w-3.5 h-3.5 text-[var(--color-ink-muted)]" />
                <span>{user.name}</span>
                {user.role === 'ADMIN' && (
                  <span className="px-1.5 py-0.5 bg-[var(--color-ink)] text-white text-[10px] uppercase tracking-wider">
                    Admin
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--color-border)] bg-[var(--color-paper)] hover:border-[var(--color-ink)] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 text-sm font-medium text-[var(--color-ink)] hover:text-[var(--color-accent)] transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 text-sm font-medium bg-[var(--color-ink)] text-[var(--color-canvas)] hover:bg-[var(--color-accent)] transition-colors"
              >
                Create Account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 border border-[var(--color-border)] bg-[var(--color-paper)]"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--color-border)] bg-[var(--color-paper)] px-4 py-4 space-y-3">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block py-1.5 text-sm font-medium"
          >
            Discover Events
          </Link>
          {user && (
            <Link
              to="/bookings"
              onClick={() => setMobileOpen(false)}
              className="block py-1.5 text-sm font-medium"
            >
              My Bookings
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="block py-1.5 text-sm font-medium"
            >
              Admin Workspace
            </Link>
          )}
          <div className="pt-3 border-t border-[var(--color-border)] flex items-center gap-3">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2 text-sm font-medium border border-[var(--color-border)]"
              >
                Sign Out ({user.name})
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 text-sm font-medium border border-[var(--color-border)]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 text-sm font-medium bg-[var(--color-ink)] text-white"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
