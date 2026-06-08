// ─── Payment Context DTOs ────────────────────────────────────────────────────

export interface CreatePaymentRequest {
  reservationId: string;
  amount: number;
}

export interface CreatePaymentResponse {
  paymentId: string;
  paymentLink: string;
}

export type PaymentStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'REFUNDED';

export interface PaymentStatusResponse {
  paymentId: string;
  status: PaymentStatus;
}
