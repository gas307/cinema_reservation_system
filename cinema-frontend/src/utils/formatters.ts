import { format, parseISO } from 'date-fns';

export function formatDate(isoString: string): string {
  return format(parseISO(isoString), 'dd MMM yyyy');
}

export function formatTime(isoString: string): string {
  return format(parseISO(isoString), 'HH:mm');
}

export function formatDateTime(isoString: string): string {
  return format(parseISO(isoString), 'dd MMM yyyy, HH:mm');
}

export function formatPrice(amount: number): string {
  return `${amount.toFixed(2)} PLN`;
}
