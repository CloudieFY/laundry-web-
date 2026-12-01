import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Search,
  Filter,
  Clock,
  Sparkles,
  Plus,
  Minus,
  Check,
  ShoppingBag,
  ArrowRight,
  Info,
  BookOpen,
  X,
  ShieldCheck,
  Zap,
  Camera,
} from 'lucide-react';
import { ServiceItem } from '../types';
import { ChangeServiceImageModal } from '../components/admin/ChangeServiceImageModal';
import { recordEvent } from '../analytics/analyticsStore';

export const ServicesPage: React.FC = () => {
  const {
    categories,
    services,
    cart,
    addToCart,
    updateCartQuantity,
    setCurrentView,
    getCartCount,
    getCartSubtotal,
    currentUser,
    updateService,
    showToast,
  } = useApp();

  const [selectedCatId, setSelectedCatId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [sortBy, setSortBy] = useState<'default' | 'price-low' | 'price-high' | 'turnaround'>('default');
  const [selectedNotes] = useState<{ [serviceId: string]: string }>({});
  const [starchChoices, setStarchChoices] = useState<{ [serviceId: string]: boolean }>({});
  const [showFabricCareModal, setShowFabricCareModal] = useState(false);
  const [editingPhotoService, setEditingPhotoService] = useState<ServiceItem | null>(null);

  React.useEffect(() => {
    recordEvent('pricing_view', { pageUrl: 'services' });
    recordEvent('service_view', {
      pageUrl: 'services',
      serviceId: selectedCatId,
      serviceName:
        selectedCatId === 'all'
          ? 'All Services'
          : selectedCatId === 'premium'
          ? 'Premium Fabric Care'
          : categories.find((c) => c.id === selectedCatId)?.name || selectedCatId,
    });
  }, [selectedCatId]);

  const filteredServices = services
    .filter((svc) => {
      if (!svc.active) return false;
      const matchesCat =
        selectedCatId === 'all'
          ? true
          : selectedCatId === 'premium'
          ? Boolean(svc.featured || svc.price >= 150)
          : svc.categoryId === selectedCatId;
      const matchesSearch =
        svc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        svc.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCat && matchesSearch;
    })
    .slice();

  // Sorting
  if (sortBy === 'price-low') {
    filteredServices.sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price-high') {
    filteredServices.sort((a, b) => b.price - a.price);
  } else if (sortBy === 'turnaround') {
    filteredServices.sort((a, b) => a.turnaroundHours - b.turnaroundHours);
  }

  const getCategoryName = (categoryId: string) =>
    categories.find((c) => c.id === categoryId)?.name || 'Care';

  const getItemCartQuantity = (serviceId: string) => {
    const item = cart.find((i) => i.serviceId === serviceId);
    return item ? item.quantity : 0;
  };

  const handleAddService = (service: ServiceItem) => {
    const notes = selectedNotes[service.id] || '';
    const starch = starchChoices[service.id] || false;
    addToCart(service, 1, service.price, notes, starch);
  };

  const cartCount = getCartCount();
  const subtotal = getCartSubtotal();

  const fabricCareTips = [
    {
      fabric: 'Pure Silk & Kanjivaram',
      process: 'Chemical dry clean with non-aqueous silicon solvent & mild steam rolling at 60°C.',
      icon: '🥻',
    },
    {
      fabric: 'Fine Wool & Cashmere',
      process: 'Low agitation wash with lanolin conditioning to prevent shrinkage and fiber felting.',
      icon: '🧶',
    },
    {
      fabric: 'Zari & Wedding Embroidery',
      process: 'Sealed nylon net encapsulation & hand spot-treatment of beads and mirrors.',
      icon: '✨',
    },
    {
      fabric: 'Egyptian Cotton & Linens',
      process: 'Sanitizing 70°C ozone wash with natural rice starching for crisp structure.',
      icon: '👔',
    },
    {
      fabric: 'Leather & Suede Bags',
      process: 'pH-neutral specialized saddle balm conditioning, stain lift, and water-repellent seal.',
      icon: '👜',
    },
  ];

  return (
    <div className="bg-[#FAF8F4] min-h-screen pb-32 sm:pb-12">
      {/* Compact Sticky Mobile Page Header */}
      <div className="sm:hidden sticky top-16 z-30 bg-white/95 backdrop-blur-md border-b border-[#E7E1D8] px-3.5 py-2 flex items-center justify-between gap-2 shadow-2xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/logo-icon.png"
            alt="The Laundry Lounge"
            className="w-8 h-8 rounded-lg object-contain border border-[#E7E1D8] bg-white p-0.5 shrink-0"
          />
          <div className="min-w-0">
            <h1 className="text-sm font-extrabold text-[#071B35] truncate leading-tight">
              Our Services
            </h1>
            <p className="text-[10px] text-slate-500 truncate">
              {filteredServices.length} items • Transparent rates
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowMobileSearch((prev) => !prev)}
            className="w-11 h-11 rounded-full bg-[#FAF8F4] border border-[#E7E1D8] text-[#071B35] flex items-center justify-center active:scale-95 transition-transform"
            aria-label="Search services"
          >
            {showMobileSearch ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setCurrentView('booking')}
            className="relative w-11 h-11 rounded-full bg-[#071B35] text-white flex items-center justify-center active:scale-95 transition-transform shadow-2xs"
            aria-label="Open booking cart"
          >
            <ShoppingBag className="w-4 h-4 text-[#EBCB91]" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-black min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center ring-2 ring-white">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-10 space-y-4 sm:space-y-8">
        {/* Desktop Header */}
        <div className="hidden sm:block text-center max-w-3xl mx-auto space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#071B35] bg-[#FAF0DB] px-3 py-1 rounded-full border border-[#EBCB91]">
            Transparent Price Catalogue
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#071B35]">
            Services &amp; Doorstep Pricing
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Browse our complete menu of dry cleaning, normal wash &amp; steam iron, and rolling press. No
            hidden fees, 100% itemized billing.
          </p>

          {/* Fabric Care Guide Button */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowFabricCareModal(true)}
              className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#E7E1D8] hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#071B35]" />
              <span>Read Fabric Care &amp; Solvent Standards</span>
            </button>
          </div>
        </div>

        {/* Real Plant & Machine Guarantee Banner (Desktop / Tablet) */}
        <div className="hidden sm:block bg-gradient-to-r from-[#071B35] via-[#0B2344] to-[#071B35] rounded-3xl p-5 sm:p-6 text-white border border-[#102B4C] shadow-xl overflow-hidden relative">
          <div className="absolute top-0 right-0 w-72 h-72 bg-[#EBCB91]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="space-y-1.5 text-center lg:text-left max-w-md">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#EBCB91] bg-white/10 px-2.5 py-1 rounded-full border border-[#EBCB91]/30">
                Commercial Machinery Standard
              </span>
              <h3 className="text-xl sm:text-2xl font-black font-display text-white">
                Washed in Real Commercial Plants, Not Home Machines
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed font-normal">
                Every garment is processed at our dedicated Rewa facility using heavy rotary washers, centrifugal extractors, and Veit European steam tables.
              </p>
            </div>

            {/* 3 Real Machine Preview Badges */}
            <div className="grid grid-cols-3 gap-3 w-full lg:w-auto shrink-0">
              <div className="relative rounded-2xl overflow-hidden aspect-[4/3] w-full sm:w-36 border border-white/20 shadow-md group">
                <img
                  src="/images/industrial-washer.jpg"
                  alt="Heavy Rotary Wash Plant"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                <span className="absolute bottom-2 left-2 right-2 text-[10px] font-bold text-white text-center truncate">
                  Rotary Washer
                </span>
              </div>

              <div className="relative rounded-2xl overflow-hidden aspect-[4/3] w-full sm:w-36 border border-white/20 shadow-md group">
                <img
                  src="/images/hydro-extractor.jpg"
                  alt="Centrifugal Hydro Extractor"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                <span className="absolute bottom-2 left-2 right-2 text-[10px] font-bold text-white text-center truncate">
                  Hydro-Extractor
                </span>
              </div>

              <div className="relative rounded-2xl overflow-hidden aspect-[4/3] w-full sm:w-36 border border-white/20 shadow-md group">
                <img
                  src="/images/laundry-processing.png"
                  alt="Sanitized Laundromat Line"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                <span className="absolute bottom-2 left-2 right-2 text-[10px] font-bold text-white text-center truncate">
                  Folding Line
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="bg-white p-3 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#E7E1D8] shadow-soft-sm space-y-2.5 sm:space-y-0 sm:flex sm:flex-col md:flex-row items-center justify-between gap-4">
          {/* Horizontally Scrollable Category Filter Chips */}
          <div className="flex items-center overflow-x-auto no-scrollbar py-0.5 gap-1.5 w-full md:w-auto shrink-0">
            <button
              type="button"
              onClick={() => setSelectedCatId('all')}
              className={`min-h-[44px] sm:min-h-0 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 whitespace-nowrap ${
                selectedCatId === 'all'
                  ? 'bg-[#071B35] text-white shadow-sm'
                  : 'bg-[#FAF8F4] text-slate-700 border border-[#E7E1D8] hover:bg-slate-100'
              }`}
            >
              All ({services.filter((s) => s.active).length})
            </button>
            {categories.map((cat) => (
              <button
                type="button"
                key={cat.id}
                onClick={() => setSelectedCatId(cat.id)}
                className={`min-h-[44px] sm:min-h-0 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 whitespace-nowrap ${
                  selectedCatId === cat.id
                    ? 'bg-[#071B35] text-white shadow-sm'
                    : 'bg-[#FAF8F4] text-slate-700 border border-[#E7E1D8] hover:bg-slate-100'
                }`}
              >
                {cat.name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSelectedCatId('premium')}
              className={`min-h-[44px] sm:min-h-0 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 whitespace-nowrap ${
                selectedCatId === 'premium'
                  ? 'bg-[#071B35] text-white shadow-sm'
                  : 'bg-[#FAF8F4] text-slate-700 border border-[#E7E1D8] hover:bg-slate-100'
              }`}
            >
              Premium Fabric Care
            </button>
          </div>

          {/* Search & Sorting */}
          <div
            className={`${
              showMobileSearch ? 'flex' : 'hidden sm:flex'
            } flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto`}
          >
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="min-h-[44px] sm:min-h-0 px-3 py-2 bg-[#FAF8F4] border border-[#E7E1D8] rounded-xl text-xs font-semibold text-[#071B35] focus:outline-none"
              aria-label="Sort services"
            >
              <option value="default">Sort: Default</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="turnaround">Turnaround: Fast first</option>
            </select>

            <div className="relative flex-1 md:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search garment (e.g. Saree, Kurta)..."
                className="w-full min-h-[44px] sm:min-h-0 pl-9 pr-4 py-2 bg-[#FAF8F4] border border-[#E7E1D8] rounded-xl text-xs font-medium focus:outline-none focus:border-[#071B35] focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* Grid of Services (1-col mobile, 2-col tablet, 3/4-col desktop) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-5">
          {filteredServices.map((service) => {
            const qty = getItemCartQuantity(service.id);
            const hasStarch = service.hasStarchOption;

            let displayPrice = `₹${service.price}`;
            if (service.priceType === 'range' || service.priceType === 'custom_quote') {
              displayPrice = `₹${service.minPrice} – ₹${service.maxPrice}`;
            }

            return (
              <div
                key={service.id}
                className={`bg-white rounded-2xl border transition-all overflow-hidden flex flex-col justify-between ${
                  qty > 0
                    ? 'border-[#071B35] ring-2 ring-[#EBCB91]/70 shadow-soft-md'
                    : 'border-[#E7E1D8] shadow-soft-sm hover:shadow-soft-md hover:border-[#D7CDBE]'
                }`}
              >
                <div>
                  {/* Consistent 16:9 Image */}
                  <div className="relative aspect-video bg-slate-100 overflow-hidden group">
                    <img
                      src={service.image}
                      alt={service.name}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/images/laundry-processing.png';
                      }}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-2.5 left-2.5 bg-[#071B35]/85 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-[#EBCB91]" />
                      <span>{service.turnaroundHours}h</span>
                    </div>

                    <span className="absolute bottom-2.5 left-2.5 bg-white/95 text-[#071B35] text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-2xs">
                      {getCategoryName(service.categoryId)}
                    </span>

                    {/* Admin Change Photo Quick Action Button */}
                    {currentUser?.role === 'admin' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingPhotoService(service);
                        }}
                        className="absolute top-2.5 right-2.5 min-h-[36px] bg-slate-900/85 hover:bg-[#071B35] text-white text-[10px] font-bold px-2.5 py-1 rounded-xl flex items-center space-x-1 shadow-md transition-all z-10 active:scale-95"
                        title="Admin: Change photo for this item"
                      >
                        <Camera className="w-3 h-3 text-[#EBCB91]" />
                        <span>Change Photo</span>
                      </button>
                    )}

                    {service.customQuoteRequired && (
                      <span className="absolute bottom-2.5 right-2.5 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow">
                        Quote on inspection
                      </span>
                    )}
                  </div>

                  {/* Details */}
                  <div className="px-3.5 sm:px-4 pt-3 pb-1">
                    <h3 className="font-extrabold text-[#071B35] text-sm sm:text-base leading-snug">
                      {service.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {service.description}
                    </p>

                    {/* Starch choice option if applicable */}
                    {hasStarch && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-slate-600 font-medium">Starch Option:</span>
                        <button
                          type="button"
                          onClick={() =>
                            setStarchChoices((prev) => ({
                              ...prev,
                              [service.id]: !prev[service.id],
                            }))
                          }
                          className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                            starchChoices[service.id]
                              ? 'bg-[#071B35] text-white border-[#071B35]'
                              : 'bg-[#FAF8F4] text-slate-700 border-[#E7E1D8]'
                          }`}
                        >
                          {starchChoices[service.id] ? 'With Starch' : 'Without Starch'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Price & Add to Cart Row (44px+ Touch Targets) */}
                <div className="px-3.5 sm:px-4 py-3 mt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-base font-extrabold text-[#071B35] leading-tight">
                      {displayPrice}
                    </div>
                    <div className="text-[11px] text-slate-400 font-medium">
                      per {service.unit}
                    </div>
                  </div>

                  {qty > 0 ? (
                    <div className="flex items-center space-x-1 bg-[#FAF3E4] border border-[#EBCB91] rounded-xl p-0.5">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(service.id, -1)}
                        className="w-11 h-11 sm:w-8 sm:h-8 rounded-lg bg-white text-[#071B35] flex items-center justify-center font-bold shadow-2xs hover:bg-slate-100 active:scale-95"
                        aria-label={`Decrease ${service.name} quantity`}
                      >
                        <Minus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                      <span className="min-w-[24px] text-center text-sm font-black text-[#071B35]">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(service.id, 1)}
                        className="w-11 h-11 sm:w-8 sm:h-8 rounded-lg bg-[#071B35] text-white flex items-center justify-center font-bold shadow-2xs hover:bg-[#102B4C] active:scale-95"
                        aria-label={`Increase ${service.name} quantity`}
                      >
                        <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAddService(service)}
                      className="min-h-[44px] px-5 py-2 bg-[#071B35] hover:bg-[#102B4C] active:scale-95 text-white font-bold text-xs rounded-xl shadow-sm flex items-center space-x-1.5 transition-all"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#EBCB91]" />
                      <span>Add</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {filteredServices.length === 0 && (
          <div className="text-center py-14 bg-white rounded-2xl border border-[#E7E1D8] p-6">
            <p className="text-slate-500 text-sm font-medium">
              No garments match your search criteria.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCatId('all');
              }}
              className="mt-3 min-h-[44px] px-5 py-2 bg-[#FAF0DB] text-[#071B35] rounded-xl text-xs font-bold"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* FABRIC CARE STANDARDS MODAL */}
      {showFabricCareModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setShowFabricCareModal(false)}
          />
          <div className="relative bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl z-10 border border-slate-200 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="font-extrabold text-base text-slate-900">
                  The Laundry Lounge Fabric Care & Solvent Standards
                </h3>
              </div>
              <button
                onClick={() => setShowFabricCareModal(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              We employ strict German hydrocarbon cleaning, low-temperature tumble drying, and vacuum
              steam finishing machines calibrated specifically per garment fiber:
            </p>

            <div className="space-y-3">
              {fabricCareTips.map((tip, idx) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
                  <div className="flex items-center space-x-2 font-bold text-slate-900 mb-1">
                    <span className="text-lg">{tip.icon}</span>
                    <span>{tip.fabric}</span>
                  </div>
                  <p className="text-slate-600 pl-7 text-[11px] leading-relaxed">{tip.process}</p>
                </div>
              ))}
            </div>

            <div className="pt-2 text-center">
              <button
                onClick={() => setShowFabricCareModal(false)}
                className="px-6 py-2.5 bg-brand-600 text-white font-bold rounded-xl text-xs"
              >
                Got It, Thank You
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Bottom Checkout Bar when items added */}
      {cartCount > 0 && (
        <div className="fixed bottom-[4.75rem] sm:bottom-6 left-3 right-3 sm:left-auto sm:right-6 sm:w-96 z-40 animate-in slide-in-from-bottom-5">
          <div className="bg-[#071B35] text-white rounded-2xl p-3.5 sm:p-4 shadow-2xl border border-[#102B4C] flex items-center justify-between gap-3">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-5 h-5 text-[#EBCB91]" />
              </div>
              <div className="min-w-0">
                <div className="font-extrabold text-sm truncate">
                  {cartCount} {cartCount === 1 ? 'item' : 'items'} selected
                </div>
                <div className="text-xs text-[#EBCB91] font-bold">Subtotal: ₹{subtotal}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCurrentView('booking')}
              className="min-h-[44px] px-4 py-2.5 bg-[#EBCB91] hover:bg-[#dfbd7f] text-[#071B35] font-extrabold rounded-xl text-xs flex items-center space-x-1.5 transition-transform active:scale-95 shrink-0"
            >
              <span>Book Pickup</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* QUICK PHOTO CHANGE MODAL FOR ADMIN */}
      <ChangeServiceImageModal
        isOpen={!!editingPhotoService}
        onClose={() => setEditingPhotoService(null)}
        service={editingPhotoService}
        onSave={(serviceId, newImageUrl) => {
          updateService(serviceId, { image: newImageUrl });
          showToast('Service garment image updated!', 'success');
        }}
      />
    </div>
  );
};
