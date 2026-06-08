// ─── Booking Context DTOs ────────────────────────────────────────────────────

import type { TicketType } from './schedule.types';

export interface SeatSelectionDto {
  seatId: string;
  ticketType: TicketType;
}

export interface CreateReservationRequest {
  screeningId: string;
  seats: SeatSelectionDto[];
}

export interface CreateReservationResponse {
  reservationId: string;
  totalPrice: number;
  expiresAt: string;
  paymentLink: string;
}

export type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED';

export interface ReservationDetails {
  reservationId: string;
  screeningId: string;
  status: ReservationStatus;
  totalPrice: number;
  expiresAt: string;
  seats: Array<{
    seatId: string;
    ticketType: string;
    finalPrice: number;
  }>;
}

export interface TicketDetails {
  ticketId: string;
  reservationId: string;
  screeningId: string;
  seats: Array<{
    seatId: string;
    rowLabel: string;
    seatNumber: number;
    ticketType: string;
    finalPrice: number;
  }>;
  /** Raw text string used for QR code generation (NOT a PNG) */
  qrCodeData: string;
  createdAt: string;
}
