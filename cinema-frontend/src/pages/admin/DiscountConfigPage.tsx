import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import { getDiscounts, updateDiscount } from '../../api/schedule.api';
import { validateDiscountFraction } from '../../utils/validation';
import type { DiscountRule, TicketType } from '../../types/schedule.types';

export default function DiscountConfigPage() {
  const [discounts, setDiscounts] = useState<DiscountRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [saving, setSaving] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchDiscounts();
  }, []);

  async function fetchDiscounts() {
    setLoading(true);
    try {
      const data = await getDiscounts();
      setDiscounts(data);
      const initial: Record<string, string> = {};
      data.forEach((d) => {
        initial[d.ticketType] = String(d.fraction);
      });
      setInputs(initial);
    } catch {
      toast.error('Failed to load discounts.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSave(ticketType: TicketType) {
    const value = inputs[ticketType] ?? '';
    const err = validateDiscountFraction(value);
    if (err) {
      setErrors((prev) => ({ ...prev, [ticketType]: err }));
      return;
    }
    setErrors((prev) => ({ ...prev, [ticketType]: null }));
    setSaving((prev) => ({ ...prev, [ticketType]: true }));
    try {
      await updateDiscount(ticketType, Number(value));
      toast.success(`Discount for ${ticketType} updated.`);
      setDiscounts((prev) =>
        prev.map((d) => (d.ticketType === ticketType ? { ...d, fraction: Number(value) } : d))
      );
    } catch (err: unknown) {
      const msg = extractError(err);
      setErrors((prev) => ({ ...prev, [ticketType]: msg }));
    } finally {
      setSaving((prev) => ({ ...prev, [ticketType]: false }));
    }
  }

  if (loading) return <LoadingSpinner />;

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Discount Configuration</h1>
      <p className="text-sm text-gray-600 mb-6">
        Set the discount fraction for each ticket type. A fraction of 0 means no discount; 1 means 100% off.
      </p>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border border-gray-200 rounded-lg overflow-hidden">
          <thead className="bg-gray-50 text-gray-700">
            <tr>
              <th className="px-4 py-3">Ticket Type</th>
              <th className="px-4 py-3">Current Fraction</th>
              <th className="px-4 py-3">New Value</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {discounts.map((d) => (
              <tr key={d.ticketType} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{d.ticketType}</td>
                <td className="px-4 py-3">{d.fraction.toFixed(2)}</td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={inputs[d.ticketType] ?? ''}
                    onChange={(e) => {
                      setInputs((prev) => ({ ...prev, [d.ticketType]: e.target.value }));
                      setErrors((prev) => ({ ...prev, [d.ticketType]: null }));
                    }}
                    className={`w-24 px-2 py-1 border rounded text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                      errors[d.ticketType] ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors[d.ticketType] && (
                    <p className="mt-1 text-xs text-red-600">{errors[d.ticketType]}</p>
                  )}
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => handleSave(d.ticketType)}
                    disabled={saving[d.ticketType]}
                    className="px-3 py-1 text-xs font-medium text-white bg-indigo-600 rounded hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {saving[d.ticketType] ? 'Saving...' : 'Save'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
