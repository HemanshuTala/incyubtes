import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { PageLoader } from '../components/LoadingState';
import { extractApiError } from '../services/apiClient';
import { eventService } from '../services/eventService';

const eventFormSchema = z
  .object({
    eventCode: z.string().trim().min(2, 'Event code must be at least 2 characters').max(64),
    name: z.string().trim().min(2, 'Event title must be at least 2 characters').max(200),
    description: z.string().trim().min(10, 'Description must be at least 10 characters').max(5000),
    venue: z.string().trim().min(2, 'Venue must be at least 2 characters').max(200),
    imageUrl: z.union([z.string().trim().url('Image URL must be valid'), z.literal('')]).optional(),
    category: z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'OTHER']),
    startAt: z.string().min(1, 'Start date and time is required'),
    endAt: z.string().optional(),
    ticketPrice: z.coerce.number().min(0, 'Ticket price cannot be negative'),
    totalSeats: z.coerce
      .number()
      .int('Total seats must be a whole integer')
      .min(0, 'Must be 0 or more'),
  })
  .refine(
    (data) => !data.endAt || new Date(data.endAt).getTime() > new Date(data.startAt).getTime(),
    { message: 'End time must be after start time', path: ['endAt'] },
  );

type EventFormValues = z.infer<typeof eventFormSchema>;

function toDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export function AdminEventFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [loadingExisting, setLoadingExisting] = useState(isEdit);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      category: 'CONCERT',
      ticketPrice: 500,
      totalSeats: 100,
    },
  });

  useEffect(() => {
    if (!id) return;
    let active = true;
    eventService
      .getEventById(id)
      .then((event) => {
        if (!active) return;
        reset({
          eventCode: event.eventCode,
          name: event.name,
          description: event.description,
          venue: event.venue,
          imageUrl: event.imageUrl ?? '',
          category: event.category,
          startAt: toDatetimeLocal(event.startAt),
          endAt: toDatetimeLocal(event.endAt),
          ticketPrice: Number(event.ticketPrice),
          totalSeats: event.totalSeats,
        });
      })
      .catch((err) => {
        if (active) setServerError(extractApiError(err).message);
      })
      .finally(() => {
        if (active) setLoadingExisting(false);
      });
    return () => {
      active = false;
    };
  }, [id, reset]);

  const onSubmit = async (values: EventFormValues) => {
    setServerError(null);
    const payload = {
      eventCode: values.eventCode.trim().toUpperCase(),
      name: values.name.trim(),
      description: values.description.trim(),
      venue: values.venue.trim(),
      imageUrl: values.imageUrl?.trim() || undefined,
      category: values.category,
      startAt: new Date(values.startAt).toISOString(),
      endAt: values.endAt ? new Date(values.endAt).toISOString() : null,
      ticketPrice: values.ticketPrice,
      totalSeats: values.totalSeats,
    };

    try {
      if (isEdit && id) {
        await eventService.updateEvent(id, payload);
        await queryClient.invalidateQueries({ queryKey: ['event', id] });
      } else {
        await eventService.createEvent(payload);
      }
      await queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      navigate('/admin', { replace: true });
    } catch (err) {
      setServerError(extractApiError(err).message);
    }
  };

  if (loadingExisting) {
    return <PageLoader label="Loading event configuration..." />;
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <Link
        to="/admin"
        className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Admin Console
      </Link>

      <div className="bg-[var(--color-paper)] border border-[var(--color-border)] p-6 sm:p-8">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-accent)] font-semibold mb-1.5">
          {isEdit ? 'Edit Listing' : 'New Listing'}
        </p>
        <h1 className="text-3xl font-semibold mb-6">
          {isEdit ? 'Update Event Details' : 'Publish New Event'}
        </h1>

        {serverError && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 p-3 bg-[var(--color-accent-soft)] border border-[var(--color-accent)]/30 text-xs text-[var(--color-accent)]"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="event-code" className="block text-xs font-semibold uppercase mb-1.5">
                Event Code
              </label>
              <input
                id="event-code"
                type="text"
                {...register('eventCode')}
                placeholder="CON-NOCTURNE-2026"
                className="w-full px-3.5 py-2.5 border border-[var(--color-border)] font-[var(--font-mono)] text-sm"
              />
              {errors.eventCode && (
                <p className="text-xs text-[var(--color-accent)] mt-1">
                  {errors.eventCode.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="event-category"
                className="block text-xs font-semibold uppercase mb-1.5"
              >
                Category
              </label>
              <select
                id="event-category"
                {...register('category')}
                className="w-full px-3.5 py-2.5 border border-[var(--color-border)] text-sm bg-[var(--color-paper)]"
              >
                <option value="CONCERT">Concert</option>
                <option value="CONFERENCE">Conference</option>
                <option value="THEATRE">Theatre</option>
                <option value="SPORTS">Sports</option>
                <option value="OTHER">Salon &amp; Culture</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="event-title" className="block text-xs font-semibold uppercase mb-1.5">
              Event Title
            </label>
            <input
              id="event-title"
              type="text"
              {...register('name')}
              placeholder="Nocturne Symphony Under the Dome"
              className="w-full px-3.5 py-2.5 border border-[var(--color-border)] text-sm"
            />
            {errors.name && (
              <p className="text-xs text-[var(--color-accent)] mt-1">{errors.name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="event-venue" className="block text-xs font-semibold uppercase mb-1.5">
                Venue
              </label>
              <input
                id="event-venue"
                type="text"
                {...register('venue')}
                placeholder="Grand Rotunda Hall, Mumbai"
                className="w-full px-3.5 py-2.5 border border-[var(--color-border)] text-sm"
              />
              {errors.venue && (
                <p className="text-xs text-[var(--color-accent)] mt-1">{errors.venue.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="event-image" className="block text-xs font-semibold uppercase mb-1.5">
                Cover Image URL (Optional)
              </label>
              <input
                id="event-image"
                type="url"
                {...register('imageUrl')}
                placeholder="https://images.unsplash.com/..."
                className="w-full px-3.5 py-2.5 border border-[var(--color-border)] text-sm"
              />
              {errors.imageUrl && (
                <p className="text-xs text-[var(--color-accent)] mt-1">{errors.imageUrl.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="event-start" className="block text-xs font-semibold uppercase mb-1.5">
                Start Date &amp; Time
              </label>
              <input
                id="event-start"
                type="datetime-local"
                {...register('startAt')}
                className="w-full px-3.5 py-2.5 border border-[var(--color-border)] text-sm"
              />
              {errors.startAt && (
                <p className="text-xs text-[var(--color-accent)] mt-1">{errors.startAt.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="event-end" className="block text-xs font-semibold uppercase mb-1.5">
                End Date &amp; Time (Optional)
              </label>
              <input
                id="event-end"
                type="datetime-local"
                {...register('endAt')}
                className="w-full px-3.5 py-2.5 border border-[var(--color-border)] text-sm"
              />
              {errors.endAt && (
                <p className="text-xs text-[var(--color-accent)] mt-1">{errors.endAt.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="event-price" className="block text-xs font-semibold uppercase mb-1.5">
                Ticket Price (INR)
              </label>
              <input
                id="event-price"
                type="number"
                step="0.01"
                min={0}
                {...register('ticketPrice')}
                className="w-full px-3.5 py-2.5 border border-[var(--color-border)] font-[var(--font-mono)] text-sm"
              />
              {errors.ticketPrice && (
                <p className="text-xs text-[var(--color-accent)] mt-1">
                  {errors.ticketPrice.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="event-seats" className="block text-xs font-semibold uppercase mb-1.5">
                Total Seats
              </label>
              <input
                id="event-seats"
                type="number"
                min={0}
                step={1}
                {...register('totalSeats')}
                className="w-full px-3.5 py-2.5 border border-[var(--color-border)] font-[var(--font-mono)] text-sm"
              />
              {errors.totalSeats && (
                <p className="text-xs text-[var(--color-accent)] mt-1">
                  {errors.totalSeats.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="event-description"
              className="block text-xs font-semibold uppercase mb-1.5"
            >
              Description
            </label>
            <textarea
              id="event-description"
              rows={4}
              {...register('description')}
              placeholder="Describe the program, speakers or performers, seating format, and entry notes..."
              className="w-full px-3.5 py-2.5 border border-[var(--color-border)] text-sm"
            />
            {errors.description && (
              <p className="text-xs text-[var(--color-accent)] mt-1">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <Link
              to="/admin"
              className="px-5 py-2.5 border border-[var(--color-border)] text-sm font-medium"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-[var(--color-ink)] text-white text-sm font-semibold hover:bg-[var(--color-accent)] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Publish Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
