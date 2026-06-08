import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import ConfirmDialog from '../../components/shared/ConfirmDialog';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import {
  getAdminScreenings,
  addScreening,
  updateScreening,
  deleteScreening,
  setScreeningPrice,
  getMovies,
  getCinemaHalls,
} from '../../api/schedule.api';
import { validateBasePrice } from '../../utils/validation';
import { formatDateTime } from '../../utils/formatters';
import type {
  ScreeningAdminSummary,
  MovieSummary,
  CinemaHallSummary,
} from '../../types/schedule.types';

interface ScreeningFormData {
  movieId: string;
  cinemaHallId: string;
  startTime: string;
  endTime: string;
  basePrice: string;
}

const emptyForm: ScreeningFormData = {
  movieId: '',
  cinemaHallId: '',
  startTime: '',
  endTime: '',
  basePrice: '',
};

export default function ScreeningManagementPage() {
  const [screenings, setScreenings] = useState<ScreeningAdminSummary[]>([]);
  const [movies, setMovies] = useState<MovieSummary[]>([]);
  const [halls, setHalls] = useState<CinemaHallSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState<ScreeningFormData>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ScreeningAdminSummary | null>(null);
  const [priceEditing, setPriceEditing] = useState<{ id: string; value: string } | null>(null);

  useEffect(() => {
    fetchAll();
  }, []);

  async function fetchAll() {
    setLoading(true);
    try {
      const [s, m, h] = await Promise.all([getAdminScreenings(), getMovies(), getCinemaHalls()]);
      setScreenings(s);
      setMovies(m);
      setHalls(h);
    } catch {
      toast.error('Failed to load data.');
    } finally {
      setLoading(false);
    }
  }

  function validate(): boolean {
    const priceErr = validateBasePrice(formData.basePrice);
    const movieErr = formData.movieId ? null : 'Please select a movie.';
    const hallErr = formData.cinemaHallId ? null : 'Please select a hall.';
    const startErr = formData.startTime ? null : 'Start time is required.';
    const endErr = formData.endTime ? null : 'End time is required.';
    setErrors({ basePrice: priceErr, movieId: movieErr, cinemaHallId: hallErr, startTime: startErr, endTime: endErr });
    return !priceErr && !movieErr && !hallErr && !startErr && !endErr;
  }

  async function handleSubmit() {
    if (!validate()) return;
    setSubmitting(true);
    setBackendError(null);
    try {
      if (editingId) {
        await updateScreening(editingId, {
          startTime: new Date(formData.startTime).toISOString(),
          endTime: new Date(formData.endTime).toISOString(),
          cinemaHallId: formData.cinemaHallId,
          basePrice: Number(formData.basePrice),
        });
        toast.success('Screening updated.');
      } else {
        await addScreening({
          movieId: formData.movieId,
          cinemaHallId: formData.cinemaHallId,
          startTime: new Date(formData.startTime).toISOString(),
          endTime: new Date(formData.endTime).toISOString(),
          basePrice: Number(formData.basePrice),
        });
        toast.success('Screening added.');
      }
      setFormData(emptyForm);
      setEditingId(null);
      setErrors({});
      await fetchAll();
    } catch (err: unknown) {
      const msg = extractError(err);
      const status = extractStatus(err);
      if (status === 409 || msg.toLowerCase().includes('occupied') || msg.toLowerCase().includes('conflict') || msg.toLowerCase().includes('collision')) {
        setBackendError('Collision detected: This hall is already booked for another movie at this time.');
      } else {
        setBackendError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(screening: ScreeningAdminSummary) {
    setEditingId(screening.id);
    setFormData({
      movieId: '',
      cinemaHallId: '',
      startTime: '',
      endTime: '',
      basePrice: String(screening.basePrice),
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
      await deleteScreening(deleteTarget.id);
      toast.success('Screening deleted.');
      setScreenings((prev) => prev.filter((s) => s.id !== deleteTarget.id));
    } catch (err: unknown) {
      toast.error(extractError(err));
    } finally {
      setDeleteTarget(null);
    }
  }

  async function handleSetPrice(id: string, value: string) {
    const err = validateBasePrice(value);
    if (err) {
      toast.error(err);
      return;
    }
    try {
      await setScreeningPrice(id, Number(value));
      toast.success('Price updated.');
      setPriceEditing(null);
      await fetchAll();
    } catch (err: unknown) {
      toast.error(extractError(err));
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-6xl mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Screening Management</h1>

      {/* Form */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 mb-8 shadow-sm">
        <h2 className="text-lg font-semibold mb-4">
          {editingId ? 'Edit Screening' : 'Add Screening'}
        </h2>

        {!editingId && (
          <>
            {/* Movie dropdown */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Movie</label>
              <select
                value={formData.movieId}
                onChange={(e) => setFormData({ ...formData, movieId: e.target.value })}
                className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
                  errors.movieId ? 'border-red-500' : 'border-gray-300'
                }`}
              >
                <option value="">— Select movie —</option>
                {movies.map((m) => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </select>
              {errors.movieId && <p className="mt-1 text-sm text-red-600">{errors.movieId}</p>}
            </div>
          </>
        )}

        {/* Hall dropdown */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Cinema Hall</label>
          <select
            value={formData.cinemaHallId}
            onChange={(e) => setFormData({ ...formData, cinemaHallId: e.target.value })}
            className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
              errors.cinemaHallId ? 'border-red-500' : 'border-gray-300'
            }`}
          >
            <option value="">— Select hall —</option>
            {halls.map((h) => (
              <option key={h.id} value={h.id}>{h.name}</option>
            ))}
          </select>
          {errors.cinemaHallId && <p className="mt-1 text-sm text-red-600">{errors.cinemaHallId}</p>}
        </div>

        {/* Start Time */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
          <input
            type="datetime-local"
            value={formData.startTime}
            onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
            className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
              errors.startTime ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.startTime && <p className="mt-1 text-sm text-red-600">{errors.startTime}</p>}
        </div>

        {/* End Time */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
          <input
            type="datetime-local"
            value={formData.endTime}
            onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
            className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
              errors.endTime ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.endTime && <p className="mt-1 text-sm text-red-600">{errors.endTime}</p>}
        </div>

        {/* Base Price */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Base Price</label>
          <input
            type="number"
            step="0.01"
            value={formData.basePrice}
            onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
            placeholder="e.g. 25.00"
            className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 ${
              errors.basePrice ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.basePrice && <p className="mt-1 text-sm text-red-600">{errors.basePrice}</p>}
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
            {submitting ? 'Saving...' : editingId ? 'Update Screening' : 'Add Screening'}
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

      {/* Screening List */}
      {screenings.length === 0 ? (
        <p className="text-gray-500">No screenings scheduled.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border border-gray-200 rounded-lg overflow-hidden">
            <thead className="bg-gray-50 text-gray-700">
              <tr>
                <th className="px-4 py-3">Movie</th>
                <th className="px-4 py-3">Hall</th>
                <th className="px-4 py-3">Start Time</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {screenings.map((s) => (
                <tr key={s.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{s.movieTitle}</td>
                  <td className="px-4 py-3">{s.hallName}</td>
                  <td className="px-4 py-3">{formatDateTime(s.startTime)}</td>
                  <td className="px-4 py-3">
                    <span className="inline-block px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700">
                      {s.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {priceEditing?.id === s.id ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          step="0.01"
                          value={priceEditing.value}
                          onChange={(e) => setPriceEditing({ id: s.id, value: e.target.value })}
                          className="w-20 px-2 py-1 border border-gray-300 rounded text-xs"
                        />
                        <button
                          onClick={() => handleSetPrice(s.id, priceEditing.value)}
                          className="text-green-600 hover:text-green-800 text-xs font-medium"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setPriceEditing(null)}
                          className="text-gray-500 hover:text-gray-700 text-xs"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <span
                        className="cursor-pointer hover:text-indigo-600"
                        onClick={() => setPriceEditing({ id: s.id, value: String(s.basePrice) })}
                        title="Click to edit price"
                      >
                        {s.basePrice.toFixed(2)} PLN
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 space-x-2">
                    <button
                      onClick={() => startEdit(s)}
                      className="text-indigo-600 hover:text-indigo-800 text-xs font-medium"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setDeleteTarget(s)}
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
          title="Delete Screening"
          message={`Delete screening "${deleteTarget.movieTitle}" at ${formatDateTime(deleteTarget.startTime)}?`}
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

function extractStatus(err: unknown): number | null {
  if (err && typeof err === 'object' && 'response' in err) {
    const resp = (err as { response?: { status?: number } }).response;
    return resp?.status ?? null;
  }
  return null;
}
