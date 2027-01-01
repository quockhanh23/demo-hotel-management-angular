import { BOOKING_STATUS_LABEL } from '../models/booking';

const STATUS_CLASS: Record<string, string> = {
  PENDING: 'status-pending',
  CONFIRMED: 'status-confirmed',
  CANCELLED: 'status-cancelled',
  COMPLETED: 'status-completed'
};

export function statusLabel(status: string): string {
  return BOOKING_STATUS_LABEL[status] ?? status;
}

export function statusClass(status: string): string {
  return 'status ' + (STATUS_CLASS[status] ?? '');
}
