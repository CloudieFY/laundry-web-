import React, { useState, useRef } from 'react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { WashingMachineSimulator } from '../components/WashingMachineSimulator';
import { markCartCheckoutStarted, recordEvent } from '../analytics/analyticsStore';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Clock,
  Truck,
  Calendar,
  MapPin,
  Star,
  Plus,
  Minus,
  MessageCircle,
  Phone,
  Droplets,
  Award,
  Crown,
  Leaf,
  Shirt,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  X,
  CheckCircle2,
  Package,
  Layers,
  ChevronLeft,
  ChevronRight,
  Calculator,
  Gem,
  Users,
  Tag,
  Check,
  Zap,
  ShoppingBasket,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const {
    setCurrentView,
    services,
    addToCart,
    checkPincodeServiceability,
    showToast,
  } = useApp();

  // -------------------------------------------------------------
  // 1. Interactive Laundry Cost Estimator State (Matching Reference)
  // Items: Shirt, Pant, T-Shirt, Jacket, Kurta, Bedsheet
  // Defaults: Shirt: 2, Pant: 1, T-Shirt: 0 (Total = 2*50 + 1*60 = ₹160)
  // -------------------------------------------------------------
  const [estimatorCounts, setEstimatorCounts] = useState<{ [key: string]: number }>({
    shirt: 2,
    pant: 1,
    tshirt: 0,
    jacket: 0,
    kurta: 0,
    bedsheet: 0,
  });

  const estimatorItems = [
    { id: 'shirt', name: 'Shirt', price: 50, icon: '👔', image: '/images/catalog/shirt.jpg', serviceId: 'dc-shirt' },
    { id: 'pant', name: 'Pant', price: 60, icon: '👖', image: '/images/catalog/pant.jpg', serviceId: 'dc-pant' },
    { id: 'tshirt', name: 'T-Shirt', price: 40, icon: '👕', image: '/images/catalog/tshirt.jpg', serviceId: 'dc-tshirt' },
    { id: 'jacket', name: 'Jacket', price: 150, icon: '🧥', image: '/images/catalog/jacket.jpg', serviceId: 'dc-blazer' },
    { id: 'kurta', name: 'Kurta', price: 80, icon: '👘', image: '/images/catalog/kurta.jpg', serviceId: 'dc-kurta' },
    { id: 'bedsheet', name: 'Bedsheet', price: 100, icon: '🛏️', image: '/images/catalog/bedsheet.jpg', serviceId: 'dc-bedsheet' },
  ];

  const estimatorOpenedLoggedRef = useRef(false);

  const updateEstimatorCount = (id: string, delta: number) => {
    if (!estimatorOpenedLoggedRef.current) {
      estimatorOpenedLoggedRef.current = true;
      recordEvent('estimator_opened', { pageUrl: 'home' });
    }
    const itemMeta = estimatorItems.find((i) => i.id === id);
    setEstimatorCounts((prev) => {
      const current = prev[id] || 0;
      const next = Math.max(0, current + delta);
      if (current === 0 && next > 0) {
        recordEvent('estimator_item_added', {
          pageUrl: 'home',
          serviceId: itemMeta?.serviceId,
          serviceName: itemMeta?.name,
          eventProperties: { quantity: next, price: itemMeta?.price },
        });
      } else if (next !== current) {
        recordEvent('estimator_quantity_updated', {
          pageUrl: 'home',
          serviceId: itemMeta?.serviceId,
          serviceName: itemMeta?.name,
          eventProperties: { previousQty: current, newQty: next },
        });
      }
      return { ...prev, [id]: next };
    });
  };

  const totalEstimatedItems = Object.values(estimatorCounts).reduce((a, b) => a + b, 0);
  const totalEstimatedPrice = estimatorItems.reduce((sum, item) => {
    return sum + (estimatorCounts[item.id] || 0) * item.price;
  }, 0);

  const handleProceedFromEstimator = () => {
    let addedAny = false;
    estimatorItems.forEach((item) => {
      const count = estimatorCounts[item.id] || 0;
      if (count > 0) {
        const foundService = services.find((s) => s.id === item.serviceId) || {
          id: item.serviceId,
          name: `${item.name} Care`,
          categoryId: 'cat-dry-clean',
          description: `Professional cleaning and care for ${item.name}`,
          priceType: 'fixed',
          price: item.price,
          unit: 'Piece',
          turnaroundHours: 48,
          image: item.image || '/images/catalog/shirt.jpg',
          active: true,
          featured: true,
        };
        addToCart(foundService as any, count);
        addedAny = true;
      }
    });

    if (addedAny) {
      markCartCheckoutStarted('home');
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#071B35', '#EBCB91', '#102B4C', '#10b981'],
      });
      showToast(`Added items (₹${totalEstimatedPrice}) to cart!`, 'success');
      setCurrentView('booking');
    } else {
      updateEstimatorCount('shirt', 1);
      updateEstimatorCount('pant', 1);
      showToast('Added 1 Shirt & 1 Pant to estimate. Click Continue to Book!', 'info');
    }
  };

  // -------------------------------------------------------------
  // 2. Interactive Draggable Before / After Slider State
  // -------------------------------------------------------------
  const [sliderPosition, setSliderPosition] = useState(50);
  const sliderRef = useRef<HTMLDivElement>(null);
  const [isDraggingSlider, setIsDraggingSlider] = useState(false);

  const handleSliderMove = (clientX: number) => {
    if (!sliderRef.current) return;
    const rect = sliderRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = (x / rect.width) * 100;
    setSliderPosition(percent);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    handleSliderMove(e.touches[0].clientX);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDraggingSlider) {
      handleSliderMove(e.clientX);
    }
  };

  // -------------------------------------------------------------
  // 3. Area / Pincode Availability Checker State
  // -------------------------------------------------------------
  const [areaInput, setAreaInput] = useState('');
  const [checkStatus, setCheckStatus] = useState<{
    tested: boolean;
    available?: boolean;
    message?: string;
  }>({ tested: false });

  const handleCheckArea = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = areaInput.trim();
    if (!clean) {
      showToast('Please enter your Rewa locality or 6-digit pincode', 'error');
      return;
    }

    const serviceable = checkPincodeServiceability(clean);
    const isAvailable =
      serviceable ||
      clean.includes('486') ||
      clean.toLowerCase().includes('rewa') ||
      clean.toLowerCase().includes('nagar');
    recordEvent('pickup_availability_checked', {
      pageUrl: 'home',
      eventProperties: { queryLength: clean.length, available: Boolean(isAvailable) },
    });
    if (isAvailable) {
      setCheckStatus({
        tested: true,
        available: true,
        message: `Doorstep Pickup Available in ${clean}! Express collection within 60 mins.`,
      });
      confetti({
        particleCount: 60,
        spread: 50,
        origin: { y: 0.8 },
        colors: ['#071B35', '#EBCB91', '#102B4C'],
      });
      showToast(`Doorstep Pickup Available in ${clean}!`, 'success');
    } else {
      setCheckStatus({
        tested: true,
        available: false,
        message: `Area "${clean}" is outside standard route, but available on direct call (9893733683).`,
      });
    }
  };

  // -------------------------------------------------------------
  // 4. Testimonials Carousel State
  // -------------------------------------------------------------
  const testimonials = [
    {
      name: 'Pooja Mishra',
      city: 'Rewa',
      rating: 5,
      avatar: '/images/avatar-pooja.jpg',
      text: '"Excellent service! My clothes always come back fresh and well-pressed."',
    },
    {
      name: 'Rohit Agarwal',
      city: 'Rewa',
      rating: 5,
      avatar: '/images/avatar-rohit.jpg',
      text: '"Very professional and on-time delivery. Highly recommended for suits & blazers!"',
    },
    {
      name: 'Kavita Sahu',
      city: 'Rewa',
      rating: 5,
      avatar: '/images/avatar-kavita.jpg',
      text: '"They handle delicate Banarasi silk sarees with great care. Truly reliable."',
    },
  ];

  const [activeTestimonialIdx, setActiveTestimonialIdx] = useState(0);
  const testimonialTouchStartX = useRef<number | null>(null);

  const prevTestimonial = () => {
    setActiveTestimonialIdx((prev) => (prev === 0 ? testimonials.length - 1 : prev - 1));
  };

  const nextTestimonial = () => {
    setActiveTestimonialIdx((prev) => (prev === testimonials.length - 1 ? 0 : prev + 1));
  };

  const handleTestimonialTouchStart = (e: React.TouchEvent) => {
    testimonialTouchStartX.current = e.touches[0].clientX;
  };

  const handleTestimonialTouchEnd = (e: React.TouchEvent) => {
    if (testimonialTouchStartX.current === null) return;
    const diff = testimonialTouchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        nextTestimonial();
      } else {
        prevTestimonial();
      }
    }
    testimonialTouchStartX.current = null;
  };

  const [showAllEstimatorItems, setShowAllEstimatorItems] = useState(false);

  const selectedEstimatorItems = estimatorItems.filter(
    (item) => (estimatorCounts[item.id] || 0) > 0
  );
  const mobileEstimatorItems = showAllEstimatorItems
    ? estimatorItems
    : selectedEstimatorItems.length > 0
    ? selectedEstimatorItems
    : estimatorItems.slice(0, 2);

  const getCategoryStartingPrice = (categoryId: string, fallback: number) => {
    const activeInCat = services.filter((s) => s.active && s.categoryId === categoryId);
    if (activeInCat.length === 0) return fallback;
    return Math.min(...activeInCat.map((s) => s.minPrice ?? s.price));
  };

  const dryCleanStartPrice = getCategoryStartingPrice('cat-dry-clean', 50);
  const washStartPrice = getCategoryStartingPrice('cat-wash-iron', 35);
  const ironStartPrice = getCategoryStartingPrice('cat-ironing', 15);
  const premiumStartPrice =
    services.find((s) => s.id === 'dc-blazer')?.minPrice ??
    services.find((s) => s.id === 'dc-blazer')?.price ??
    150;

  // -------------------------------------------------------------
  // 5. FAQ Accordion State
  // -------------------------------------------------------------
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const localFaqs = [
    {
      q: 'How does doorstep laundry pickup work in Rewa?',
      a: 'Simply select your items or request a pickup through our website or call 98937 33683. Our uniformed delivery partner arrives at your home or office with sanitized garment bags, tags your garments digitally, and delivers them back fresh and pressed.',
    },
    {
      q: 'Where are your 2 branches located in Rewa?',
      a: 'Branch 1 (The Laundry Lounge) is located in Arun Nagar, Near Gayatri School, in front of Apna Super Bazar. Branch 2 (Hari Om Laundry) is located Behind Hotel The Vijay Villas, Gadariya Ring Road, Rewa.',
    },
    {
      q: 'What is the turnaround time for dry cleaning and normal wash?',
      a: 'Standard wash & fold is delivered within 24 to 48 hours. Express same-day or next-day service is also available upon request for urgent orders.',
    },
    {
      q: 'Do you clean heavy blankets, quilts, and delicate silk sarees?',
      a: 'Yes! We have specialized high-capacity commercial rotary washers for heavy blankets, quilts, and curtains, and specialized gentle roll press machines for Banarasi silk sarees, bridal lehengas, and woolens.',
    },
    {
      q: 'What payment methods do you accept?',
      a: 'We accept UPI (Google Pay, PhonePe, Paytm), cash on delivery, credit/debit cards, and monthly Khata accounts for regular corporate and residential clients.',
    },
  ];

  const [showFacilityModal, setShowFacilityModal] = useState(false);
  const [showSimulatorModal, setShowSimulatorModal] = useState(false);

  return (
    <div className="bg-[#FAF8F4] text-[#101B2E] min-h-screen">
      {/* ========================================================= */}
      {/* SECTION 3: PREMIUM HERO SECTION (Compact Mobile + Desktop) */}
      {/* ========================================================= */}
      <section
        id="hero"
        className="relative bg-gradient-to-br from-[#071B35] via-[#092140] to-[#0A264A] text-white pt-5 sm:pt-14 pb-10 sm:pb-20 overflow-hidden"
      >
        {/* Subtle Background Glow Effect */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#EBCB91]/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-center">
            {/* Left Content Column */}
            <div className="lg:col-span-6 space-y-3 sm:space-y-6">
              {/* Small Location Label */}
              <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] sm:text-xs font-semibold text-slate-200">
                <MapPin className="w-3 h-3 text-[#EBCB91]" />
                <span>Laundry &amp; Dry Cleaning in Rewa</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-[1.7rem] leading-[1.15] sm:text-5xl lg:text-[3.6rem] font-extrabold text-white tracking-tight sm:leading-[1.12]">
                Professional Fabric Care for{' '}
                <span className="text-[#EBCB91] drop-shadow-sm">Every Garment</span>
              </h1>

              {/* Description Subtitle */}
              <p className="text-slate-300 text-xs sm:text-base max-w-lg leading-relaxed">
                Premium laundry, dry cleaning, steam ironing &amp; special fabric care with expert handling and hassle-free pickup &amp; delivery.
              </p>

              {/* Dual CTA Buttons (44px+ Touch Targets) */}
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={() => setCurrentView('booking')}
                  className="min-h-[44px] px-4 sm:px-7 py-2.5 sm:py-3.5 rounded-full bg-[#EBCB91] hover:bg-[#dfbd7f] text-[#071B35] text-xs sm:text-sm font-bold transition-all shadow-md flex items-center space-x-2 group"
                >
                  <Shirt className="w-4 h-4 text-[#071B35] group-hover:rotate-12 transition-transform" />
                  <span>Book a Pickup</span>
                  <ArrowRight className="w-4 h-4 text-[#071B35]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('service-cards');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="min-h-[44px] px-4 sm:px-7 py-2.5 sm:py-3.5 rounded-full border border-white/30 hover:bg-white/10 text-white text-xs sm:text-sm font-semibold transition-all flex items-center space-x-2"
                >
                  <span>Explore Services</span>
                </button>
              </div>
            </div>

            {/* Right Side: Luxury Folded Towels & Trust Indicator Cards */}
            <div className="lg:col-span-6 relative flex flex-col sm:flex-row items-center gap-3 sm:gap-4">
              {/* Photo Card with Hanging Tag */}
              <div className="relative w-full flex-1 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl border border-white/10 aspect-[16/9] sm:aspect-[4/3] bg-slate-900 group">
                <img
                  src="/images/hero-luxury-towels.jpg"
                  alt="Neatly folded clean towels and garments at The Laundry Lounge"
                  className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/images/hero-towels.jpg';
                  }}
                />

                {/* Hanging Boutique Tag with Logo */}
                <div className="absolute top-1/2 right-4 sm:right-6 -translate-y-1/2 bg-[#101B2E]/95 text-white px-2.5 sm:px-3.5 py-2 sm:py-3 rounded-xl border border-white/20 shadow-xl text-center pointer-events-none transform rotate-[-3deg]">
                  <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-slate-400 mx-auto mb-1 border border-white"></div>
                  <div className="w-4 h-4 sm:w-5 sm:h-5 mx-auto mb-1 rounded bg-white p-0.5">
                    <img src="/logo-icon.png" alt="Lounge" className="w-full h-full object-contain" />
                  </div>
                  <p className="text-[8px] sm:text-[9px] font-bold tracking-tight text-white leading-tight">
                    The Laundry
                  </p>
                  <p className="text-[8px] sm:text-[9px] font-bold tracking-tight text-[#EBCB91] leading-tight">
                    Lounge®
                  </p>
                </div>
              </div>

              {/* Desktop Only: 4 Compact Trust Indicators Stacked on Right */}
              <div className="hidden lg:flex flex-col gap-2.5 w-48 shrink-0">
                <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3 flex items-center space-x-2.5 text-white shadow-xs">
                  <div className="w-7 h-7 rounded-full bg-[#EBCB91]/20 flex items-center justify-center shrink-0 text-[#EBCB91]">
                    <Leaf className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[11px] font-bold leading-tight">Hygienic Cleaning</span>
                </div>

                <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3 flex items-center space-x-2.5 text-white shadow-xs">
                  <div className="w-7 h-7 rounded-full bg-[#EBCB91]/20 flex items-center justify-center shrink-0 text-[#EBCB91]">
                    <Gem className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[11px] font-bold leading-tight">Fabric-Safe Process</span>
                </div>

                <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3 flex items-center space-x-2.5 text-white shadow-xs">
                  <div className="w-7 h-7 rounded-full bg-[#EBCB91]/20 flex items-center justify-center shrink-0 text-[#EBCB91]">
                    <Clock className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[11px] font-bold leading-tight">On-Time Delivery</span>
                </div>

                <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3 flex items-center space-x-2.5 text-white shadow-xs">
                  <div className="w-7 h-7 rounded-full bg-[#EBCB91]/20 flex items-center justify-center shrink-0 text-[#EBCB91]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[11px] font-bold leading-tight">Trusted by 1000+ Customers</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile & Tablet Compact 4-Column Trust Strip Overlapping Hero */}
      <div className="lg:hidden max-w-7xl mx-auto px-3.5 sm:px-6 -mt-5 relative z-20">
        <div className="bg-white rounded-2xl border border-[#E7E1D8] shadow-soft-sm grid grid-cols-4 divide-x divide-[#EDE7DD] py-2.5 px-1">
          <div className="flex flex-col items-center text-center px-1">
            <Leaf className="w-4 h-4 text-[#071B35] mb-1" />
            <span className="text-[10px] font-bold text-[#071B35] leading-tight">Hygienic Cleaning</span>
          </div>
          <div className="flex flex-col items-center text-center px-1">
            <Gem className="w-4 h-4 text-[#071B35] mb-1" />
            <span className="text-[10px] font-bold text-[#071B35] leading-tight">Fabric-Safe Process</span>
          </div>
          <div className="flex flex-col items-center text-center px-1">
            <Clock className="w-4 h-4 text-[#071B35] mb-1" />
            <span className="text-[10px] font-bold text-[#071B35] leading-tight">On-Time Delivery</span>
          </div>
          <div className="flex flex-col items-center text-center px-1">
            <ShieldCheck className="w-4 h-4 text-[#071B35] mb-1" />
            <span className="text-[10px] font-bold text-[#071B35] leading-tight">Trusted Care</span>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* SECTION 4: 4 SERVICE CARDS (2-Column Compact Mobile Grid)  */}
      {/* ========================================================= */}
      <section id="service-cards" className="pt-5 pb-4 sm:py-10 relative z-20">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="flex items-center justify-between gap-3 mb-4 sm:mb-6">
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-lg sm:text-2xl font-extrabold text-[#071B35] tracking-tight">
                  Our Services
                </h2>
                <span className="hidden sm:inline-block w-10 h-[2px] bg-[#EBCB91] rounded-full" />
              </div>
              <p className="text-[11px] sm:text-sm text-slate-500 mt-0.5">
                Complete care for your everyday and premium garments.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCurrentView('services')}
              className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-full border border-[#E7E1D8] bg-white hover:bg-[#FAF8F4] text-[11px] sm:text-xs font-bold text-[#071B35] flex items-center gap-1.5 shrink-0 shadow-2xs transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {/* Card 1: Dry Cleaning */}
            <div
              onClick={() => setCurrentView('services')}
              className="bg-white rounded-2xl sm:rounded-3xl border border-[#E7E1D8] overflow-hidden shadow-soft-sm hover:shadow-soft-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/10] bg-slate-100">
                  <div className="w-full h-full overflow-hidden">
                    <img
                      src="/images/services/dry-cleaning.jpg"
                      alt="Tailored navy suit and pressed shirts for dry cleaning"
                      className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/service-dryclean-shirt.jpg';
                      }}
                    />
                  </div>
                  <div className="absolute -bottom-4 left-3 sm:left-4 w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-[#EDE7DD] shadow-md flex items-center justify-center text-[#071B35] z-10">
                    <Shirt className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                </div>
                <div className="px-3 sm:px-5 pt-6 sm:pt-7 pb-2 sm:pb-3">
                  <h3 className="text-xs sm:text-base font-extrabold text-[#071B35]">Dry Cleaning</h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1 leading-snug line-clamp-2">
                    Gentle care for delicate and premium fabrics.
                  </p>
                </div>
              </div>
              <div className="px-3 sm:px-5 pb-3.5 sm:pb-4 pt-1 flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-[#FAF0DB] text-[10px] sm:text-xs font-extrabold text-[#071B35]">
                  From ₹{dryCleanStartPrice}
                </span>
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FAF8F4] border border-[#E7E1D8] group-hover:bg-[#071B35] group-hover:text-white group-hover:border-[#071B35] transition-colors flex items-center justify-center text-xs shrink-0">
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            {/* Card 2: Normal Wash */}
            <div
              onClick={() => setCurrentView('services')}
              className="bg-white rounded-2xl sm:rounded-3xl border border-[#E7E1D8] overflow-hidden shadow-soft-sm hover:shadow-soft-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/10] bg-slate-100">
                  <div className="w-full h-full overflow-hidden">
                    <img
                      src="/images/services/normal-wash.jpg"
                      alt="Commercial stainless-steel washing machine drum"
                      className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/service-washer-drum.jpg';
                      }}
                    />
                  </div>
                  <div className="absolute -bottom-4 left-3 sm:left-4 w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-[#EDE7DD] shadow-md flex items-center justify-center text-[#071B35] z-10">
                    <Droplets className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                </div>
                <div className="px-3 sm:px-5 pt-6 sm:pt-7 pb-2 sm:pb-3">
                  <h3 className="text-xs sm:text-base font-extrabold text-[#071B35]">Normal Wash</h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1 leading-snug line-clamp-2">
                    Everyday washing for daily wear clothes.
                  </p>
                </div>
              </div>
              <div className="px-3 sm:px-5 pb-3.5 sm:pb-4 pt-1 flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-[#FAF0DB] text-[10px] sm:text-xs font-extrabold text-[#071B35]">
                  From ₹{washStartPrice}
                </span>
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FAF8F4] border border-[#E7E1D8] group-hover:bg-[#071B35] group-hover:text-white group-hover:border-[#071B35] transition-colors flex items-center justify-center text-xs shrink-0">
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            {/* Card 3: Steam Ironing */}
            <div
              onClick={() => setCurrentView('services')}
              className="bg-white rounded-2xl sm:rounded-3xl border border-[#E7E1D8] overflow-hidden shadow-soft-sm hover:shadow-soft-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/10] bg-slate-100">
                  <div className="w-full h-full overflow-hidden">
                    <img
                      src="/images/services/steam-ironing.jpg"
                      alt="Steam ironing crisp dress shirt"
                      className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/service-steam-iron.jpg';
                      }}
                    />
                  </div>
                  <div className="absolute -bottom-4 left-3 sm:left-4 w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-[#EDE7DD] shadow-md flex items-center justify-center text-[#071B35] z-10">
                    <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                </div>
                <div className="px-3 sm:px-5 pt-6 sm:pt-7 pb-2 sm:pb-3">
                  <h3 className="text-xs sm:text-base font-extrabold text-[#071B35]">Steam Ironing</h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1 leading-snug line-clamp-2">
                    Crisp, wrinkle-free clothes with steam care.
                  </p>
                </div>
              </div>
              <div className="px-3 sm:px-5 pb-3.5 sm:pb-4 pt-1 flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-[#FAF0DB] text-[10px] sm:text-xs font-extrabold text-[#071B35]">
                  From ₹{ironStartPrice}
                </span>
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FAF8F4] border border-[#E7E1D8] group-hover:bg-[#071B35] group-hover:text-white group-hover:border-[#071B35] transition-colors flex items-center justify-center text-xs shrink-0">
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            {/* Card 4: Premium Fabric Care */}
            <div
              onClick={() => setCurrentView('services')}
              className="bg-white rounded-2xl sm:rounded-3xl border border-[#E7E1D8] overflow-hidden shadow-soft-sm hover:shadow-soft-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/10] bg-slate-100">
                  <div className="w-full h-full overflow-hidden">
                    <img
                      src="/images/services/premium-fabric-care.jpg"
                      alt="Folded luxury Banarasi silk and zari garments"
                      className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/service-premium-towels.jpg';
                      }}
                    />
                  </div>
                  <div className="absolute -bottom-4 left-3 sm:left-4 w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-[#EDE7DD] shadow-md flex items-center justify-center text-[#071B35] z-10">
                    <Crown className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                </div>
                <div className="px-3 sm:px-5 pt-6 sm:pt-7 pb-2 sm:pb-3">
                  <h3 className="text-xs sm:text-base font-extrabold text-[#071B35]">Premium Fabric Care</h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1 leading-snug line-clamp-2">
                    Special care for silk, wool, linen &amp; designer wear.
                  </p>
                </div>
              </div>
              <div className="px-3 sm:px-5 pb-3.5 sm:pb-4 pt-1 flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-[#FAF0DB] text-[10px] sm:text-xs font-extrabold text-[#071B35]">
                  From ₹{premiumStartPrice}
                </span>
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#FAF8F4] border border-[#E7E1D8] group-hover:bg-[#071B35] group-hover:text-white group-hover:border-[#071B35] transition-colors flex items-center justify-center text-xs shrink-0">
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 5: HOW IT WORKS (Compact Horizontal Stepper)      */}
      {/* ========================================================= */}
      <section id="how-it-works" className="py-3 sm:py-10">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
          <div className="bg-[#FAF3E4]/75 rounded-2xl sm:rounded-3xl border border-[#E7E1D8] p-4 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 sm:mb-6">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <h2 className="text-lg sm:text-2xl font-extrabold text-[#071B35] tracking-tight">
                  How It Works?
                </h2>
                <p className="text-[11px] sm:text-sm text-slate-500">
                  Fresh clothes delivered in 4 simple steps.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCurrentView('booking')}
                className="hidden sm:inline-flex px-5 py-2.5 rounded-full bg-[#071B35] hover:bg-[#102B4C] text-white text-xs font-bold transition-all shadow-xs items-center space-x-2 shrink-0"
              >
                <span>Schedule Pickup</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Single Compact Horizontal Stepper */}
            <div className="grid grid-cols-4 gap-1.5 sm:gap-6">
              {/* Step 1 */}
              <div className="relative text-center flex flex-col items-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full sm:rounded-2xl bg-white border border-[#E7E1D8] shadow-2xs flex items-center justify-center text-[#071B35] mb-1.5 sm:mb-2.5">
                  <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <h4 className="text-[10px] sm:text-sm font-extrabold text-[#071B35] leading-tight">
                  Book a Pickup
                </h4>
                <p className="hidden sm:block text-[11px] text-slate-500 mt-1 max-w-[140px]">
                  Choose items &amp; schedule a pickup.
                </p>
                <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4 text-slate-400 absolute -right-1.5 sm:-right-3 top-3.5 sm:top-4 pointer-events-none" />
              </div>

              {/* Step 2 */}
              <div className="relative text-center flex flex-col items-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full sm:rounded-2xl bg-white border border-[#E7E1D8] shadow-2xs flex items-center justify-center text-[#071B35] mb-1.5 sm:mb-2.5">
                  <Truck className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <h4 className="text-[10px] sm:text-sm font-extrabold text-[#071B35] leading-tight">
                  We Pick Up
                </h4>
                <p className="hidden sm:block text-[11px] text-slate-500 mt-1 max-w-[140px]">
                  From your home or office.
                </p>
                <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4 text-slate-400 absolute -right-1.5 sm:-right-3 top-3.5 sm:top-4 pointer-events-none" />
              </div>

              {/* Step 3 */}
              <div className="relative text-center flex flex-col items-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full sm:rounded-2xl bg-white border border-[#E7E1D8] shadow-2xs flex items-center justify-center text-[#071B35] mb-1.5 sm:mb-2.5">
                  <Droplets className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <h4 className="text-[10px] sm:text-sm font-extrabold text-[#071B35] leading-tight">
                  We Clean &amp; Care
                </h4>
                <p className="hidden sm:block text-[11px] text-slate-500 mt-1 max-w-[140px]">
                  Professional washing &amp; finishing.
                </p>
                <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4 text-slate-400 absolute -right-1.5 sm:-right-3 top-3.5 sm:top-4 pointer-events-none" />
              </div>

              {/* Step 4 */}
              <div className="text-center flex flex-col items-center">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full sm:rounded-2xl bg-white border border-[#E7E1D8] shadow-2xs flex items-center justify-center text-[#071B35] mb-1.5 sm:mb-2.5">
                  <Package className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <h4 className="text-[10px] sm:text-sm font-extrabold text-[#071B35] leading-tight">
                  We Deliver
                </h4>
                <p className="hidden sm:block text-[11px] text-slate-500 mt-1 max-w-[140px]">
                  Fresh, clean clothes on time.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 6: LAUNDRY COST ESTIMATOR (Two-Column Section)    */}
      {/* Mobile: Collapsible Selected Items + Compact Popular Prices */}
      {/* Desktop: 2-Column Estimator + Popular Services Panel      */}
      {/* ========================================================= */}
      <section id="estimator-section" className="py-3 sm:py-8">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-stretch">
            {/* Left Card: Navy & Champagne-Gold Estimator Card */}
            <div className="lg:col-span-7 bg-[#FAF7F2] rounded-[24px] sm:rounded-[28px] border border-[#E7E1D8] shadow-soft-md overflow-hidden flex flex-col justify-between">
              <div>
                {/* Rich Navy & Champagne-Gold Header */}
                <div className="relative bg-gradient-to-br from-[#071B35] via-[#0B2344] to-[#0E2B52] px-4 sm:px-7 pt-4 sm:pt-6 pb-7 sm:pb-10 text-white overflow-hidden">
                  <div className="absolute -top-12 -left-12 w-48 h-48 rounded-full bg-[#EBCB91]/10 blur-2xl pointer-events-none" />
                  <div className="hidden sm:block absolute right-0 top-0 bottom-0 w-44 md:w-56 pointer-events-none">
                    <img
                      src="/images/hero-towels.jpg"
                      alt=""
                      aria-hidden="true"
                      className="w-full h-full object-cover opacity-55"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#0B2344] via-[#0B2344]/75 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#071B35]/70 via-transparent to-[#071B35]/30" />
                  </div>

                  <div className="relative z-10 max-w-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#F3D999] to-[#D4A853] shadow-md ring-2 sm:ring-4 ring-white/10 flex items-center justify-center shrink-0">
                        <Calculator className="w-5 h-5 sm:w-6 sm:h-6 text-[#071B35]" />
                      </div>
                      <div>
                        <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight leading-tight">
                          Laundry <span className="text-[#EBCB91]">Cost Estimator</span>
                        </h2>
                        <p className="text-[11px] sm:text-sm text-slate-300 mt-0.5">
                          Select items, add quantity and get an instant price.
                        </p>
                      </div>
                    </div>

                    {/* Feature Pills (Desktop / Tablet) */}
                    <div className="hidden sm:flex flex-wrap items-center gap-2 mt-4">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-sm text-[11px] font-medium text-slate-100">
                        <Zap className="w-3.5 h-3.5 text-[#EBCB91]" />
                        <span>Quick Estimate</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-sm text-[11px] font-medium text-slate-100">
                        <Gem className="w-3.5 h-3.5 text-[#EBCB91]" />
                        <span>Transparent Pricing</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-sm text-[11px] font-medium text-slate-100">
                        <Truck className="w-3.5 h-3.5 text-[#EBCB91]" />
                        <span>Pickup &amp; Delivery</span>
                      </span>
                    </div>
                  </div>

                  {/* Smooth curved arch transition into warm-white body */}
                  <div className="absolute bottom-0 inset-x-0 h-4 sm:h-5 bg-[#FAF7F2] rounded-t-[20px] sm:rounded-t-[24px]" />
                </div>

                {/* Mobile Collapsible Estimator List (< lg) */}
                <div className="lg:hidden px-3.5 sm:px-6 pt-1 pb-3 space-y-2.5">
                  {mobileEstimatorItems.map((item) => {
                    const count = estimatorCounts[item.id] || 0;
                    return (
                      <div
                        key={item.id}
                        className={`p-2.5 rounded-2xl border bg-white transition-all flex items-center justify-between gap-2.5 ${
                          count > 0
                            ? 'border-[#071B35]/30 ring-1 ring-[#EBCB91]/70 shadow-2xs'
                            : 'border-[#EAE3D7]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-11 h-11 rounded-xl bg-[#F8F6F2] border border-[#F0EAE0] overflow-hidden shrink-0">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-cover object-center"
                              loading="lazy"
                            />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-[#071B35] truncate">{item.name}</h4>
                            <p className="text-sm font-extrabold text-[#071B35] leading-tight">
                              ₹{item.price}
                            </p>
                          </div>
                        </div>

                        {/* Touch-friendly 44px Stepper Controls */}
                        <div className="inline-flex items-center bg-[#FAF8F4] border border-[#E2DDD5] rounded-full p-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateEstimatorCount(item.id, -1)}
                            className="w-11 h-11 rounded-full flex items-center justify-center text-[#071B35] hover:bg-white active:scale-95 transition-all"
                            aria-label={`Decrease ${item.name}`}
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="min-w-[24px] text-center text-sm font-extrabold text-[#071B35]">
                            {count}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateEstimatorCount(item.id, 1)}
                            className="w-11 h-11 rounded-full bg-[#071B35] hover:bg-[#102B4C] text-white active:scale-95 flex items-center justify-center transition-all shadow-2xs"
                            aria-label={`Increase ${item.name}`}
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setShowAllEstimatorItems((prev) => !prev)}
                    className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-dashed border-[#D5CCB9] bg-white/70 hover:bg-white text-xs font-bold text-[#071B35] flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {showAllEstimatorItems ? (
                      <>
                        <ChevronUp className="w-4 h-4 text-[#9E7932]" />
                        <span>Show Selected Items Only</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 text-[#9E7932]" />
                        <span>
                          Add More Items ({estimatorItems.length - mobileEstimatorItems.length} more)
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {/* Desktop Grid of 6 Visual Garment Cards (lg+) */}
                <div className="hidden lg:block px-7 pt-1 pb-6">
                  <div className="grid grid-cols-3 gap-3.5">
                    {estimatorItems.map((item) => {
                      const count = estimatorCounts[item.id] || 0;
                      return (
                        <div
                          key={item.id}
                          className={`p-3 rounded-2xl border bg-white transition-all flex items-center gap-3 ${
                            count > 0
                              ? 'border-[#071B35]/35 ring-1 ring-[#EBCB91]/80 shadow-soft-sm'
                              : 'border-[#EAE3D7] hover:border-[#D7CDBE] shadow-2xs'
                          }`}
                        >
                          <div className="w-16 h-16 rounded-xl bg-[#F8F6F2] border border-[#F0EAE0] overflow-hidden shrink-0 flex items-center justify-center">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-cover object-center"
                              loading="lazy"
                            />
                          </div>

                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                              <h4 className="text-sm font-bold text-[#071B35] truncate">
                                {item.name}
                              </h4>
                              <p className="text-base font-extrabold text-[#071B35] leading-tight mt-0.5">
                                ₹{item.price}
                              </p>
                            </div>

                            <div className="mt-2 inline-flex items-center justify-between self-start bg-[#FAF8F4] border border-[#E2DDD5] rounded-full p-0.5 gap-1">
                              <button
                                type="button"
                                onClick={() => updateEstimatorCount(item.id, -1)}
                                className="w-7 h-7 rounded-full flex items-center justify-center text-[#071B35] hover:bg-white hover:text-rose-600 active:scale-95 transition-all"
                                aria-label={`Decrease ${item.name}`}
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="min-w-[20px] text-center text-sm font-extrabold text-[#071B35]">
                                {count}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateEstimatorCount(item.id, 1)}
                                className="w-7 h-7 rounded-full bg-[#071B35] hover:bg-[#102B4C] text-white active:scale-95 flex items-center justify-center transition-all shadow-2xs"
                                aria-label={`Increase ${item.name}`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom Summary Bar */}
              <div className="px-4 sm:px-7 py-3.5 sm:py-5 bg-[#F5EFE5]/65 border-t border-[#E7E1D8] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 sm:gap-3.5">
                  <div className="hidden sm:flex w-12 h-12 rounded-2xl bg-white border border-[#E7E1D8] shadow-2xs items-center justify-center shrink-0">
                    <ShoppingBasket className="w-6 h-6 text-[#9E7932]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="text-[10px] sm:text-[11px] uppercase tracking-wider font-bold text-slate-500">
                        Estimated Total
                      </p>
                      {totalEstimatedItems > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#071B35]/10 text-[#071B35]">
                          {totalEstimatedItems}
                        </span>
                      )}
                    </div>
                    <p className="text-xl sm:text-3xl font-black text-[#071B35] leading-none mt-0.5 sm:mt-1">
                      ₹{totalEstimatedPrice}
                    </p>
                  </div>
                </div>

                <div className="hidden sm:block h-10 w-px bg-[#DFD7C8]" />

                <button
                  type="button"
                  onClick={handleProceedFromEstimator}
                  className="min-h-[44px] px-5 sm:px-7 py-2.5 sm:py-3.5 rounded-full bg-gradient-to-r from-[#F3D89B] via-[#EBCB91] to-[#DFB96E] hover:from-[#ECCD88] hover:to-[#D5AC5C] text-[#071B35] text-xs sm:text-sm font-extrabold transition-all shadow-md hover:shadow-lg active:scale-[0.99] flex items-center justify-center gap-2 shrink-0"
                >
                  <Calendar className="hidden sm:block w-4 h-4 text-[#071B35]" />
                  <span>Continue to Book</span>
                  <ArrowRight className="w-4 h-4 text-[#071B35]" />
                </button>
              </div>
            </div>

            {/* Right Card: Popular Services & Starting Prices Panel */}
            <div className="lg:col-span-5 bg-[#FCFBF8] rounded-[24px] sm:rounded-[28px] border border-[#E7E1D8] shadow-soft-md overflow-hidden flex flex-col justify-between">
              <div>
                {/* Header with Subtle Washer Accent */}
                <div className="relative px-4 sm:px-7 pt-4 sm:pt-6 pb-3 sm:pb-5 overflow-hidden">
                  <div className="hidden sm:block absolute right-0 top-0 w-36 h-32 pointer-events-none">
                    <img
                      src="/images/service-washer-drum.jpg"
                      alt=""
                      aria-hidden="true"
                      className="w-full h-full object-cover opacity-35"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#FCFBF8] via-[#FCFBF8]/65 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#FCFBF8] via-transparent to-transparent" />
                  </div>

                  <div className="relative z-10 flex items-center justify-between gap-2 sm:block">
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full bg-gradient-to-r from-[#B89246] to-[#9E7932] text-white text-[10px] sm:text-xs font-bold shadow-2xs">
                        <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
                        <span>Popular Prices</span>
                      </span>
                      <h3 className="text-base sm:text-2xl font-extrabold text-[#071B35] tracking-tight mt-2 sm:mt-3">
                        Services &amp; Starting Prices
                      </h3>
                      <p className="hidden sm:block text-sm text-slate-500 mt-1">
                        Transparent, verified pricing with zero hidden charges.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Item-Wise Starting Prices */}
                <div className="px-4 sm:px-7 pb-4 sm:pb-5 space-y-2 sm:space-y-2.5">
                  <div className="flex items-center justify-between gap-2.5 p-2.5 sm:p-3.5 rounded-2xl bg-white border border-[#EDE7DD] hover:border-[#D9CEBC] shadow-2xs transition-all">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#FAF3E4] border border-[#EFE2C6] flex items-center justify-center shrink-0 text-[#8C6B2D]">
                        <Shirt className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-[#071B35] truncate">
                          Dry Cleaning (Shirt / Pant)
                        </h4>
                        <p className="hidden sm:block text-xs text-slate-500 truncate">
                          Starch finish &amp; hanger pack
                        </p>
                      </div>
                    </div>
                    <span className="bg-[#071B35] text-white text-[11px] sm:text-xs font-bold px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full whitespace-nowrap shrink-0 shadow-2xs">
                      From ₹50
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2.5 p-2.5 sm:p-3.5 rounded-2xl bg-white border border-[#EDE7DD] hover:border-[#D9CEBC] shadow-2xs transition-all">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#FAF3E4] border border-[#EFE2C6] flex items-center justify-center shrink-0 text-[#8C6B2D]">
                        <Crown className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-[#071B35] truncate">
                          Executive Suit / Blazer
                        </h4>
                        <p className="hidden sm:block text-xs text-slate-500 truncate">
                          Form-fitted lapel steaming
                        </p>
                      </div>
                    </div>
                    <span className="bg-[#071B35] text-white text-[11px] sm:text-xs font-bold px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full whitespace-nowrap shrink-0 shadow-2xs">
                      From ₹150
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2.5 p-2.5 sm:p-3.5 rounded-2xl bg-white border border-[#EDE7DD] hover:border-[#D9CEBC] shadow-2xs transition-all">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#FAF3E4] border border-[#EFE2C6] flex items-center justify-center shrink-0 text-[#8C6B2D]">
                        <Gem className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-[#071B35] truncate">
                          Banarasi Saree Roll Press
                        </h4>
                        <p className="hidden sm:block text-xs text-slate-500 truncate">
                          Zero-heat roll polish &amp; zari shine
                        </p>
                      </div>
                    </div>
                    <span className="bg-[#071B35] text-white text-[11px] sm:text-xs font-bold px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full whitespace-nowrap shrink-0 shadow-2xs">
                      From ₹50
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2.5 p-2.5 sm:p-3.5 rounded-2xl bg-white border border-[#EDE7DD] hover:border-[#D9CEBC] shadow-2xs transition-all">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#FAF3E4] border border-[#EFE2C6] flex items-center justify-center shrink-0 text-[#8C6B2D]">
                        <Layers className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-[#071B35] truncate">
                          Heavy Blankets &amp; Quilts
                        </h4>
                        <p className="hidden sm:block text-xs text-slate-500 truncate">
                          Ozone sanitized &amp; vacuum packed
                        </p>
                      </div>
                    </div>
                    <span className="bg-[#071B35] text-white text-[11px] sm:text-xs font-bold px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full whitespace-nowrap shrink-0 shadow-2xs">
                      From ₹120
                    </span>
                  </div>

                  <div className="hidden sm:flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white border border-[#EDE7DD] hover:border-[#D9CEBC] shadow-2xs transition-all">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-[#FAF3E4] border border-[#EFE2C6] flex items-center justify-center shrink-0 text-[#8C6B2D]">
                        <Droplets className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-[#071B35] truncate">
                          Everyday Wash &amp; Fold
                        </h4>
                        <p className="text-xs text-slate-500 truncate">
                          Hygienic enzyme wash by weight
                        </p>
                      </div>
                    </div>
                    <span className="bg-[#071B35] text-white text-xs font-bold px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0 shadow-2xs">
                      ₹35 / Kg
                    </span>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="px-4 sm:px-7 py-3 sm:py-4 bg-[#F5EFE5]/65 border-t border-[#E7E1D8] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentView('services')}
                  className="min-h-[44px] px-4 py-2 rounded-full bg-[#FBF1DC] hover:bg-[#F5E4BE] border border-[#EBCB91]/70 text-[#071B35] text-xs font-bold transition-all flex items-center gap-2 shadow-2xs"
                >
                  <Tag className="w-3.5 h-3.5 text-[#9E7932]" />
                  <span>View Full Price List</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-medium text-slate-500">
                  <MapPin className="w-3.5 h-3.5 text-[#9E7932]" />
                  <span>Rewa Local Rates</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 7: BEFORE AND AFTER TRANSFORMATION                */}
      {/* ========================================================= */}
      <section className="py-3 sm:py-10">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#E7E1D8] shadow-soft-sm p-4 sm:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12 items-center">
              {/* Left Column: Heading & Copy on Mobile Left/Top, Right on Desktop */}
              <div className="lg:col-span-5 lg:order-2 space-y-2.5 sm:space-y-4">
                <div className="hidden sm:flex items-center space-x-2 text-xs font-bold text-[#C59B48] uppercase tracking-wider">
                  <span>TRANSFORMATION</span>
                  <span className="w-8 h-[1px] bg-[#C59B48]"></span>
                </div>

                <h2 className="text-xl sm:text-4xl font-extrabold text-[#071B35] tracking-tight leading-tight">
                  From Stains <span className="text-[#C59B48]">to Spotless</span>
                </h2>

                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
                  See the real difference with our professional cleaning. Gentle eco-detergents &amp; steam technology safely remove stubborn marks.
                </p>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setCurrentView('booking')}
                    className="min-h-[44px] px-5 sm:px-6 py-2.5 sm:py-3 rounded-full bg-[#071B35] hover:bg-[#102B4C] text-white text-xs sm:text-sm font-bold transition-all shadow-xs inline-flex items-center space-x-2"
                  >
                    <span>View Results</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Draggable Slider */}
              <div className="lg:col-span-7 lg:order-1">
                <div
                  ref={sliderRef}
                  onMouseDown={() => setIsDraggingSlider(true)}
                  onMouseUp={() => setIsDraggingSlider(false)}
                  onMouseLeave={() => setIsDraggingSlider(false)}
                  onMouseMove={handleMouseMove}
                  onTouchMove={handleTouchMove}
                  className="relative rounded-2xl overflow-hidden aspect-[16/10] bg-slate-100 cursor-ew-resize select-none border border-slate-200 shadow-sm"
                >
                  {/* Clean Shirt Base */}
                  <img
                    src="/images/after-shirt-half.jpg"
                    alt="Spotless clean garment after treatment"
                    className="w-full h-full object-cover object-center"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/before-after-shirt.jpg';
                    }}
                  />

                  {/* Stained Shirt Clipped Overlay */}
                  <div
                    className="absolute inset-y-0 left-0 overflow-hidden"
                    style={{ width: `${sliderPosition}%` }}
                  >
                    <img
                      src="/images/before-shirt-half.jpg"
                      alt="Garment with stubborn stains before wash"
                      className="h-full object-cover object-center max-w-none"
                      style={{
                        width: sliderRef.current?.getBoundingClientRect().width || '100%',
                      }}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/before-after-shirt.jpg';
                      }}
                    />
                  </div>

                  {/* Before Badge */}
                  <div className="absolute bottom-2.5 left-2.5 bg-black/80 text-white text-[10px] font-bold px-2.5 py-1 rounded-full pointer-events-none">
                    Before
                  </div>

                  {/* After Badge */}
                  <div className="absolute bottom-2.5 right-2.5 bg-[#071B35]/90 text-white text-[10px] font-bold px-2.5 py-1 rounded-full pointer-events-none">
                    After
                  </div>

                  {/* Divider Handle */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.5)] flex items-center justify-center pointer-events-none"
                    style={{ left: `${sliderPosition}%` }}
                  >
                    <div className="w-8 h-8 rounded-full bg-white text-[#071B35] shadow-md flex items-center justify-center text-xs font-bold border border-slate-200">
                      ⟷
                    </div>
                  </div>
                </div>

                <p className="hidden sm:block text-[11px] text-slate-400 text-center mt-2.5">
                  Drag the slider handle to inspect fabric transformation
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 8 & 9: COMBINED FACILITY + WHY CHOOSE US          */}
      {/* ========================================================= */}
      <section id="facility" className="py-3 sm:py-10">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-stretch">
            {/* Compact Facility Card */}
            <div className="lg:col-span-6 bg-white rounded-2xl sm:rounded-3xl border border-[#E7E1D8] shadow-soft-sm p-4 sm:p-6 flex flex-col justify-between gap-4">
              {/* Mobile Compact Horizontal Layout */}
              <div className="flex sm:hidden items-center gap-3.5">
                <div className="w-28 aspect-[4/3] rounded-xl overflow-hidden border border-[#E7E1D8] bg-slate-100 shrink-0">
                  <img
                    src="/images/facility-washers.jpg"
                    alt="Row of professional industrial washing machines"
                    className="w-full h-full object-cover object-center"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/industrial-washer.jpg';
                    }}
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <h2 className="text-base font-extrabold text-[#071B35] leading-tight">
                    Modern Facility. Superior Care.
                  </h2>
                  <p className="text-[11px] text-slate-500 leading-snug line-clamp-2">
                    Advanced machines, hygienic processing and trained staff.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowFacilityModal(true)}
                    className="min-h-[44px] px-4 py-2 rounded-full bg-[#071B35] hover:bg-[#102B4C] text-white text-xs font-bold transition-all shadow-xs inline-flex items-center space-x-1.5"
                  >
                    <span>View Facility</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Desktop / Tablet Facility Showcase */}
              <div className="hidden sm:flex flex-col justify-between h-full gap-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center space-x-2 text-xs font-bold text-[#C59B48] uppercase tracking-wider">
                      <span>OUR FACILITY</span>
                      <span className="w-8 h-[1px] bg-[#C59B48]"></span>
                    </div>
                    <h2 className="text-2xl font-extrabold text-[#071B35] tracking-tight">
                      Modern Facility. Superior Care.
                    </h2>
                    <p className="text-xs text-slate-500 leading-relaxed max-w-md">
                      Equipped with advanced machines, hygienic processing and trained staff for the best fabric care.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowFacilityModal(true)}
                    className="px-4 py-2.5 rounded-full bg-[#071B35] hover:bg-[#102B4C] text-white text-xs font-bold transition-all shadow-xs flex items-center space-x-1.5 shrink-0"
                  >
                    <span>View Facility</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl overflow-hidden border border-[#E7E1D8] aspect-[16/10] bg-slate-100 shadow-2xs group">
                    <img
                      src="/images/facility-washers.jpg"
                      alt="Row of professional industrial washing machines"
                      className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/industrial-washer.jpg';
                      }}
                    />
                  </div>
                  <div className="rounded-xl overflow-hidden border border-[#E7E1D8] aspect-[16/10] bg-slate-100 shadow-2xs group">
                    <img
                      src="/images/facility-roller-press.jpg"
                      alt="Industrial laundry processing equipment and roller press"
                      className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/laundry-processing.png';
                      }}
                    />
                  </div>
                  <div className="rounded-xl overflow-hidden border border-[#E7E1D8] aspect-[16/10] bg-slate-100 shadow-2xs group">
                    <img
                      src="/images/facility-ironing-tech.jpg"
                      alt="Garment steam ironing and finishing by expert technician"
                      className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/steam-press.jpg';
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Compact Why Choose Us? Card */}
            <div className="lg:col-span-6 bg-white rounded-2xl sm:rounded-3xl border border-[#E7E1D8] shadow-soft-sm p-4 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center space-x-2 text-[#071B35] font-extrabold text-base sm:text-xl mb-3 sm:mb-4">
                  <Award className="w-5 h-5 text-[#C59B48]" />
                  <span>Why Choose Us?</span>
                </div>

                <div className="grid grid-cols-4 gap-2 sm:gap-3">
                  <div className="p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-[#FAF8F4] border border-[#E7E1D8] text-center flex flex-col items-center">
                    <Droplets className="w-4 h-4 sm:w-5 sm:h-5 text-[#071B35] mb-1.5" />
                    <h5 className="text-[10px] sm:text-[11px] font-extrabold text-[#071B35] leading-tight">
                      Advanced Machines
                    </h5>
                  </div>

                  <div className="p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-[#FAF8F4] border border-[#E7E1D8] text-center flex flex-col items-center">
                    <Leaf className="w-4 h-4 sm:w-5 sm:h-5 text-[#071B35] mb-1.5" />
                    <h5 className="text-[10px] sm:text-[11px] font-extrabold text-[#071B35] leading-tight">
                      Eco-Friendly Cleaning
                    </h5>
                  </div>

                  <div className="p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-[#FAF8F4] border border-[#E7E1D8] text-center flex flex-col items-center">
                    <Users className="w-4 h-4 sm:w-5 sm:h-5 text-[#071B35] mb-1.5" />
                    <h5 className="text-[10px] sm:text-[11px] font-extrabold text-[#071B35] leading-tight">
                      Expert Team
                    </h5>
                  </div>

                  <div className="p-2 sm:p-3 rounded-xl sm:rounded-2xl bg-[#FAF8F4] border border-[#E7E1D8] text-center flex flex-col items-center">
                    <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-[#071B35] mb-1.5" />
                    <h5 className="text-[10px] sm:text-[11px] font-extrabold text-[#071B35] leading-tight">
                      Fabric-Safe &amp; Hygienic
                    </h5>
                  </div>
                </div>
              </div>

              <p className="hidden sm:block text-[11px] text-slate-400 mt-4">
                Verified fabric care protocols with 100% RO softened water and gentle temperature controls.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 10: SWIPEABLE TESTIMONIALS CAROUSEL               */}
      {/* ========================================================= */}
      <section className="py-3 sm:py-6">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
          <div
            onTouchStart={handleTestimonialTouchStart}
            onTouchEnd={handleTestimonialTouchEnd}
            className="bg-white rounded-2xl sm:rounded-3xl border border-[#E7E1D8] shadow-soft-sm p-4 sm:p-6 select-none"
          >
            <div className="flex items-center justify-between gap-3">
              {/* Previous Button (44px touch target) */}
              <button
                type="button"
                onClick={prevTestimonial}
                className="w-11 h-11 rounded-full border border-slate-200 hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-600 transition-all shrink-0"
                aria-label="Previous review"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              {/* Active Review Content */}
              <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 px-1">
                <div className="flex items-center gap-3 shrink-0">
                  <img
                    src={testimonials[activeTestimonialIdx].avatar}
                    alt={testimonials[activeTestimonialIdx].name}
                    className="w-12 h-12 rounded-full object-cover object-center border border-[#E7E1D8] shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/logo-icon.png';
                    }}
                  />
                  <div className="sm:hidden min-w-0">
                    <div className="flex text-amber-400 space-x-0.5 mb-0.5">
                      {[...Array(testimonials[activeTestimonialIdx].rating)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                      ))}
                    </div>
                    <h4 className="text-xs font-bold text-[#071B35] truncate">
                      {testimonials[activeTestimonialIdx].name}
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      {testimonials[activeTestimonialIdx].city}
                    </p>
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="hidden sm:flex text-amber-400 space-x-1 mb-1">
                    {[...Array(testimonials[activeTestimonialIdx].rating)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-slate-700 text-xs sm:text-sm leading-relaxed italic">
                    {testimonials[activeTestimonialIdx].text}
                  </p>
                  <p className="hidden sm:block text-xs font-bold text-[#071B35] mt-1.5">
                    {testimonials[activeTestimonialIdx].name}{' '}
                    <span className="font-normal text-slate-400">
                      • {testimonials[activeTestimonialIdx].city}
                    </span>
                  </p>
                </div>
              </div>

              {/* Next Button (44px touch target) */}
              <button
                type="button"
                onClick={nextTestimonial}
                className="w-11 h-11 rounded-full border border-slate-200 hover:bg-slate-100 active:scale-95 flex items-center justify-center text-slate-600 transition-all shrink-0"
                aria-label="Next review"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Pagination Dots */}
            <div className="flex items-center justify-center gap-1.5 mt-3">
              {testimonials.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveTestimonialIdx(idx)}
                  aria-label={`View testimonial ${idx + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === activeTestimonialIdx
                      ? 'w-5 bg-[#071B35]'
                      : 'w-2 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 11: PICKUP AND DELIVERY BANNER                    */}
      {/* ========================================================= */}
      <section className="py-3 sm:py-8">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
          <div className="bg-[#071B35] rounded-2xl sm:rounded-3xl p-4 sm:p-9 shadow-soft-md text-white relative overflow-hidden">
            {/* Subtle Washing Machine Drum Watermark */}
            <div className="absolute -right-8 -bottom-8 w-48 h-48 rounded-full border-8 border-white/5 pointer-events-none flex items-center justify-center">
              <div className="w-32 h-32 rounded-full border-4 border-white/5"></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-center relative z-10">
              {/* Left: White Delivery Van with Logo */}
              <div className="lg:col-span-4 flex items-center justify-center">
                <img
                  src="/images/delivery-van-lounge.png"
                  alt="The Laundry Lounge doorstep pickup van"
                  className="max-h-20 sm:max-h-28 object-contain drop-shadow-xl"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/logo-icon.png';
                  }}
                />
              </div>

              {/* Center & Right: Copy & Availability Input */}
              <div className="lg:col-span-8 space-y-2.5 sm:space-y-3">
                <div>
                  <h3 className="text-lg sm:text-3xl font-extrabold text-white tracking-tight">
                    Schedule a Pickup Today!
                  </h3>
                  <p className="text-slate-300 text-xs sm:text-sm mt-0.5">
                    Get your laundry picked up from your home or office.
                  </p>
                </div>

                <form onSubmit={handleCheckArea} className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <div className="relative flex-1">
                    <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={areaInput}
                      onChange={(e) => setAreaInput(e.target.value)}
                      placeholder="Enter your area / pincode"
                      className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-full bg-white text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#EBCB91]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#EBCB91] hover:bg-[#dfbd7f] text-[#071B35] text-xs sm:text-sm font-bold transition-all shadow-sm flex items-center justify-center space-x-1.5 shrink-0"
                  >
                    <span>Check Availability</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                {checkStatus.tested && (
                  <div
                    className={`text-xs font-semibold px-3 py-2 rounded-xl ${
                      checkStatus.available
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-200 border border-amber-500/30'
                    }`}
                  >
                    {checkStatus.message}
                    {checkStatus.available && (
                      <button
                        type="button"
                        onClick={() => setCurrentView('booking')}
                        className="ml-2 underline font-bold text-white hover:text-[#EBCB91]"
                      >
                        Proceed to Booking ➔
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 12: FAQ ACCORDION & 2 BRANCHES                    */}
      {/* ========================================================= */}
      <section id="faq" className="py-5 sm:py-12">
        <div className="max-w-4xl mx-auto px-3.5 sm:px-6 lg:px-8">
          <div className="text-center space-y-1 sm:space-y-2 mb-4 sm:mb-8">
            <div className="flex items-center justify-center space-x-2 text-[11px] sm:text-xs font-bold text-[#C59B48] uppercase tracking-wider">
              <span>FAQ</span>
              <span className="w-8 h-[1px] bg-[#C59B48]"></span>
            </div>
            <h2 className="text-xl sm:text-3xl font-extrabold text-[#071B35] tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-2.5 sm:space-y-3">
            {localFaqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden transition-all shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(idx)}
                    className="w-full min-h-[44px] px-4 sm:px-5 py-3 sm:py-4 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-bold text-[#071B35] hover:bg-slate-50 transition-colors"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-3.5 sm:pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-2.5 sm:pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* 2 Flagship Branches Info Box */}
          <div className="mt-5 sm:mt-10 bg-white rounded-2xl border border-[#E7E1D8] p-4 sm:p-6 shadow-2xs">
            <div className="flex items-center space-x-2 font-bold text-xs sm:text-sm text-[#071B35] mb-3">
              <MapPin className="w-4 h-4 text-[#C59B48]" />
              <span>Our 2 Retail Flagship Branches in Rewa:</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 text-xs">
              <div className="p-3 sm:p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E1D8]">
                <p className="font-extrabold text-[#071B35]">Branch 1: The Laundry Lounge (Arun Nagar)</p>
                <p className="text-slate-600 mt-1">
                  Near Gayatri School, In Front of Apna Super Bazar, Arun Nagar, Rewa (M.P.)
                </p>
                <a href="tel:9893733683" className="text-[#071B35] font-bold mt-2 inline-flex items-center min-h-[44px] sm:min-h-0 hover:underline">
                  📞 98937 33683
                </a>
              </div>

              <div className="p-3 sm:p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E1D8]">
                <p className="font-extrabold text-[#071B35]">Branch 2: Hari Om Laundry (Ring Road)</p>
                <p className="text-slate-600 mt-1">
                  Behind Hotel The Vijay Villas, Gadariya Ring Road, Rewa (M.P.)
                </p>
                <a href="tel:9329838804" className="text-[#071B35] font-bold mt-2 inline-flex items-center min-h-[44px] sm:min-h-0 hover:underline">
                  📞 93298 38804
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Facility Details Modal */}
      {showFacilityModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowFacilityModal(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-800 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="space-y-4 pt-1">
              <h3 className="text-xl font-bold text-[#071B35]">
                Our Central Processing Plant in Rewa
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                The Laundry Lounge is equipped with heavy-duty commercial rotary washers, high-speed centrifugal hydro-extractors, and industrial roller press lines. All washing cycles utilize mineral-softened reverse osmosis water and biodegradable fabric-safe detergents.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <img src="/images/industrial-washer.jpg" alt="Washer" className="rounded-xl object-cover h-32 w-full" />
                <img src="/images/steam-press.jpg" alt="Press" className="rounded-xl object-cover h-32 w-full" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Virtual Washer Simulator Modal */}
      {showSimulatorModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowSimulatorModal(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-800 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="pt-2">
              <h3 className="text-xl font-bold text-[#071B35] mb-1">
                Virtual Commercial Washer Simulator
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Experience our multi-stage hygienic wash cycle simulation.
              </p>
              <WashingMachineSimulator />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
