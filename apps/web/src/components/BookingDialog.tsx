import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Minus, Plus, Ticket, X } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { bookingService } from '../services/bookingService';
import { extractApiError } from '../services/apiClient';
import { BookingItem, EventItem } from '../types/api';
import { calculateDecimalTotal, formatCurrency, formatEventDate } from '../utils/formatters';

interface BookingDialogProps {
  event: EventItem;
  isOpen: boolean;
  onClose: () => void;
  onBooked?: (booking: BookingItem) => void;
}

export function BookingDialog({ event, isOpen, onClose, onBooked }: BookingDialogProps) {
  const [tickets, setTickets] = useState(1);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (qty: number) => bookingService.bookTickets(event.id, qty),
    onSuccess: (booking) => {
      setErrorMessage(null);
      setConfirmedBooking(booking);
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['event', event.id] });
      void queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      onBooked?.(booking);
    },
    onError: (err) => {
      const apiErr = extractApiError(err);
      setErrorMessage(apiErr.message);
      void queryClient.invalidateQueries({ queryKey: ['event', event.id] });
    },
  });

  if (!isOpen) return null;

  const maxSelectable = Math.max(1, event.availableSeats);
  const totalAmount = calculateDecimalTotal(event.ticketPrice, tickets);

  const handleClose = () => {
    setTickets(1);
    setConfirmedBooking(null);
    setErrorMessage(null);
    onClose();
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-dialog-title"
      >
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.98 }}
          transition={{ duration: 0.18 }}
          className="w-full max-w-md bg-[var(--color-paper)] border border-[var(--color-border)] shadow-2xl"
        >
          <div className="px-6 py-4 border-b border-[var(--color-border)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Ticket className="w-4 h-4 text-[var(--color-accent)]" />
              <h2 id="booking-dialog-title" className="text-lg font-semibold">
                {confirmedBooking ? 'Booking Confirmed' : 'Reserve Tickets'}
              </h2>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close booking dialog"
              className="p-1 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6">
            {confirmedBooking ? (
              <div className="space-y-5">
                <div className="flex items-start gap-3 p-4 bg-[var(--color-success-soft)] border border-[var(--color-success)]/20">
                  <CheckCircle2 className="w-5 h-5 text-[var(--color-success)] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-success)]">
                      Your seats are reserved
                    </p>
                    <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                      Reference ID:{' '}
                      <span className="font-[var(--font-mono)] text-[var(--color-ink)]">
                        {confirmedBooking.id.slice(0, 8).toUpperCase()}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="border border-[var(--color-border)] divide-y divide-[var(--color-border)] text-sm">
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-[var(--color-ink-muted)]">Event</span>
                    <span className="font-medium text-right">{event.name}</span>
                  </div>
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-[var(--color-ink-muted)]">Tickets</span>
                    <span className="font-[var(--font-mono)] font-medium">
                      {confirmedBooking.tickets}
                    </span>
                  </div>
                  <div className="px-4 py-3 flex justify-between">
                    <span className="text-[var(--color-ink-muted)]">Total Paid</span>
                    <span className="font-[var(--font-mono)] font-semibold">
                      {formatCurrency(confirmedBooking.totalPrice)}
                    </span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Link
                    to="/bookings"
                    onClick={handleClose}
                    className="flex-1 text-center py-2.5 bg-[var(--color-ink)] text-white text-sm font-medium hover:bg-[var(--color-accent)] transition-colors"
                  >
                    View My Bookings
                  </Link>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-4 py-2.5 border border-[var(--color-border)] text-sm font-medium hover:border-[var(--color-ink)] cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div>
                  <p className="text-xs uppercase tracking-wider text-[var(--color-ink-muted)]">
                    {event.eventCode} · {formatEventDate(event.startAt)}
                  </p>
                  <h3 className="text-xl font-semibold mt-1">{event.name}</h3>
                  <p className="text-sm text-[var(--color-ink-muted)] mt-0.5">{event.venue}</p>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 p-3 bg-[var(--color-accent-soft)] border border-[var(--color-accent)]/30 text-xs text-[var(--color-accent)]"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div className="bg-[var(--color-surface)]/70 border border-[var(--color-border)] p-4 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-[var(--color-ink-muted)] block">
                      Price per ticket
                    </span>
                    <span className="font-[var(--font-mono)] text-base font-semibold">
                      {formatCurrency(event.ticketPrice)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-[var(--color-ink-muted)] block">
                      Availability
                    </span>
                    <span className="text-sm font-medium">{event.availableSeats} seats left</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <label htmlFor="ticket-quantity-input" className="text-sm font-medium">
                    Number of tickets
                  </label>
                  <div className="flex items-center border border-[var(--color-border)]">
                    <button
                      type="button"
                      aria-label="Decrease tickets"
                      onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                      disabled={tickets <= 1 || mutation.isPending}
                      className="p-2.5 hover:bg-[var(--color-surface)] disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      id="ticket-quantity-input"
                      type="number"
                      min={1}
                      max={maxSelectable}
                      value={tickets}
                      onChange={(e) => {
                        const val = Number.parseInt(e.target.value, 10);
                        if (Number.isNaN(val)) {
                          setTickets(1);
                        } else {
                          setTickets(Math.min(maxSelectable, Math.max(1, val)));
                        }
                      }}
                      className="w-14 text-center font-[var(--font-mono)] text-sm py-2 focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Increase tickets"
                      onClick={() => setTickets((prev) => Math.min(maxSelectable, prev + 1))}
                      disabled={tickets >= maxSelectable || mutation.isPending}
                      className="p-2.5 hover:bg-[var(--color-surface)] disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-[var(--color-border)] flex items-center justify-between">
                  <span className="text-sm font-medium text-[var(--color-ink-muted)]">
                    Total Amount
                  </span>
                  <span
                    data-testid="booking-total-price"
                    className="font-[var(--font-mono)] text-2xl font-semibold"
                  >
                    {formatCurrency(totalAmount)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={mutation.isPending || event.availableSeats <= 0}
                  onClick={() => mutation.mutate(tickets)}
                  className="w-full py-3 bg-[var(--color-accent)] text-white text-sm font-semibold hover:bg-[var(--color-accent-hover)] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {mutation.isPending ? 'Reserving Seats...' : 'Confirm Booking'}
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
