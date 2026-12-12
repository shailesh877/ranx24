import React from 'react';
import toast from 'react-hot-toast';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'https://backend.ranx24.com';

const formatCurrency = (val) => `₹${(Number(val) || 0).toLocaleString('en-IN')}`;

const formatDate = (dateVal) => {
  if (!dateVal) return 'N/A';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatDateTime = (dateVal) => {
  if (!dateVal) return 'N/A';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return 'N/A';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${SERVER_URL}/${path.replace(/\\/g, '/')}`;
};

const getStatusBadgeClass = (status) => {
  switch (status) {
    case 'completed':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'in-progress':
    case 'accepted':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    case 'assigned':
    case 'scheduled':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'pending':
    case 'confirmed':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'cancelled':
    case 'rejected':
      return 'bg-red-100 text-red-800 border-red-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

const getPaymentBadgeClass = (paymentStatus) => {
  switch (paymentStatus) {
    case 'paid':
      return 'bg-emerald-100 text-emerald-800';
    case 'partial':
      return 'bg-amber-100 text-amber-800';
    case 'refunded':
      return 'bg-purple-100 text-purple-800';
    case 'failed':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-slate-100 text-slate-700';
  }
};

const BookingDetailsModal = ({ booking, userRole, onClose, onAssignWorker, onCollectPayment }) => {
  if (!booking) return null;

  const canAssign = ['pending', 'confirmed', 'assigned', 'rejected'].includes(booking.status);
  const customerName =
    booking.user?.name ||
    (booking.user?.firstName ? `${booking.user.firstName} ${booking.user.lastName || ''}`.trim() : null) ||
    booking.address?.name ||
    'Unknown';
  const customerPhone =
    booking.user?.phone || booking.user?.mobileNumber || booking.address?.mobileNumber || 'N/A';

  const finalPrice = Number(booking.finalPrice ?? booking.totalPrice ?? 0);
  const amountPaid = Number(booking.amountPaid || 0);
  const balanceDue = Math.max(0, finalPrice - amountPaid);
  const canCollectPayment =
    userRole !== 'employee' &&
    booking.status !== 'cancelled' &&
    booking.paymentStatus !== 'paid' &&
    balanceDue > 0;

  const addr = typeof booking.address === 'object' && booking.address !== null ? booking.address : null;

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(booking._id);
      toast.success('Booking ID copied!');
    } catch {
      toast.error('Could not copy ID');
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-900 to-blue-700 text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xl font-bold tracking-tight">
                Booking #{booking._id?.slice(-6)}
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase border ${getStatusBadgeClass(
                  booking.status
                )}`}
              >
                {booking.status}
              </span>
              {booking.bookingSource === 'admin' && (
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">
                  Created by Admin
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-blue-100 mt-1">
              <button
                type="button"
                onClick={handleCopyId}
                className="font-mono hover:text-white flex items-center gap-1 cursor-pointer"
                title="Copy full Booking ID"
              >
                <span>ID: {booking._id}</span>
                <i className="fa-regular fa-copy"></i>
              </button>
              <span>•</span>
              <span>Created: {formatDateTime(booking.createdAt)}</span>
              {booking.createdBy?.name && (
                <>
                  <span>•</span>
                  <span>Staff: {booking.createdBy.name}</span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-white/80 hover:text-white text-xl px-2 py-1 rounded-lg hover:bg-white/10 transition cursor-pointer"
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 space-y-5 bg-slate-50/60">
          {/* Top Grid: Service & Schedule + Customer & Address */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Service & Schedule */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
              <h4 className="font-bold text-blue-900 text-sm uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
                <i className="fa-solid fa-screwdriver-wrench text-teal-600"></i> Service & Schedule
              </h4>
              <div className="grid grid-cols-2 gap-y-2.5 gap-x-3 text-sm">
                <div>
                  <span className="block text-xs text-gray-500">Service</span>
                  <span className="font-semibold text-gray-900">{booking.service || 'N/A'}</span>
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Category</span>
                  <span className="font-semibold text-gray-800">{booking.category || 'N/A'}</span>
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Service Date</span>
                  <span className="font-medium text-gray-900">{formatDate(booking.bookingDate)}</span>
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Time Slot</span>
                  <span className="font-medium text-gray-900">{booking.bookingTime || 'N/A'}</span>
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Booking Type</span>
                  <span className="font-medium text-gray-800 capitalize">
                    {booking.bookingType || 'full-day'} ({booking.days || 1}{' '}
                    {(booking.days || 1) > 1 ? 'days' : 'day'})
                  </span>
                </div>
                {(booking.startDate || booking.endDate) && (
                  <div>
                    <span className="block text-xs text-gray-500">Duration Range</span>
                    <span className="font-medium text-gray-800 text-xs">
                      {formatDate(booking.startDate)}
                      {booking.endDate ? ` → ${formatDate(booking.endDate)}` : ''}
                    </span>
                  </div>
                )}
              </div>

              {booking.description && (
                <div className="pt-2 border-t border-slate-100">
                  <span className="block text-xs text-gray-500 mb-0.5">Description / Notes</span>
                  <p className="text-sm text-gray-700 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    {booking.description}
                  </p>
                </div>
              )}
            </div>

            {/* Customer & Service Address */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
              <h4 className="font-bold text-blue-900 text-sm uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
                <i className="fa-solid fa-user text-blue-600"></i> Customer & Address
              </h4>
              <div className="grid grid-cols-2 gap-y-2.5 gap-x-3 text-sm">
                <div>
                  <span className="block text-xs text-gray-500">Customer Name</span>
                  <span className="font-semibold text-gray-900">{customerName}</span>
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Phone</span>
                  <span className="font-medium text-gray-900">{customerPhone}</span>
                </div>
                {booking.user?.email && (
                  <div className="col-span-2">
                    <span className="block text-xs text-gray-500">Email</span>
                    <span className="font-medium text-gray-800">{booking.user.email}</span>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 text-sm">
                <span className="block text-xs text-gray-500 mb-1">Service Location</span>
                {addr ? (
                  <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 space-y-0.5 text-gray-700">
                    {(addr.name || addr.mobileNumber) && (
                      <div className="font-semibold text-gray-900">
                        {addr.name} {addr.mobileNumber ? `• ${addr.mobileNumber}` : ''}
                      </div>
                    )}
                    <div>{addr.street || addr.line1 || 'N/A'}</div>
                    {addr.landmark && (
                      <div className="text-xs text-gray-500">Landmark: {addr.landmark}</div>
                    )}
                    <div className="text-xs text-gray-600">
                      {[addr.city, addr.state, addr.zipCode || addr.pincode]
                        .filter(Boolean)
                        .join(', ')}
                    </div>
                    {addr.alternateNumber && (
                      <div className="text-xs text-gray-500">
                        Alternate Phone: {addr.alternateNumber}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-700">{booking.address || 'N/A'}</p>
                )}
              </div>
            </div>
          </div>

          {/* Second Grid: Assigned Worker + Financials */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Assigned Worker */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-3">
              <div>
                <h4 className="font-bold text-blue-900 text-sm uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2 mb-3">
                  <i className="fa-solid fa-helmet-safety text-orange-500"></i> Assigned Professional
                </h4>
                {booking.worker ? (
                  <div className="flex items-center gap-3">
                    {booking.worker.livePhoto ? (
                      <img
                        src={getAssetUrl(booking.worker.livePhoto)}
                        alt={booking.worker.firstName}
                        className="w-12 h-12 rounded-full object-cover border border-slate-200"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg">
                        {(booking.worker.firstName || 'W')[0]}
                      </div>
                    )}
                    <div>
                      <div className="font-bold text-gray-900">
                        {booking.worker.firstName} {booking.worker.lastName}
                      </div>
                      <div className="text-sm text-gray-600">{booking.worker.mobileNumber}</div>
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-gray-500 italic py-2">
                    No worker assigned to this booking yet.
                  </div>
                )}
              </div>

              {(booking.startJobOTP || booking.completeJobOTP || booking.cancellationReason) && (
                <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                  {booking.startJobOTP && (
                    <div className="flex justify-between text-gray-600">
                      <span>Start Job OTP:</span>
                      <span className="font-mono font-bold text-gray-900">{booking.startJobOTP}</span>
                    </div>
                  )}
                  {booking.completeJobOTP && (
                    <div className="flex justify-between text-gray-600">
                      <span>Completion OTP:</span>
                      <span className="font-mono font-bold text-gray-900">
                        {booking.completeJobOTP}
                      </span>
                    </div>
                  )}
                  {booking.cancellationReason && (
                    <div className="bg-red-50 text-red-700 p-2 rounded-lg border border-red-100">
                      <span className="font-semibold">Reason: </span>
                      {booking.cancellationReason}
                    </div>
                  )}
                </div>
              )}

              {canAssign && (
                <button
                  type="button"
                  onClick={() => onAssignWorker?.(booking)}
                  className={`w-full py-2 px-4 rounded-xl text-sm font-semibold text-white transition cursor-pointer ${
                    booking.worker
                      ? 'bg-orange-500 hover:bg-orange-600'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {booking.worker ? 'Re-assign Worker' : 'Assign Worker'}
                </button>
              )}
            </div>

            {/* Financials & Payment Breakdown (hidden for employee role matching table rules) */}
            {userRole !== 'employee' && (
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h4 className="font-bold text-blue-900 text-sm uppercase tracking-wider flex items-center gap-2">
                    <i className="fa-solid fa-indian-rupee-sign text-emerald-600"></i> Payment & Bill
                  </h4>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold uppercase ${getPaymentBadgeClass(
                      booking.paymentStatus
                    )}`}
                  >
                    {booking.paymentStatus || 'pending'}
                  </span>
                </div>

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Base Service Price</span>
                    <span className="font-medium text-gray-900">{formatCurrency(booking.price)}</span>
                  </div>
                  {booking.platformFee > 0 && (
                    <div className="flex justify-between text-gray-600">
                      <span>Platform Fee</span>
                      <span>{formatCurrency(booking.platformFee)}</span>
                    </div>
                  )}
                  {booking.percentageFee > 0 && (
                    <div className="flex justify-between text-gray-600">
                      <span>Convenience Fee</span>
                      <span>{formatCurrency(booking.percentageFee)}</span>
                    </div>
                  )}
                  {booking.travelCharge > 0 && (
                    <div className="flex justify-between text-gray-600">
                      <span>Travel Charge</span>
                      <span>{formatCurrency(booking.travelCharge)}</span>
                    </div>
                  )}
                  {booking.membershipDiscount > 0 && (
                    <div className="flex justify-between text-green-700">
                      <span>Membership Discount</span>
                      <span>-{formatCurrency(booking.membershipDiscount)}</span>
                    </div>
                  )}
                  {booking.couponDiscount > 0 && (
                    <div className="flex justify-between text-green-700">
                      <span>
                        Coupon / Discount {booking.couponCode ? `(${booking.couponCode})` : ''}
                      </span>
                      <span>-{formatCurrency(booking.couponDiscount)}</span>
                    </div>
                  )}
                  {booking.coinDiscount > 0 && (
                    <div className="flex justify-between text-green-700">
                      <span>Coins Discount ({booking.coinsUsed || 0} coins)</span>
                      <span>-{formatCurrency(booking.coinDiscount)}</span>
                    </div>
                  )}
                  {booking.gstAmount > 0 && (
                    <div className="flex justify-between text-gray-600">
                      <span>GST</span>
                      <span>{formatCurrency(booking.gstAmount)}</span>
                    </div>
                  )}

                  <div className="border-t border-slate-200 pt-2 mt-2 flex justify-between font-bold text-gray-900">
                    <span>Final Total</span>
                    <span>{formatCurrency(finalPrice)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>
                      Amount Paid{' '}
                      {booking.isAdvancePayment && (
                        <span className="text-[11px] font-bold uppercase">(Advance)</span>
                      )}
                    </span>
                    <span>{formatCurrency(amountPaid)}</span>
                  </div>
                  <div className="flex justify-between text-red-600 font-semibold">
                    <span>Balance Remaining</span>
                    <span>{formatCurrency(balanceDue)}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                  <span>
                    Method:{' '}
                    <strong className="text-gray-800 uppercase">
                      {booking.paymentMethod || 'N/A'}
                    </strong>
                  </span>
                  {booking.walletAmountUsed > 0 && (
                    <span>
                      Wallet Used:{' '}
                      <strong className="text-gray-800">
                        {formatCurrency(booking.walletAmountUsed)}
                      </strong>
                    </span>
                  )}
                  {booking.paymentId && (
                    <span>
                      Txn ID: <strong className="font-mono text-gray-800">{booking.paymentId}</strong>
                    </span>
                  )}
                </div>

                {canCollectPayment && (
                  <button
                    type="button"
                    onClick={() => onCollectPayment?.(booking)}
                    className="w-full mt-2 py-2 px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    <i className="fa-solid fa-indian-rupee-sign"></i>
                    Pay Remaining ({formatCurrency(balanceDue)})
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Extra Inspection Details */}
          {booking.inspectionDetails?.length > 0 && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-blue-900 text-sm uppercase tracking-wider">
                  Extra Inspection / Add-on Work
                </h4>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase">
                  {booking.inspectionPaymentStatus || 'pending'}
                </span>
              </div>
              <div className="divide-y divide-slate-100 text-sm">
                {booking.inspectionDetails.map((item, idx) => (
                  <div key={idx} className="py-1.5 flex justify-between">
                    <span className="text-gray-700">{item.description}</span>
                    <span className="font-semibold text-gray-900">
                      {formatCurrency(item.price)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-bold text-gray-900">
                <span>Inspection Total</span>
                <span>{formatCurrency(booking.inspectionTotal)}</span>
              </div>
            </div>
          )}

          {/* Reschedule Request */}
          {booking.rescheduleRequest?.status && (
            <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 text-sm space-y-1">
              <div className="font-bold text-amber-900">
                Reschedule Request ({booking.rescheduleRequest.status})
              </div>
              <div className="text-amber-800">
                Requested: {formatDate(booking.rescheduleRequest.requestedDate)} at{' '}
                {booking.rescheduleRequest.requestedTime}
              </div>
              {booking.rescheduleRequest.reason && (
                <div className="text-amber-700 text-xs">
                  Reason: {booking.rescheduleRequest.reason}
                </div>
              )}
            </div>
          )}

          {/* Work Proof Photos */}
          {booking.workProofPhotos?.length > 0 && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2">
              <h4 className="font-bold text-blue-900 text-sm uppercase tracking-wider">
                Work Proof Photos
              </h4>
              <div className="flex flex-wrap gap-3">
                {booking.workProofPhotos.map((photo, idx) => {
                  const url = getAssetUrl(photo);
                  return (
                    <a
                      key={idx}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="block w-24 h-24 rounded-lg overflow-hidden border border-slate-200 hover:opacity-90 transition"
                    >
                      <img src={url} alt={`Work proof ${idx + 1}`} className="w-full h-full object-cover" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex flex-wrap justify-end gap-3">
          {canCollectPayment && (
            <button
              type="button"
              onClick={() => onCollectPayment?.(booking)}
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition cursor-pointer"
            >
              Pay Remaining ({formatCurrency(balanceDue)})
            </button>
          )}
          {canAssign && (
            <button
              type="button"
              onClick={() => onAssignWorker?.(booking)}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition cursor-pointer"
            >
              {booking.worker ? 'Re-assign Worker' : 'Assign Worker'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-100 transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default BookingDetailsModal;
