import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import {
  Phone,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  CalendarCheck,
  Users,
  TrendingUp,
  Loader2,
  ArrowLeft,
} from 'lucide-react';
import logo from '../assets/images/logo.png';

const AdminLoginPage = () => {
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const navigate = useNavigate();
  const { login } = useAuth();

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanMobile = mobileNumber.trim();
    if (!cleanMobile || !password) {
      setErrorMsg('Please enter both mobile number and password.');
      return;
    }

    try {
      setLoading(true);
      const { data } = await api.post('/admin/login', {
        mobileNumber: cleanMobile,
        password,
      });

      if (data) {
        login(data.user, data.token);
        toast.success(data.message || 'Welcome back to RanX24 Admin!');
        navigate('/admin-dashboard');
      }
    } catch (error) {
      console.error('Error during admin login:', error);
      const msg = error.response?.data?.message || 'Invalid credentials or server error';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:grid lg:grid-cols-12">
      {/* Left Brand Showcase Panel */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative overflow-hidden bg-slate-950 text-white p-12 flex-col justify-between">
        {/* Subtle decorative gradient glows */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-blue-600/25 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-24 w-[28rem] h-[28rem] bg-indigo-600/25 rounded-full blur-3xl pointer-events-none" />
        <div
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.6) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <img src={logo} alt="RanX24" className="h-7 w-7 object-contain brightness-0 invert" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight leading-none">RanX24</h1>
            <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest mt-1">
              Control Center
            </p>
          </div>
        </div>

        {/* Main Hero Content */}
        <div className="relative z-10 max-w-xl space-y-6 my-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/10 text-xs font-semibold text-blue-200 backdrop-blur-sm">
            <ShieldCheck size={14} className="text-blue-400" />
            Authorized Admin &amp; Operations Portal
          </div>

          <h2 className="text-4xl xl:text-5xl font-black tracking-tight leading-[1.12]">
            Manage bookings, partners &amp; growth in one place.
          </h2>
          <p className="text-slate-300 text-base leading-relaxed">
            Create manual customer bookings, assign verified professionals in real time, track
            payouts, and oversee every service city from a unified dashboard.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-sm">
              <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center mb-3">
                <CalendarCheck size={18} />
              </div>
              <div className="font-bold text-sm text-white">Live Bookings</div>
              <div className="text-xs text-slate-400 mt-1">
                Create, track &amp; dispatch orders instantly
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-sm">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mb-3">
                <Users size={18} />
              </div>
              <div className="font-bold text-sm text-white">Partner Network</div>
              <div className="text-xs text-slate-400 mt-1">
                Verify &amp; assign skilled service pros
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 backdrop-blur-sm">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-3">
                <TrendingUp size={18} />
              </div>
              <div className="font-bold text-sm text-white">Smart Billing</div>
              <div className="text-xs text-slate-400 mt-1">
                Advance, balance &amp; payout tracking
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-white/10 pt-6">
          <span>© {new Date().getFullYear()} RanX24 Home Services</span>
          <span className="flex items-center gap-1.5 text-slate-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Protected Admin Session
          </span>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex-1 lg:col-span-6 xl:col-span-5 flex flex-col justify-center items-center px-5 py-10 sm:px-10 bg-gradient-to-br from-slate-50 via-white to-blue-50/60">
        <div className="w-full max-w-md">
          {/* Mobile Header Logo */}
          <div className="flex lg:hidden items-center justify-center gap-3 mb-8">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/25">
              <img src={logo} alt="RanX24" className="h-6 w-6 object-contain brightness-0 invert" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 leading-none">RanX24</h1>
              <p className="text-[11px] font-semibold text-blue-600 uppercase tracking-widest mt-0.5">
                Admin Panel
              </p>
            </div>
          </div>

          <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-100 p-7 sm:p-9">
            <div className="mb-7">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold mb-3">
                <ShieldCheck size={14} /> Administrator Access
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Welcome back
              </h2>
              <p className="text-sm text-slate-500 mt-1.5">
                Sign in with your admin mobile number and password.
              </p>
            </div>

            {errorMsg && (
              <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Mobile Number
                </label>
                <div className="relative">
                  <Phone
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="tel"
                    inputMode="numeric"
                    autoComplete="username"
                    placeholder="Enter registered mobile number"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-sm font-medium focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/15 focus:border-blue-600 transition"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Password
                </label>
                <div className="relative">
                  <Lock
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-11 pr-11 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 text-sm font-medium focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/15 focus:border-blue-600 transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm shadow-lg shadow-blue-600/25 hover:shadow-blue-600/35 focus:outline-none focus:ring-4 focus:ring-blue-500/30 disabled:opacity-60 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In to Dashboard
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-blue-600 transition"
              >
                <ArrowLeft size={14} />
                Back to Website
              </Link>
              <span>Superadmin &amp; Staff Login</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
