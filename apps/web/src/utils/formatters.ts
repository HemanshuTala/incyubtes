import { EventCategory } from '../types/api';

const CATEGORY_LABELS: Record<EventCategory, string> = {
  CONCERT: 'Concert',
  CONFERENCE: 'Conference',
  SPORTS: 'Sports',
  THEATRE: 'Theatre',
  OTHER: 'Salon & Culture',
};

const CATEGORY_FALLBACK_IMAGES: Record<EventCategory, string> = {
  CONCERT:
    'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
  CONFERENCE:
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
  SPORTS:
    'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=1200&q=80',
  THEATRE:
    'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&q=80',
  OTHER:
    'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1200&q=80',
};

export function getCategoryLabel(category: EventCategory): string {
  return CATEGORY_LABELS[category] ?? category;
}

export function getEventImage(
  imageUrl: string | null | undefined,
  category: EventCategory,
): string {
  return imageUrl && imageUrl.trim().length > 0 ? imageUrl : CATEGORY_FALLBACK_IMAGES[category];
}

export function formatCurrency(amount: string | number): string {
  const numeric = typeof amount === 'number' ? amount : Number(amount);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(numeric) ? numeric : 0);
}

/**
 * Computes exact total price in integer paise to avoid floating-point rounding drift.
 */
export function calculateDecimalTotal(unitPrice: string, tickets: number): string {
  const [wholePart, fracPart = ''] = unitPrice.trim().split('.');
  const paddedFrac = (fracPart + '00').slice(0, 2);
  const paisePerTicket =
    Number.parseInt(wholePart || '0', 10) * 100 + Number.parseInt(paddedFrac, 10);
  const totalPaise = paisePerTicket * tickets;
  const rupees = Math.floor(totalPaise / 100);
  const paise = Math.abs(totalPaise % 100)
    .toString()
    .padStart(2, '0');
  return `${rupees}.${paise}`;
}

export function formatEventDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(isoDate));
}

export function formatEventTime(isoDate: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoDate));
}

export function isPastEvent(startAt: string): boolean {
  return new Date(startAt).getTime() <= Date.now();
}
