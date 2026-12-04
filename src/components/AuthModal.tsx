import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  X,
  User,
  ArrowRight,
  Lock,
  KeyRound,
  AlertCircle,
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'login' | 'register';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  defaultTab = 'login',
}) => {
  const { switchUserRole, setCurrentView, showToast } = useApp();
  const [activeTab, setActiveTab] = useState<'login' | 'register'>(defaultTab);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanId = identifier.trim();

    if (!cleanId) {
      setErrorMsg('Please enter your mobile number or user ID.');
      return;
    }

    // Unified admin login via normal login form (admin / admin)
    if (cleanId.toLowerCase() === 'admin') {
      if (password === 'admin') {
        switchUserRole('admin');
        setCurrentView('admin-dashboard');
        showToast('Welcome Admin! Logged in successfully.', 'success');
        setIdentifier('');
        setPassword('');
        onClose();
      } else {
        setErrorMsg('Invalid password. Please try again.');
      }
      return;
    }

    // Normal customer login
    switchUserRole('customer');
    setCurrentView('customer-dashboard');
    showToast(`Welcome ${cleanId}! Logged in successfully.`, 'success');
    setIdentifier('');
    setPassword('');
    onClose();
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    switchUserRole('customer');
    setCurrentView('customer-dashboard');
    showToast(`Welcome ${name || phone || 'Customer'}! Account created successfully.`, 'success');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-4">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />

      {/* Dialog */}
      <div className="relative bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden z-10 border border-slate-100 max-h-[92vh] flex flex-col my-auto animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-[#071B35] text-white flex items-center justify-between shrink-0 border-b border-[#102B4C]">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-1.5 rounded-lg bg-[#EBCB91]/20 text-[#EBCB91]">
                <Lock className="w-4 h-4" />
              </span>
              <h3 className="text-base sm:text-lg font-extrabold">Account Login</h3>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Sign in to manage your pickups, orders &amp; bills.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Close login modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clean 2-Tab Switcher: Login | Register */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-bold shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('login');
              setErrorMsg('');
            }}
            className={`flex-1 py-3 px-4 text-center transition-colors flex items-center justify-center space-x-1.5 ${
              activeTab === 'login'
                ? 'text-[#071B35] border-b-2 border-[#071B35] bg-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Login</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('register');
              setErrorMsg('');
            }}
            className={`flex-1 py-3 px-4 text-center transition-colors flex items-center justify-center space-x-1.5 ${
              activeTab === 'register'
                ? 'text-[#071B35] border-b-2 border-[#071B35] bg-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <span>Register</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* TAB 1: UNIFIED LOGIN */}
          {activeTab === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Mobile Number or User ID
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. 9329838804"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#071B35] focus:ring-2 focus:ring-[#EBCB91]/40 outline-none text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#071B35] focus:ring-2 focus:ring-[#EBCB91]/40 outline-none text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-[#071B35] hover:bg-[#102B4C] text-white font-bold rounded-xl shadow-md flex items-center justify-center space-x-2 transition-transform active:scale-[0.99] text-xs"
              >
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4 text-[#EBCB91]" />
              </button>
            </form>
          )}

          {/* TAB 2: REGISTER */}
          {activeTab === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Gupta"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#071B35] outline-none text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 93298 38804"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#071B35] outline-none text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-[#071B35] outline-none text-xs"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-[#071B35] hover:bg-[#102B4C] text-white font-bold rounded-xl shadow-md flex items-center justify-center space-x-2 transition-transform active:scale-[0.99] text-xs"
              >
                <span>Create Free Account</span>
                <ArrowRight className="w-4 h-4 text-[#EBCB91]" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
