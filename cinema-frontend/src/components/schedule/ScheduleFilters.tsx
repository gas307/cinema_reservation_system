import { ChangeEvent } from 'react';
import type { Genre } from '../../types/schedule.types';

const GENRES: Genre[] = [
  'ACTION', 'COMEDY', 'DRAMA', 'HORROR', 'THRILLER',
  'ANIMATION', 'DOCUMENTARY', 'ROMANCE', 'SCI_FI', 'OTHER',
];

interface ScheduleFiltersProps {
  date: string;
  title: string;
  genre: string;
  onDateChange: (value: string) => void;
  onTitleChange: (value: string) => void;
  onGenreChange: (value: string) => void;
}

export default function ScheduleFilters({
  date,
  title,
  genre,
  onDateChange,
  onTitleChange,
  onGenreChange,
}: ScheduleFiltersProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 mb-6">
      <input
        type="date"
        value={date}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onDateChange(e.target.value)}
        className="px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        aria-label="Filter by date"
      />
      <input
        type="text"
        value={title}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onTitleChange(e.target.value)}
        placeholder="Search by title..."
        className="px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 flex-1"
        aria-label="Filter by title"
      />
      <select
        value={genre}
        onChange={(e: ChangeEvent<HTMLSelectElement>) => onGenreChange(e.target.value)}
        className="px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        aria-label="Filter by genre"
      >
        <option value="">All Genres</option>
        {GENRES.map((g) => (
          <option key={g} value={g}>
            {g.replace('_', ' ')}
          </option>
        ))}
      </select>
    </div>
  );
}
