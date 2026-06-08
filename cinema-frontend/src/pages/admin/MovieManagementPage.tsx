import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import FormField from '../../components/shared/FormField';
import ConfirmDialog from '../../components/shared/ConfirmDialog';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import { getMovies, addMovie, updateMovie, deleteMovie } from '../../api/schedule.api';
import { validateTitle, validateDescription, validateDuration } from '../../utils/validation';
import type { MovieSummary, Genre, AgeCategory } from '../../types/schedule.types';

const GENRES: Genre[] = [
  'ACTION', 'COMEDY', 'DRAMA', 'HORROR', 'THRILLER',
  'ANIMATION', 'DOCUMENTARY', 'ROMANCE', 'SCI_FI', 'OTHER',
];

const AGE_CATEGORIES: AgeCategory[] = ['G', 'PG', 'PG_13', 'R', 'NC_17'];

interface MovieFormData {
  title: string;
  description: string;
  durationMin: string;
  genre: Genre;
  ageCategory: AgeCategory;
}

const emptyForm: MovieFormData = {
  title: '',
  description: '',
  durationMin: '',
  genre: 'DRAMA',
  ageCategory: 'PG',
};

export default function MovieManagementPage() {
  const [movies, setMovies] = useState<MovieSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState<MovieFormData>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MovieSummary | null>(null);

  useEffect(() => {
    fetchMovies();
  }, []);

  async function fetchMovies() {
    setLoading(true);
    try {
      const data = await getMovies();
      setMovies(data);
    } catch {
      toast.error('Failed to load movies.');
    } finally {
      setLoading(false);
    }
  }

  function validate(): boolean {
    const titleErr = validateTitle(formData.title);
    const descErr = validateDescription(formData.description);
    const durErr = validateDuration(formData.durationMin);
    setErrors({ title: titleErr, description: descErr, durationMin: durErr });
    return !titleErr && !descErr && !durErr;
  }

  async function handleSubmit() {
    if (!validate()) return;
    setSubmitting(true);
    setBackendError(null);
    const payload = {
      title: formData.title,
      description: formData.description,
      durationMin: Number(formData.durationMin),
      genre: formData.genre,
      ageCategory: formData.ageCategory,
    };
    try {
      if (editingId) {
        await updateMovie(editingId, payload);
        toast.success('Movie updated successfully.');
      } else {
        await addMovie(payload);
        toast.success('Movie added successfully.');
      }
      setFormData(emptyForm);
      setEditingId(null);
      setErrors({});
      await fetchMovies();
    } catch (err: unknown) {
      const msg = extractError(err);
      setBackendError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(movie: MovieSummary) {
    setEditingId(movie.id);
    setFormData({
      title: movie.title,
      description: '',
      durationMin: String(movie.durationMin),
      genre: movie.genre,
      ageCategory: movie.ageCategory,
    });
    setErrors({});
    setBackendError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setFormData(emptyForm);
    setErrors({});
    setBackendError(null);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteMovie(deleteTarget.id);
      toast.success('Movie deleted.');
      setMovies((prev) => prev.filter((m) => m.id !== deleteTarget.id));
    } catch (err: unknown) {
      const msg = extractError(err);
      setBackendError(msg);
      toast.error(msg);
    } finally {
      setDeleteTarget(null);
    }
  }

  return (
    <div className="max-w-5xl mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Movie Management</h1>

      {/* Form */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 mb-8 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">
          {editingId ? 'Edit Movie' : 'Add Movie'}
        </h2>

        <FormField
          label="Title"
          value={formData.title}
          onChange={(v) => setFormData({ ...formData, title: v })}
          error={errors.title}
          placeholder="Movie title"
        />

        {/* Textarea for description */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Movie description"
            rows={3}
            className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
              errors.description ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
        </div>

        <FormField
          label="Duration (minutes)"
          type="number"
          value={formData.durationMin}
          onChange={(v) => setFormData({ ...formData, durationMin: v })}
          error={errors.durationMin}
          placeholder="e.g. 120"
        />

        {/* Genre dropdown */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Genre</label>
          <select
            value={formData.genre}
            onChange={(e) => setFormData({ ...formData, genre: e.target.value as Genre })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            {GENRES.map((g) => (
              <option key={g} value={g}>{g.replace('_', ' ')}</option>
            ))}
          </select>
        </div>

        {/* Age Category dropdown */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Age Category</label>
          <select
            value={formData.ageCategory}
            onChange={(e) => setFormData({ ...formData, ageCategory: e.target.value as AgeCategory })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            {AGE_CATEGORIES.map((ac) => (
              <option key={ac} value={ac}>{ac.replace('_', ' ')}</option>
            ))}
          </select>
        </div>

        {backendError && (
          <p className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded p-2">
            {backendError}
          </p>
        )}

        <div className="flex gap-3">
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Saving...' : editingId ? 'Update Movie' : 'Add Movie'}
          </button>
          {editingId && (
            <button
              onClick={cancelEdit}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded hover:bg-gray-200"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Movie List */}
      {loading ? (
        <LoadingSpinner />
      ) : movies.length === 0 ? (
        <p className="text-gray-500">No movies in the catalog.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border border-gray-200 rounded-lg overflow-hidden">
            <thead className="bg-gray-50 text-gray-700">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Genre</th>
                <th className="px-4 py-3">Age</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {movies.map((movie) => (
                <tr key={movie.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{movie.title}</td>
                  <td className="px-4 py-3">{movie.genre.replace('_', ' ')}</td>
                  <td className="px-4 py-3">{movie.ageCategory.replace('_', ' ')}</td>
                  <td className="px-4 py-3">{movie.durationMin} min</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${
                      movie.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {movie.active ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="px-4 py-3 space-x-2">
                    <button
                      onClick={() => startEdit(movie)}
                      className="text-indigo-600 hover:text-indigo-800 text-xs font-medium"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setDeleteTarget(movie)}
                      className="text-red-600 hover:text-red-800 text-xs font-medium"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete Movie"
          message={`Are you sure you want to delete "${deleteTarget.title}"? This cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}

function extractError(err: unknown): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const resp = (err as { response?: { data?: { message?: string; error?: string } } }).response;
    return resp?.data?.message || resp?.data?.error || 'An error occurred.';
  }
  return 'An error occurred.';
}
