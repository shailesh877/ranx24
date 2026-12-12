import React, { useState, useEffect, useMemo } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';

const TIME_SLOTS = [
  '08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
  '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM',
  '06:00 PM', '07:00 PM', '08:00 PM',
];

const getTodayInputValue = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const CreateBookingModal = ({ isOpen, onClose, onCreated }) => {
  const [loadingData, setLoadingData] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Reference datasets
  const [users, setUsers] = useState([]);
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cities, setCities] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [feeConfig, setFeeConfig] = useState({ platformFee: 0, percentageCharge: 0, isActive: true });

  // Customer selection
  const [customerMode, setCustomerMode] = useState('existing'); // 'existing' | 'new'
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [selectedAddressIdx, setSelectedAddressIdx] = useState('new');

  // Service & schedule
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [customServiceName, setCustomServiceName] = useState('');
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [bookingType, setBookingType] = useState('full-day');
  const [days, setDays] = useState(1);
  const [unitPrice, setUnitPrice] = useState('');
  const [bookingDate, setBookingDate] = useState(getTodayInputValue());
  const [bookingTime, setBookingTime] = useState('10:00 AM');
  const [customTime, setCustomTime] = useState('');
  const [description, setDescription] = useState('');

  // Address
  const [address, setAddress] = useState({
    name: '',
    mobileNumber: '',
    street: '',
    city: '',
    state: '',
    zipCode: '',
    landmark: '',
    alternateNumber: '',
  });

  // Pricing, Payment & Worker
  const [includeFees, setIncludeFees] = useState(true);
  const [includeGst, setIncludeGst] = useState(true);
  const [couponCode, setCouponCode] = useState('');
  const [manualDiscount, setManualDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentOption, setPaymentOption] = useState('pending');
  const [customAmountPaid, setCustomAmountPaid] = useState('');
  const [paymentId, setPaymentId] = useState('');
  const [workerId, setWorkerId] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    const loadModalData = async () => {
      setLoadingData(true);
      try {
        const [usersRes, servicesRes, catsRes, citiesRes, workersRes, feesRes] = await Promise.allSettled([
          api.get('/admin/users'),
          api.get('/services'),
          api.get('/categories'),
          api.get('/cities'),
          api.get('/workers?status=approved&limit=100'),
          api.get('/admin/fees'),
        ]);

        if (!active) return;

        if (usersRes.status === 'fulfilled') {
          setUsers(Array.isArray(usersRes.value.data) ? usersRes.value.data : []);
        }
        if (servicesRes.status === 'fulfilled') {
          setServices(Array.isArray(servicesRes.value.data) ? servicesRes.value.data : []);
        }
        if (catsRes.status === 'fulfilled') {
          setCategories(Array.isArray(catsRes.value.data) ? catsRes.value.data : []);
        }
        if (citiesRes.status === 'fulfilled') {
          setCities(Array.isArray(citiesRes.value.data) ? citiesRes.value.data : []);
        }
        if (workersRes.status === 'fulfilled') {
          const wData = workersRes.value.data;
          setWorkers(Array.isArray(wData) ? wData : wData?.data || []);
        }
        if (feesRes.status === 'fulfilled' && feesRes.value.data) {
          setFeeConfig(feesRes.value.data);
        }
      } catch (err) {
        console.error('Error loading booking form data:', err);
        toast.error('Failed to load reference data');
      } finally {
        if (active) setLoadingData(false);
      }
    };

    loadModalData();
    return () => { active = false; };
  }, [isOpen]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const selectedUserObj = useMemo(
    () => users.find((u) => u._id === selectedUserId) || null,
    [users, selectedUserId]
  );

  const categoryOptions = useMemo(() => {
    const names = new Set();
    categories.forEach((c) => c?.name && names.add(c.name));
    services.forEach((s) => s?.category?.name && names.add(s.category.name));
    return Array.from(names).sort();
  }, [categories, services]);

  const filteredServices = useMemo(() => {
    if (!selectedCategory) return services;
    return services.filter((s) => s?.category?.name === selectedCategory);
  }, [services, selectedCategory]);

  const selectedServiceObj = useMemo(
    () => services.find((s) => s._id === selectedServiceId) || null,
    [services, selectedServiceId]
  );

  const activeCategoryName =
    selectedServiceId === 'custom'
      ? customCategoryName.trim()
      : selectedServiceObj?.category?.name || selectedCategory;

  const activeServiceName =
    selectedServiceId === 'custom'
      ? customServiceName.trim()
      : selectedServiceObj?.name || '';

  const matchingWorkers = useMemo(() => {
    if (!activeCategoryName) return workers;
    const catLower = activeCategoryName.toLowerCase();
    return [...workers].sort((a, b) => {
      const aMatch = (a.categories || []).some((c) => String(c).toLowerCase() === catLower);
      const bMatch = (b.categories || []).some((c) => String(c).toLowerCase() === catLower);
      if (aMatch === bMatch) return 0;
      return aMatch ? -1 : 1;
    });
  }, [workers, activeCategoryName]);

  const handleSelectUser = (userId) => {
    setSelectedUserId(userId);
    const u = users.find((item) => item._id === userId);
    if (!u) return;

    const savedAddresses = u.addresses || [];
    if (savedAddresses.length > 0) {
      const defaultIdx = Math.max(0, savedAddresses.findIndex((a) => a.isDefault));
      const addr = savedAddresses[defaultIdx];
      setSelectedAddressIdx(String(defaultIdx));
      setAddress({
        name: addr.name || u.name || '',
        mobileNumber: addr.mobileNumber || u.phone || '',
        street: addr.street || '',
        city: addr.city || '',
        state: addr.state || '',
        zipCode: addr.zipCode || '',
        landmark: addr.landmark || '',
        alternateNumber: addr.alternateNumber || '',
      });
    } else {
      setSelectedAddressIdx('new');
      setAddress((prev) => ({
        ...prev,
        name: u.name || '',
        mobileNumber: u.phone || '',
      }));
    }
  };

  const handleSelectSavedAddress = (idxStr) => {
    setSelectedAddressIdx(idxStr);
    if (idxStr === 'new') {
      setAddress({
        name: selectedUserObj?.name || '',
        mobileNumber: selectedUserObj?.phone || '',
        street: '',
        city: '',
        state: '',
        zipCode: '',
        landmark: '',
        alternateNumber: '',
      });
      return;
    }
    const addr = selectedUserObj?.addresses?.[Number(idxStr)];
    if (addr) {
      setAddress({
        name: addr.name || selectedUserObj?.name || '',
        mobileNumber: addr.mobileNumber || selectedUserObj?.phone || '',
        street: addr.street || '',
        city: addr.city || '',
        state: addr.state || '',
        zipCode: addr.zipCode || '',
        landmark: addr.landmark || '',
        alternateNumber: addr.alternateNumber || '',
      });
    }
  };

  const handleServiceChange = (srvId) => {
    setSelectedServiceId(srvId);
    if (srvId === 'custom' || !srvId) return;
    const srv = services.find((s) => s._id === srvId);
    if (srv) {
      if (srv.category?.name) setSelectedCategory(srv.category.name);
      setUnitPrice(String(srv.basePrice ?? 0));
    }
  };

  const handleCityChange = (val) => {
    const matchedCity = cities.find((c) => c.name?.toLowerCase() === val.trim().toLowerCase());
    setAddress((prev) => ({
      ...prev,
      city: val,
      state: matchedCity?.state || prev.state,
    }));
  };

  // Price calculations preview
  const numericDays = Math.max(1, parseInt(days, 10) || 1);
  const baseServicePrice = Math.max(0, (Number(unitPrice) || 0) * numericDays);
  const platformFee = includeFees && feeConfig?.isActive ? Number(feeConfig.platformFee || 0) : 0;
  const percentageFee =
    includeFees && feeConfig?.isActive && feeConfig.percentageCharge > 0
      ? Math.round((baseServicePrice * feeConfig.percentageCharge) / 100)
      : 0;
  const discountVal = Math.max(0, Number(manualDiscount) || 0);
  const subtotalBeforeGst = Math.max(0, baseServicePrice + platformFee + percentageFee - discountVal);
  const gstAmount = includeGst ? Math.round(subtotalBeforeGst * 0.18) : 0;
  const estimatedTotal = Math.max(0, subtotalBeforeGst + gstAmount);
  const advanceAmountPreview = Math.ceil(estimatedTotal * 0.15);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (customerMode === 'existing' && !selectedUserId) {
      return toast.error('Please select a customer');
    }
    if (customerMode === 'new' && (!customerName.trim() || !customerPhone.trim())) {
      return toast.error('Customer name and mobile number are required');
    }
    if (!activeCategoryName || !activeServiceName) {
      return toast.error('Please select or enter a service and category');
    }
    if (unitPrice === '' || Number.isNaN(Number(unitPrice)) || Number(unitPrice) < 0) {
      return toast.error('Please enter a valid service price');
    }
    if (!bookingDate) {
      return toast.error('Please select a booking date');
    }
    const finalTime = bookingTime === 'custom' ? customTime.trim() : bookingTime;
    if (!finalTime) {
      return toast.error('Please select or enter a booking time');
    }
    if (!address.street.trim()) {
      return toast.error('Street address is required');
    }

    try {
      setSubmitting(true);
      const payload = {
        ...(customerMode === 'existing'
          ? { userId: selectedUserId }
          : {
              customerName: customerName.trim(),
              customerPhone: customerPhone.trim(),
              customerEmail: customerEmail.trim() || undefined,
            }),
        serviceId: selectedServiceId && selectedServiceId !== 'custom' ? selectedServiceId : undefined,
        category: activeCategoryName,
        service: activeServiceName,
        description: description.trim() || undefined,
        bookingDate,
        bookingTime: finalTime,
        bookingType,
        days: numericDays,
        address: {
          ...address,
          name: address.name.trim() || (customerMode === 'existing' ? selectedUserObj?.name : customerName.trim()),
          mobileNumber:
            address.mobileNumber.trim() ||
            (customerMode === 'existing' ? selectedUserObj?.phone : customerPhone.trim()),
        },
        price: baseServicePrice,
        includeFees,
        includeGst,
        couponCode: couponCode.trim() || undefined,
        manualDiscount: discountVal,
        paymentMethod,
        paymentOption,
        amountPaid: paymentOption === 'custom' ? Number(customAmountPaid) || 0 : undefined,
        paymentId: paymentId.trim() || undefined,
        workerId: workerId || undefined,
      };

      const { data } = await api.post('/bookings/admin/create', payload);
      toast.success(data.message || 'Booking created successfully!');
      onCreated?.(data.booking);
      onClose();
    } catch (error) {
      console.error('Admin create booking error:', error);
      toast.error(error.response?.data?.message || 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-[1px] flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-900 to-blue-700 text-white flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold flex items-center gap-2">
              <i className="fa-solid fa-calendar-plus"></i> Create Manual Booking
            </h3>
            <p className="text-xs text-blue-100 mt-0.5">
              Create a service booking on behalf of a customer
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/80 hover:text-white text-xl px-2 py-1 rounded-lg hover:bg-white/10 transition"
          >
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        {loadingData ? (
          <div className="p-12 text-center text-gray-500">Loading customers, services & workers...</div>
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-6">
            {/* 1. Customer Section */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h4 className="font-bold text-blue-900 text-sm uppercase tracking-wider">
                  1. Customer Details
                </h4>
                <div className="inline-flex rounded-lg bg-white border border-gray-200 p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setCustomerMode('existing')}
                    className={`px-3 py-1.5 rounded-md transition ${
                      customerMode === 'existing' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    Existing Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomerMode('new')}
                    className={`px-3 py-1.5 rounded-md transition ${
                      customerMode === 'new' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    + New Customer
                  </button>
                </div>
              </div>

              {customerMode === 'existing' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Search Customer
                    </label>
                    <input
                      type="text"
                      placeholder="Filter by name or phone..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-200 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Select Customer <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={selectedUserId}
                      onChange={(e) => handleSelectUser(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-blue-200 focus:outline-none"
                      required
                    >
                      <option value="">-- Select Customer ({filteredUsers.length}) --</option>
                      {filteredUsers.map((u) => (
                        <option key={u._id} value={u._id}>
                          {u.name} ({u.phone})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Customer Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        setAddress((prev) => ({ ...prev, name: e.target.value }));
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Mobile Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      placeholder="10-digit mobile"
                      value={customerPhone}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        setAddress((prev) => ({ ...prev, mobileNumber: e.target.value }));
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Email (Optional)
                    </label>
                    <input
                      type="email"
                      placeholder="customer@email.com"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 2. Service & Schedule Section */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <h4 className="font-bold text-blue-900 text-sm uppercase tracking-wider">
                2. Service & Schedule
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Category
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => {
                      setSelectedCategory(e.target.value);
                      if (selectedServiceId !== 'custom') setSelectedServiceId('');
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">All Categories</option>
                    {categoryOptions.map((catName) => (
                      <option key={catName} value={catName}>
                        {catName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Service <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedServiceId}
                    onChange={(e) => handleServiceChange(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                    required
                  >
                    <option value="">-- Select Service --</option>
                    {filteredServices.map((srv) => (
                      <option key={srv._id} value={srv._id}>
                        {srv.name} (₹{srv.basePrice})
                      </option>
                    ))}
                    <option value="custom">+ Custom / Other Service</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Unit Price (₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 299"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                    required
                  />
                </div>
              </div>

              {selectedServiceId === 'custom' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Custom Category Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Plumber"
                      value={customCategoryName}
                      onChange={(e) => setCustomCategoryName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Custom Service Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Pipe Leakage Repair"
                      value={customServiceName}
                      onChange={(e) => setCustomServiceName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                      required
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Booking Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Booking Time <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={bookingTime}
                    onChange={(e) => setBookingTime(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                    <option value="custom">Custom Time</option>
                  </select>
                  {bookingTime === 'custom' && (
                    <input
                      type="text"
                      placeholder="e.g. 05:30 PM"
                      value={customTime}
                      onChange={(e) => setCustomTime(e.target.value)}
                      className="mt-1.5 w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm bg-white"
                      required
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Booking Type
                  </label>
                  <select
                    value={bookingType}
                    onChange={(e) => setBookingType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                  >
                    <option value="full-day">Full Day</option>
                    <option value="half-day">Half Day</option>
                    <option value="hourly">Hourly</option>
                    <option value="multiple-days">Multiple Days</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Days / Qty
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={days}
                    onChange={(e) => setDays(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Job Notes / Description (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Any special customer instructions..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                />
              </div>
            </div>

            {/* 3. Address Section */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold text-blue-900 text-sm uppercase tracking-wider">
                  3. Service Address
                </h4>
                {customerMode === 'existing' && selectedUserObj?.addresses?.length > 0 && (
                  <select
                    value={selectedAddressIdx}
                    onChange={(e) => handleSelectSavedAddress(e.target.value)}
                    className="px-2.5 py-1 border border-gray-300 rounded-lg text-xs bg-white"
                  >
                    {selectedUserObj.addresses.map((addr, idx) => (
                      <option key={idx} value={String(idx)}>
                        Saved: {addr.street}, {addr.city}
                      </option>
                    ))}
                    <option value="new">+ Enter New Address</option>
                  </select>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Contact Name
                  </label>
                  <input
                    type="text"
                    value={address.name}
                    onChange={(e) => setAddress({ ...address, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Contact Mobile
                  </label>
                  <input
                    type="tel"
                    value={address.mobileNumber}
                    onChange={(e) => setAddress({ ...address, mobileNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Alternate Mobile
                  </label>
                  <input
                    type="tel"
                    value={address.alternateNumber}
                    onChange={(e) => setAddress({ ...address, alternateNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Street / House No / Area <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="House no, colony, street..."
                    value={address.street}
                    onChange={(e) => setAddress({ ...address, street: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Landmark
                  </label>
                  <input
                    type="text"
                    placeholder="Near school, temple, etc."
                    value={address.landmark}
                    onChange={(e) => setAddress({ ...address, landmark: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    list="admin-booking-cities"
                    placeholder="e.g. Muzaffarpur"
                    value={address.city}
                    onChange={(e) => handleCityChange(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                  />
                  <datalist id="admin-booking-cities">
                    {cities.map((c) => (
                      <option key={c._id} value={c.name} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Bihar"
                    value={address.state}
                    onChange={(e) => setAddress({ ...address, state: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Pincode / Zip Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 842001"
                    value={address.zipCode}
                    onChange={(e) => setAddress({ ...address, zipCode: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                  />
                </div>
              </div>
            </div>

            {/* 4. Payment, Discounts & Optional Worker Assignment */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <h4 className="font-bold text-blue-900 text-sm uppercase tracking-wider">
                  4. Payment & Worker
                </h4>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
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

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Payment Collection
                    </label>
                    <select
                      value={paymentOption}
                      onChange={(e) => setPaymentOption(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                    >
                      <option value="pending">Pending (Pay Later)</option>
                      <option value="advance">15% Advance Paid (₹{advanceAmountPreview})</option>
                      <option value="full">Full Paid (₹{estimatedTotal})</option>
                      <option value="custom">Custom Amount Paid</option>
                    </select>
                  </div>
                </div>

                {paymentOption === 'custom' && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Amount Paid (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={estimatedTotal}
                      value={customAmountPaid}
                      onChange={(e) => setCustomAmountPaid(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                    />
                  </div>
                )}

                {paymentOption !== 'pending' && paymentMethod !== 'cash' && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Payment / Transaction Ref ID (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="UPI / Razorpay Ref"
                      value={paymentId}
                      onChange={(e) => setPaymentId(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Coupon Code (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. SAVE10"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                      Manual Discount (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={manualDiscount}
                      onChange={(e) => setManualDiscount(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Assign Worker Immediately (Optional)
                  </label>
                  <select
                    value={workerId}
                    onChange={(e) => setWorkerId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">-- Leave Pending (Assign Later) --</option>
                    {matchingWorkers.map((w) => {
                      const matchesCat =
                        activeCategoryName &&
                        (w.categories || []).some(
                          (c) => String(c).toLowerCase() === activeCategoryName.toLowerCase()
                        );
                      return (
                        <option key={w._id} value={w._id}>
                          {w.firstName} {w.lastName} ({w.mobileNumber})
                          {matchesCat ? ' ★' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {/* Price Summary Card */}
              <div className="bg-blue-50/70 p-4 rounded-xl border border-blue-200 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <h4 className="font-bold text-blue-900 text-sm uppercase tracking-wider">
                    Bill Summary
                  </h4>

                  <div className="flex items-center justify-between text-sm text-gray-700">
                    <span>Service Base ({numericDays} × ₹{Number(unitPrice) || 0})</span>
                    <span className="font-semibold">₹{baseServicePrice.toLocaleString('en-IN')}</span>
                  </div>

                  <label className="flex items-center justify-between text-sm text-gray-700 cursor-pointer">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={includeFees}
                        onChange={(e) => setIncludeFees(e.target.checked)}
                        className="rounded text-blue-600"
                      />
                      Platform & Convenience Fees
                    </span>
                    <span className="font-semibold">
                      ₹{(platformFee + percentageFee).toLocaleString('en-IN')}
                    </span>
                  </label>

                  {discountVal > 0 && (
                    <div className="flex items-center justify-between text-sm text-green-700">
                      <span>Manual Discount</span>
                      <span>-₹{discountVal.toLocaleString('en-IN')}</span>
                    </div>
                  )}

                  {couponCode.trim() && (
                    <div className="text-xs text-blue-700 bg-blue-100 px-2.5 py-1 rounded">
                      Coupon <strong>{couponCode.trim()}</strong> will be validated & applied on submit.
                    </div>
                  )}

                  <label className="flex items-center justify-between text-sm text-gray-700 cursor-pointer">
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={includeGst}
                        onChange={(e) => setIncludeGst(e.target.checked)}
                        className="rounded text-blue-600"
                      />
                      GST (18%)
                    </span>
                    <span className="font-semibold">₹{gstAmount.toLocaleString('en-IN')}</span>
                  </label>
                </div>

                <div className="border-t border-blue-200 pt-3 mt-4 flex items-center justify-between">
                  <span className="text-base font-bold text-blue-950">Estimated Total</span>
                  <span className="text-2xl font-black text-blue-900">
                    ₹{estimatedTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex justify-end gap-3 pt-2 border-t border-gray-200">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-semibold hover:bg-gray-100 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 shadow-md disabled:opacity-50 transition flex items-center gap-2"
              >
                {submitting ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin"></i> Creating...
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-check"></i> Create Booking
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default CreateBookingModal;
