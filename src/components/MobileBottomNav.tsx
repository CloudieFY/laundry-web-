import React from 'react';
import { useApp } from '../context/AppContext';
import { Home, Shirt, Calendar, Truck, User } from 'lucide-react';

interface MobileBottomNavProps {
  onOpenAuth: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ onOpenAuth }) => {
  const { currentView, setCurrentView, currentUser } = useApp();

  const handleNavClick = (view: any) => {
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePricingClick = () => {
    if (currentView !== 'home') {
      setCurrentView('home');
      setTimeout(() => {
        const el = document.getElementById('estimator-section');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    } else {
      const el = document.getElementById('estimator-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const isAccountActive = currentView.includes('dashboard');

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-[#E7E1D8] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] grid grid-cols-5 gap-1 shadow-[0_-8px_24px_-6px_rgba(7,27,53,0.08)]"
    >
      {/* 1. Home */}
      <button
        type="button"
        onClick={() => handleNavClick('home')}
        className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl px-1 py-1.5 transition-all ${
          currentView === 'home'
            ? 'bg-[#FAF3E4] text-[#071B35] font-bold'
            : 'text-slate-500 hover:text-[#071B35] font-medium'
        }`}
      >
        <Home className="w-5 h-5" />
        <span className="text-[10px] mt-0.5 leading-tight">Home</span>
      </button>

      {/* 2. Services */}
      <button
        type="button"
        onClick={() => handleNavClick('services')}
        className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl px-1 py-1.5 transition-all ${
          currentView === 'services'
            ? 'bg-[#FAF3E4] text-[#071B35] font-bold'
            : 'text-slate-500 hover:text-[#071B35] font-medium'
        }`}
      >
        <Shirt className="w-5 h-5" />
        <span className="text-[10px] mt-0.5 leading-tight">Services</span>
      </button>

      {/* 3. Pricing / Estimator */}
      <button
        type="button"
        onClick={handlePricingClick}
        className="min-h-[48px] flex flex-col items-center justify-center rounded-xl px-1 py-1.5 text-slate-500 hover:text-[#071B35] font-medium transition-all"
      >
        <Calendar className="w-5 h-5" />
        <span className="text-[10px] mt-0.5 leading-tight">Pricing</span>
      </button>

      {/* 4. Tracking */}
      <button
        type="button"
        onClick={() => handleNavClick('tracking')}
        className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl px-1 py-1.5 transition-all ${
          currentView === 'tracking'
            ? 'bg-[#FAF3E4] text-[#071B35] font-bold'
            : 'text-slate-500 hover:text-[#071B35] font-medium'
        }`}
      >
        <Truck className="w-5 h-5" />
        <span className="text-[10px] mt-0.5 leading-tight">Tracking</span>
      </button>

      {/* 5. Account */}
      <button
        type="button"
        onClick={() => {
          if (currentUser.role === 'customer') {
            handleNavClick('customer-dashboard');
          } else if (currentUser.role === 'admin' || currentUser.role === 'manager') {
            handleNavClick('admin-dashboard');
          } else if (currentUser.role === 'laundry_staff') {
            handleNavClick('laundry-dashboard');
          } else if (currentUser.role === 'delivery_staff') {
            handleNavClick('rider-dashboard');
          } else {
            onOpenAuth();
          }
        }}
        className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl px-1 py-1.5 transition-all ${
          isAccountActive
            ? 'bg-[#FAF3E4] text-[#071B35] font-bold'
            : 'text-slate-500 hover:text-[#071B35] font-medium'
        }`}
      >
        <User className="w-5 h-5" />
        <span className="text-[10px] mt-0.5 leading-tight">
          {currentUser.role === 'customer' ? 'Account' : 'Portal'}
        </span>
      </button>
    </nav>
  );
};
