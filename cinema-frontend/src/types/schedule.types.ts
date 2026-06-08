// ─── Schedule Management Context DTOs ────────────────────────────────────────

export type Genre =
  | 'ACTION'
  | 'COMEDY'
  | 'DRAMA'
  | 'HORROR'
  | 'THRILLER'
  | 'ANIMATION'
  | 'DOCUMENTARY'
  | 'ROMANCE'
  | 'SCI_FI'
  | 'OTHER';

export type AgeCategory = 'G' | 'PG' | 'PG_13' | 'R' | 'NC_17';

export type TicketType = 'NORMAL' | 'STUDENT' | 'SENIOR' | 'CHILD';

export interface ScreeningSummary {
  screeningId: string;
  movieTitle: string;
  startTime: string;
  hallName: string;
  basePrice: number;
}

export interface ScreeningDetails {
  screeningId: string;
  movie: {
    id: string;
    title: string;
    description: string;
    durationMin: number;
    genre: Genre;
    ageCategory: AgeCategory;
  };
  hall: {
    id: string;
    name: string;
    seatCount: number;
  };
  startTime: string;
  endTime: string;
  basePrice: number;
  discountRules: DiscountRule[];
}

export interface DiscountRule {
  ticketType: TicketType;
  fraction: number;
}

export interface ScreeningSeat {
  seatId: string;
  row: string;
  number: number;
  occupied: boolean;
}

// ─── Admin DTOs ──────────────────────────────────────────────────────────────

export interface MovieSummary {
  id: string;
  title: string;
  durationMin: number;
  genre: Genre;
  ageCategory: AgeCategory;
  active: boolean;
}

export interface AddMovieRequest {
  title: string;
  description: string;
  durationMin: number;
  genre: Genre;
  ageCategory: AgeCategory;
}

export interface EditMovieRequest {
  title: string;
  description: string;
  durationMin: number;
  genre: Genre;
  ageCategory: AgeCategory;
}

export interface AddScreeningRequest {
  movieId: string;
  cinemaHallId: string;
  startTime: string;
  endTime: string;
  basePrice: number;
}

export interface EditScreeningRequest {
  startTime: string;
  endTime: string;
  cinemaHallId: string;
  basePrice: number;
}

export interface ScreeningAdminSummary {
  id: string;
  movieTitle: string;
  hallName: string;
  startTime: string;
  status: string;
  basePrice: number;
}

export interface CinemaHallSummary {
  id: string;
  name: string;
}
