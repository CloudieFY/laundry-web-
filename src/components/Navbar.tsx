import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { recordEvent } from '../analytics/analyticsStore';
import {
  ShoppingBag,
  User,
  Shield,
  Phone,
  Menu,
  X,
  MapPin,
  Calendar,
  ChevronDown,
  Search,
  MessageCircle,
} from 'lucide-react';

interface NavbarProps {
  onOpenCart: () => void;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenCart, onOpenAuth }) => {
  const {
    currentView,
    setCurrentView,
    currentUser,
    getCartCount,
    getCartSubtotal,
    trackOrderById,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickTrackInput, setQuickTrackInput] = useState('');
  const [showTrackSearch, setShowTrackSearch] = useState(false);
  const [servicesDropdownOpen, setServicesDropdownOpen] = useState(false);

  const cartCount = getCartCount();
  const cartSubtotal = getCartSubtotal();

  const scrollToSection = (sectionId: string) => {
    if (currentView !== 'home') {
      setCurrentView('home');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }, 80);
    } else {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
    setMobileMenuOpen(false);
    setServicesDropdownOpen(false);
  };

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickTrackInput.trim()) {
      trackOrderById(quickTrackInput.trim());
      setQuickTrackInput('');
      setShowTrackSearch(false);
      setMobileMenuOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E7E1D8] shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18">
          {/* Left: The Laundry Lounge Logo */}
          <div
            onClick={() => {
              setCurrentView('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="cursor-pointer group py-1 shrink-0"
          >
            <BrandLogo size="md" stacked={true} />
          </div>

          {/* Center Navigation Links (Matching Master Reference) */}
          <nav className="hidden lg:flex items-center space-x-1.5 xl:space-x-2 text-xs font-semibold text-[#101B2E]">
            {/* Active Pill for Home */}
            <button
              onClick={() => {
                setCurrentView('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`px-3.5 py-1.5 rounded-full transition-all ${
                currentView === 'home'
                  ? 'bg-[#071B35] text-white shadow-2xs'
                  : 'text-slate-700 hover:text-[#071B35] hover:bg-slate-100'
              }`}
            >
              Home
            </button>

            {/* Services Dropdown */}
            <div className="relative">
              <button
                onClick={() => setServicesDropdownOpen(!servicesDropdownOpen)}
                className="px-3 py-1.5 rounded-full text-slate-700 hover:text-[#071B35] hover:bg-slate-100 flex items-center space-x-1 transition-all"
              >
                <span>Services</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {servicesDropdownOpen && (
                <div className="absolute top-full left-0 mt-1.5 w-52 bg-white rounded-2xl shadow-xl border border-[#E7E1D8] p-2 z-50 animate-in fade-in zoom-in-95">
                  <button
                    onClick={() => scrollToSection('service-cards')}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-[#FAF8F4] hover:text-[#071B35]"
                  >
                    All 4 Core Services
                  </button>
                  <button
                    onClick={() => {
                      setCurrentView('services');
                      setServicesDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-[#FAF8F4] hover:text-[#071B35]"
                  >
                    Dry Cleaning &amp; Laundry
                  </button>
                  <button
                    onClick={() => {
                      setCurrentView('services');
                      setServicesDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-[#FAF8F4] hover:text-[#071B35]"
                  >
                    Steam Press &amp; Roll Polishing
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={() => scrollToSection('estimator-section')}
              className="px-3 py-1.5 rounded-full text-slate-700 hover:text-[#071B35] hover:bg-slate-100 transition-all"
            >
              Pricing
            </button>

            <button
              onClick={() => scrollToSection('how-it-works')}
              className="px-3 py-1.5 rounded-full text-slate-700 hover:text-[#071B35] hover:bg-slate-100 transition-all"
            >
              How It Works
            </button>

            <button
              onClick={() => scrollToSection('facility')}
              className="px-3 py-1.5 rounded-full text-slate-700 hover:text-[#071B35] hover:bg-slate-100 transition-all"
            >
              About Us
            </button>

            <button
              onClick={() => scrollToSection('contact')}
              className="px-3 py-1.5 rounded-full text-slate-700 hover:text-[#071B35] hover:bg-slate-100 transition-all"
            >
              Contact
            </button>
          </nav>

          {/* Right Action Icons & Buttons */}
          <div className="flex items-center space-x-1.5 sm:space-x-3 shrink-0">
            {/* Mobile Quick Call Icon (44px touch target) */}
            <a
              href="tel:9893733683"
              onClick={() => recordEvent('phone_clicked', { eventProperties: { source: 'mobile_header' } })}
              className="sm:hidden w-11 h-11 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[#071B35] flex items-center justify-center transition-colors shadow-2xs"
              aria-label="Call Rewa Store"
              title="Call Rewa Store"
            >
              <Phone className="w-4 h-4" />
            </a>

            {/* Mobile Quick WhatsApp Icon (44px touch target) */}
            <a
              href="https://wa.me/919329838804"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => recordEvent('whatsapp_clicked', { eventProperties: { source: 'mobile_header' } })}
              className="sm:hidden w-11 h-11 rounded-full border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 flex items-center justify-center transition-colors shadow-2xs"
              aria-label="Chat on WhatsApp"
              title="Chat on WhatsApp"
            >
              <MessageCircle className="w-4 h-4" />
            </a>

            {/* Desktop Phone Number Button */}
            <a
              href="tel:9893733683"
              onClick={() => recordEvent('phone_clicked', { eventProperties: { source: 'desktop_header' } })}
              className="hidden sm:inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#101B2E] transition-colors shadow-2xs"
              title="Call Rewa Store"
            >
              <Phone className="w-3.5 h-3.5 text-slate-700" />
              <span>98937 33683</span>
            </a>

            {/* Desktop Book Pickup Button */}
            <button
              onClick={() => setCurrentView('booking')}
              className="hidden sm:flex items-center space-x-2 px-5 py-2 rounded-full bg-[#071B35] hover:bg-[#102B4C] text-white text-xs sm:text-sm font-semibold transition-all shadow-xs"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Book Pickup</span>
            </button>

            {/* Shopping Cart Drawer Trigger */}
            <button
              onClick={onOpenCart}
              className="relative w-11 h-11 sm:w-auto sm:h-auto sm:px-3 sm:py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 transition-colors shadow-2xs flex items-center justify-center"
              aria-label="View Cart"
              title="View Cart"
            >
              <div className="relative flex items-center space-x-1.5">
                <ShoppingBag className="w-4 h-4 text-[#071B35]" />
                {cartCount > 0 && (
                  <span className="absolute -top-2.5 -right-2.5 bg-rose-500 text-white text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center ring-2 ring-white animate-bounce">
                    {cartCount}
                  </span>
                )}
                <span className="hidden md:inline font-bold text-xs text-slate-700">
                  {cartCount > 0 ? `₹${cartSubtotal}` : ''}
                </span>
              </div>
            </button>

            {/* Quick Track Search popover */}
            <div className="relative hidden md:block">
              <button
                onClick={() => setShowTrackSearch(!showTrackSearch)}
                className="p-2 rounded-full text-slate-600 hover:text-[#071B35] hover:bg-slate-100 transition-colors"
                title="Search Order by ID"
              >
                <Search className="w-4 h-4" />
              </button>

              {showTrackSearch && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-[#E7E1D8] p-3 z-50 animate-in fade-in zoom-in-95">
                  <form onSubmit={handleTrackSubmit} className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Track Order ID (e.g. LD-2026-000101)
                    </label>
                    <div className="flex space-x-1.5">
                      <input
                        type="text"
                        value={quickTrackInput}
                        onChange={(e) => setQuickTrackInput(e.target.value)}
                        placeholder="LD-2026-..."
                        className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-[#071B35]"
                        autoFocus
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 bg-[#071B35] text-white rounded-xl text-xs font-bold hover:bg-[#102B4C]"
                      >
                        Track
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* Admin or User Login Button */}
            {currentUser.role === 'admin' ? (
              <button
                onClick={() => setCurrentView('admin-dashboard')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all shadow-2xs ${
                  currentView === 'admin-dashboard'
                    ? 'bg-[#071B35] text-white'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
                title="Admin Control Center"
              >
                <Shield className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Admin</span>
              </button>
            ) : (
              <button
                onClick={onOpenAuth}
                className="hidden sm:flex px-3 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all shadow-2xs items-center space-x-1"
                title="Account Login"
              >
                <User className="w-3.5 h-3.5 text-slate-600" />
                <span>Login</span>
              </button>
            )}

            {/* Mobile Menu Hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="w-11 h-11 rounded-full text-slate-700 hover:text-slate-900 hover:bg-slate-100 lg:hidden flex items-center justify-center"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-[#E7E1D8] space-y-3 animate-in slide-in-from-top-2">
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button
                onClick={() => {
                  setCurrentView('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  setMobileMenuOpen(false);
                }}
                className="p-2.5 rounded-xl bg-[#071B35] text-white text-left"
              >
                Home
              </button>
              <button
                onClick={() => scrollToSection('service-cards')}
                className="p-2.5 rounded-xl bg-slate-100 text-slate-800 text-left"
              >
                Services
              </button>
              <button
                onClick={() => scrollToSection('estimator-section')}
                className="p-2.5 rounded-xl bg-slate-100 text-slate-800 text-left"
              >
                Pricing
              </button>
              <button
                onClick={() => scrollToSection('how-it-works')}
                className="p-2.5 rounded-xl bg-slate-100 text-slate-800 text-left"
              >
                How It Works
              </button>
              <button
                onClick={() => scrollToSection('facility')}
                className="p-2.5 rounded-xl bg-slate-100 text-slate-800 text-left"
              >
                About Us
              </button>
              <button
                onClick={() => scrollToSection('contact')}
                className="p-2.5 rounded-xl bg-slate-100 text-slate-800 text-left"
              >
                Contact
              </button>
            </div>

            {/* Direct Phone & Branch Callout */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-2">
              <div className="flex items-center justify-between font-bold text-slate-800">
                <span className="flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#071B35]" />
                  <span>The Laundry Lounge, Rewa</span>
                </span>
                <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Open 8 AM - 9 PM
                </span>
              </div>
              <div className="flex gap-2">
                <a
                  href="tel:9893733683"
                  className="flex-1 py-2 px-3 bg-white border border-slate-200 rounded-xl text-center font-bold text-[#071B35] flex items-center justify-center space-x-1.5 shadow-2xs"
                >
                  <Phone className="w-3 h-3 text-emerald-600" />
                  <span>98937 33683</span>
                </a>
                <a
                  href="tel:9329838804"
                  className="flex-1 py-2 px-3 bg-white border border-slate-200 rounded-xl text-center font-bold text-[#071B35] flex items-center justify-center space-x-1.5 shadow-2xs"
                >
                  <Phone className="w-3 h-3 text-emerald-600" />
                  <span>93298 38804</span>
                </a>
              </div>
            </div>

            {/* Quick Track Search for Mobile */}
            <form onSubmit={handleTrackSubmit} className="flex space-x-1.5">
              <input
                type="text"
                value={quickTrackInput}
                onChange={(e) => setQuickTrackInput(e.target.value)}
                placeholder="Track by Order ID (LD-...)"
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-[#071B35]"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#071B35] text-white rounded-xl text-xs font-bold"
              >
                Track
              </button>
            </form>

            <button
              onClick={() => {
                onOpenAuth();
                setMobileMenuOpen(false);
              }}
              className="w-full py-2.5 rounded-xl font-bold text-xs bg-slate-900 text-white flex items-center justify-center space-x-2"
            >
              <User className="w-4 h-4 text-sky-400" />
              <span>Customer / Staff Login</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
