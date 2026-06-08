import apiClient from './client';
import type {
  CreatePaymentRequest,
  CreatePaymentResponse,
  PaymentStatusResponse,
} from '../types/payment.types';

export async function createPayment(data: CreatePaymentRequest): Promise<CreatePaymentResponse> {
  const response = await apiClient.post<CreatePaymentResponse>('/payment/payments', data);
  return response.data;
}

export async function getPaymentStatus(id: string): Promise<PaymentStatusResponse> {
  const response = await apiClient.get<PaymentStatusResponse>(`/payment/payments/${id}/status`);
  return response.data;
}

export async function cancelPayment(id: string): Promise<void> {
  await apiClient.delete(`/payment/payments/${id}`);
}
