import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getReservationDetails, cancelReservation } from '../api/booking.api';
import { createPayment, getPaymentStatus, cancelPayment } from '../api/payment.api';
import { extractErrorMessage } from '../api/client';
import type { ReservationDetails as ReservationDetailsType } from '../types/booking.types';
import type { PaymentStatus } from '../types/payment.types';
import ReservationTimer from '../components/booking/ReservationTimer';
import ReservationDetails from '../components/booking/ReservationDetails';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import LoadingSkeleton from '../components/shared/LoadingSkeleton';

export default function ReservationConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [reservation, setReservation] = useState<ReservationDetailsType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [, setCancelling] = useState(false);

  // Payment state
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | null>(null);
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [cancellingPayment, setCancellingPayment] = useState(false);

  useEffect(() => {
    if (!id) return;
    const fetchReservation = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getReservationDetails(id);
        setReservation(data);
        if (data.status === 'EXPIRED') setExpired(true);
      } catch (err) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetchReservation();
  }, [id]);

  const handleExpired = () => {
    setExpired(true);
  };

  const handleCancel = async () => {
    if (!id) return;
    setCancelling(true);
    try {
      await cancelReservation(id);
      toast.success('Reservation cancelled.');
      navigate('/schedule');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setCancelling(false);
      setShowCancelDialog(false);
    }
  };

  // ─── Payment Flow ──────────────────────────────────────────────────
  const handlePayNow = async () => {
    if (!reservation) return;
    setPaying(true);
    setPaymentError(null);
    try {
      // Create payment on the backend (triggers mock gateway callback)
      const response = await createPayment({
        reservationId: reservation.reservationId,
        amount: reservation.totalPrice,
      });
      setPaymentId(response.paymentId);
      setPaymentStatus('PENDING');

      // Poll for status change — the mock gateway will accept in ~3 seconds
      // Use a simple loop with timeout for reliability
      const maxAttempts = 15; // 15 * 2s = 30s max wait
      for (let i = 0; i < maxAttempts; i++) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        try {
          const statusResponse = await getPaymentStatus(response.paymentId);
          console.log('[PaymentPoll] attempt', i + 1, 'status:', statusResponse.status);
          if (statusResponse.status === 'ACCEPTED') {
            setPaymentStatus('ACCEPTED');
            toast.success('Payment accepted! Your tickets are ready.');
            navigate('/tickets');
            return;
          } else if (statusResponse.status === 'REJECTED' || statusResponse.status === 'CANCELLED') {
            setPaymentStatus(statusResponse.status);
            setPaymentError('Payment was ' + statusResponse.status.toLowerCase() + '. Please try again.');
            return;
          }
        } catch (pollErr) {
          console.error('[PaymentPoll] poll error:', pollErr);
        }
      }
      // If we've exhausted retries, stop spinning and show error
      setPaymentError('Payment is taking longer than expected. Please check My Tickets or try again.');
      setPaymentStatus(null);
    } catch (err) {
      setPaymentError(extractErrorMessage(err));
    } finally {
      setPaying(false);
    }
  };

  const handleCancelPayment = async () => {
    if (!paymentId) return;
    setCancellingPayment(true);
    try {
      await cancelPayment(paymentId);
      toast.success('Payment cancelled.');
      setPaymentId(null);
      setPaymentStatus(null);
      setPaymentError(null);
    } catch (err) {
      setPaymentError(extractErrorMessage(err));
    } finally {
      setCancellingPayment(false);
    }
  };

  const handleRetryPayment = () => {
    setPaymentId(null);
    setPaymentStatus(null);
    setPaymentError(null);
  };

  // ─── Render ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <LoadingSkeleton />
        <LoadingSkeleton />
      </div>
    );
  }

  if (error && !reservation) {
    return (
      <div className="max-w-2xl mx-auto p-4">
        <p className="text-red-600 text-center py-8">{error}</p>
      </div>
    );
  }

  if (!reservation) return null;

  const isPending = reservation.status === 'PENDING' && !expired;
  const isPolling = paymentStatus === 'PENDING' && !!paymentId;

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Reservation</h1>
          {isPending && (
            <ReservationTimer expiresAt={reservation.expiresAt} onExpired={handleExpired} />
          )}
        </div>

        {expired && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
            This reservation has expired. You can no longer pay for it.
          </div>
        )}

        <ReservationDetails reservation={reservation} />

        {error && (
          <p className="text-red-600 text-sm mt-3">{error}</p>
        )}

        {/* Payment section */}
        {isPolling && (
          <div className="mt-6 p-4 bg-indigo-50 rounded-lg">
            <div className="flex items-center gap-2">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-400 border-t-indigo-700" />
              <span className="text-sm text-indigo-700">Processing payment...</span>
            </div>
            <button
              type="button"
              onClick={handleCancelPayment}
              disabled={cancellingPayment}
              className="mt-3 px-4 py-2 text-sm text-red-600 border border-red-300 rounded hover:bg-red-50 disabled:opacity-50"
            >
              {cancellingPayment ? 'Cancelling...' : 'Cancel Payment'}
            </button>
          </div>
        )}

        {paymentError && !isPolling && (
          <div className="mt-4 p-3 bg-red-50 rounded-lg">
            <p className="text-sm text-red-700">{paymentError}</p>
            {paymentStatus === 'REJECTED' && (
              <button
                type="button"
                onClick={handleRetryPayment}
                className="mt-2 px-4 py-2 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700"
              >
                Try Again
              </button>
            )}
          </div>
        )}

        {/* Action Buttons */}
        {isPending && !isPolling && (
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handlePayNow}
              disabled={paying || expired}
              className="flex-1 px-4 py-3 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            >
              {paying ? 'Processing...' : 'Pay Now'}
            </button>
            <button
              type="button"
              onClick={() => setShowCancelDialog(true)}
              className="flex-1 px-4 py-3 border border-red-300 text-red-600 font-medium rounded-lg hover:bg-red-50 transition-colors"
            >
              Cancel Reservation
            </button>
          </div>
        )}
      </div>

      {showCancelDialog && (
        <ConfirmDialog
          title="Cancel Reservation"
          message="Are you sure you want to cancel this reservation? The seats will be released."
          onConfirm={handleCancel}
          onCancel={() => setShowCancelDialog(false)}
        />
      )}
    </div>
  );
}
