import apiClient from './client';
import type {
  ScreeningSummary,
  ScreeningDetails,
  ScreeningSeat,
  MovieSummary,
  AddMovieRequest,
  EditMovieRequest,
  AddScreeningRequest,
  EditScreeningRequest,
  ScreeningAdminSummary,
  DiscountRule,
  CinemaHallSummary,
} from '../types/schedule.types';
import type { Genre, TicketType } from '../types/schedule.types';

// ─── Public endpoints ────────────────────────────────────────────────────────

export interface ScheduleFilters {
  date?: string;
  title?: string;
  genre?: Genre;
}

export async function getScreenings(filters?: ScheduleFilters): Promise<ScreeningSummary[]> {
  const params = new URLSearchParams();
  if (filters?.date) params.set('date', filters.date);
  if (filters?.title) params.set('title', filters.title);
  if (filters?.genre) params.set('genre', filters.genre);

  const response = await apiClient.get<ScreeningSummary[]>('/schedule/screenings', { params });
  return response.data;
}

export async function getScreeningDetails(id: string): Promise<ScreeningDetails> {
  const response = await apiClient.get<ScreeningDetails>(`/schedule/screenings/${id}`);
  return response.data;
}

export async function getScreeningSeats(id: string): Promise<ScreeningSeat[]> {
  const response = await apiClient.get<ScreeningSeat[]>(`/schedule/screenings/${id}/seats`);
  return response.data;
}

// ─── Admin endpoints ─────────────────────────────────────────────────────────

export async function getMovies(): Promise<MovieSummary[]> {
  const response = await apiClient.get<MovieSummary[]>('/schedule/admin/movies');
  return response.data;
}

export async function addMovie(data: AddMovieRequest): Promise<{ movieId: string }> {
  const response = await apiClient.post<{ movieId: string }>('/schedule/admin/movies', data);
  return response.data;
}

export async function updateMovie(id: string, data: EditMovieRequest): Promise<void> {
  await apiClient.put(`/schedule/admin/movies/${id}`, data);
}

export async function deleteMovie(id: string): Promise<void> {
  await apiClient.delete(`/schedule/admin/movies/${id}`);
}

export async function getAdminScreenings(): Promise<ScreeningAdminSummary[]> {
  const response = await apiClient.get<ScreeningAdminSummary[]>('/schedule/admin/screenings');
  return response.data;
}

export async function addScreening(data: AddScreeningRequest): Promise<{ screeningId: string }> {
  const response = await apiClient.post<{ screeningId: string }>('/schedule/admin/screenings', data);
  return response.data;
}

export async function updateScreening(id: string, data: EditScreeningRequest): Promise<void> {
  await apiClient.put(`/schedule/admin/screenings/${id}`, data);
}

export async function deleteScreening(id: string): Promise<void> {
  await apiClient.delete(`/schedule/admin/screenings/${id}`);
}

export async function setScreeningPrice(id: string, basePrice: number): Promise<void> {
  await apiClient.put(`/schedule/admin/screenings/${id}/price`, { basePrice });
}

export async function getDiscounts(): Promise<DiscountRule[]> {
  const response = await apiClient.get<DiscountRule[]>('/schedule/admin/discounts');
  return response.data;
}

export async function updateDiscount(ticketType: TicketType, fraction: number): Promise<void> {
  await apiClient.put(`/schedule/admin/discounts/${ticketType}`, { fraction });
}

export async function getCinemaHalls(): Promise<CinemaHallSummary[]> {
  const response = await apiClient.get<CinemaHallSummary[]>('/schedule/admin/halls');
  return response.data;
}
