import apiClient from './client';
import type {
  CreateReservationRequest,
  CreateReservationResponse,
  ReservationDetails,
  TicketDetails,
} from '../types/booking.types';

export async function createReservation(data: CreateReservationRequest): Promise<CreateReservationResponse> {
  const response = await apiClient.post<CreateReservationResponse>('/booking/reservations', data);
  return response.data;
}

export async function getReservationDetails(id: string): Promise<ReservationDetails> {
  const response = await apiClient.get<ReservationDetails>(`/booking/reservations/${id}`);
  return response.data;
}

export async function cancelReservation(id: string): Promise<void> {
  await apiClient.delete(`/booking/reservations/${id}`);
}

export async function getTickets(): Promise<TicketDetails[]> {
  const response = await apiClient.get<TicketDetails[]>('/booking/tickets');
  return response.data;
}

/**
 * Gets the raw QR code data for a ticket.
 * The backend returns the QR token as a text string, NOT a PNG image.
 * The frontend uses qrcode.react to render it visually.
 */
export async function getTicketQr(id: string): Promise<string> {
  const response = await apiClient.get<{ qrCodeData: string }>(`/booking/tickets/${id}/qr`);
  return response.data.qrCodeData;
}
