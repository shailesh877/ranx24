import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const CollectPaymentModal = ({ booking, onClose, onSuccess }) => {
  const finalPrice = Number(booking?.finalPrice ?? booking?.totalPrice ?? 0);
  const alreadyPaid = Number(booking?.amountPaid || 0);
  const remaining = Math.max(0, finalPrice - alreadyPaid);

  const [amount, setAmount] = useState(String(remaining));
  const [paymentMethod, setPaymentMethod] = useState(booking?.paymentMethod || 'cash');
  const [paymentId, setPaymentId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!booking) return;
    const total = Number(booking.finalPrice ?? booking.totalPrice ?? 0);
    const paid = Number(booking.amountPaid || 0);
    const rem = Math.max(0, total - paid);
    setAmount(String(rem));
    setPaymentMethod(booking.paymentMethod || 'cash');
    setPaymentId('');
  }, [booking]);

  if (!booking) return null;

  const customerName =
    booking.user?.name ||
    booking.address?.name ||
    'Customer';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numericAmount = Number(amount);

    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      return toast.error('Please enter an amount greater than 0');
    }
    if (numericAmount > remaining) {
      return toast.error(`Amount cannot exceed remaining balance (₹${remaining})`);
    }

    try {
      setSubmitting(true);
      const { data } = await api.put(`/bookings/${booking._id}/admin-collect-payment`, {
        amount: numericAmount,
        paymentMethod,
        paymentId: paymentId.trim() || undefined,
      });
      toast.success(data.message || 'Payment recorded successfully!');
      onSuccess?.(data.booking);
      onClose();
    } catch (error) {
      console.error('Error collecting remaining payment:', error);
      toast.error(error.response?.data?.message || 'Failed to record payment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/55 backdrop-blur-[1px] flex items-center justify-center z-[60] p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-gradient-to-r from-emerald-700 to-teal-600 text-white flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <i className="fa-solid fa-indian-rupee-sign"></i> Pay Remaining Amount
            </h3>
            <p className="text-xs text-emerald-100 mt-0.5">
              Booking #{booking._id?.slice(-6)} • {customerName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/80 hover:text-white text-lg px-2 py-1 rounded-lg hover:bg-white/10 transition cursor-pointer"
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Service</span>
              <span className="font-semibold text-gray-900">{booking.service}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Total Bill</span>
              <span className="font-semibold text-gray-900">₹{finalPrice.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>Already Paid</span>
              <span className="font-semibold">₹{alreadyPaid.toLocaleString('en-IN')}</span>
            </div>
            <div className="border-t border-slate-200 pt-1.5 flex justify-between text-red-600 font-bold">
              <span>Remaining Balance</span>
              <span>₹{remaining.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-gray-700">
                Amount to Collect (₹) <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setAmount(String(remaining))}
                className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                Full Balance (₹{remaining.toLocaleString('en-IN')})
              </button>
            </div>
            <input
              type="number"
              min="1"
              max={remaining}
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-semibold focus:ring-2 focus:ring-emerald-200 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
            >
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="netbanking">Net Banking</option>
              <option value="wallet">Wallet</option>
            </select>
          </div>

          {paymentMethod !== 'cash' && (
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Transaction / Reference ID (Optional)
              </label>
              <input
                type="text"
                placeholder="UPI / Card / Bank Ref ID"
                value={paymentId}
                onChange={(e) => setPaymentId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-100 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 shadow-sm disabled:opacity-50 transition cursor-pointer flex items-center gap-2"
            >
              {submitting ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin"></i> Saving...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-check"></i> Confirm Pay ₹{(Number(amount) || 0).toLocaleString('en-IN')}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CollectPaymentModal;
