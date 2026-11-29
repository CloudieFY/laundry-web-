import React, { useState, useRef } from 'react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { WashingMachineSimulator } from '../components/WashingMachineSimulator';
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
    { id: 'shirt', name: 'Shirt', price: 50, icon: '👔', serviceId: 'dc-shirt' },
    { id: 'pant', name: 'Pant', price: 60, icon: '👖', serviceId: 'dc-pant' },
    { id: 'tshirt', name: 'T-Shirt', price: 40, icon: '👕', serviceId: 'dc-tshirt' },
    { id: 'jacket', name: 'Jacket', price: 150, icon: '🧥', serviceId: 'dc-blazer' },
    { id: 'kurta', name: 'Kurta', price: 80, icon: '👘', serviceId: 'dc-kurta' },
    { id: 'bedsheet', name: 'Bedsheet', price: 100, icon: '🛏️', serviceId: 'dc-bedsheet' },
  ];

  const updateEstimatorCount = (id: string, delta: number) => {
    setEstimatorCounts((prev) => {
      const current = prev[id] || 0;
      const next = Math.max(0, current + delta);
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
          image: '/images/catalog/shirt.jpg',
          active: true,
          featured: true,
        };
        addToCart(foundService as any, count);
        addedAny = true;
      }
    });

    if (addedAny) {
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
    if (serviceable || clean.includes('486') || clean.toLowerCase().includes('rewa') || clean.toLowerCase().includes('nagar')) {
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

  const prevTestimonial = () => {
    setActiveTestimonialIdx((prev) => (prev === 0 ? testimonials.length - 1 : prev - 1));
  };

  const nextTestimonial = () => {
    setActiveTestimonialIdx((prev) => (prev === testimonials.length - 1 ? 0 : prev + 1));
  };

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
      {/* SECTION 3: PREMIUM HERO SECTION (Dark Navy Split Layout) */}
      {/* ========================================================= */}
      <section
        id="hero"
        className="relative bg-gradient-to-br from-[#071B35] via-[#092140] to-[#0A264A] text-white pt-10 sm:pt-14 pb-16 sm:pb-20 overflow-hidden"
      >
        {/* Subtle Background Glow Effect */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#EBCB91]/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Content Column */}
            <div className="lg:col-span-6 space-y-6">
              {/* Small Label with Horizontal Line */}
              <div className="flex items-center space-x-3 text-xs tracking-wider uppercase font-semibold text-slate-300">
                <span>LAUNDRY &amp; DRY CLEANING IN REWA</span>
                <span className="w-12 h-[1px] bg-white/40"></span>
              </div>

              {/* Main Headline */}
              <h1 className="text-4xl sm:text-5xl lg:text-[3.6rem] font-extrabold text-white tracking-tight leading-[1.12]">
                Professional <br />
                Fabric Care for <br />
                <span className="text-[#EBCB91] drop-shadow-sm">Every Garment</span>
              </h1>

              {/* Description Subtitle */}
              <p className="text-slate-300 text-sm sm:text-base max-w-lg leading-relaxed">
                Premium laundry, dry cleaning, steam ironing and special fabric care with advanced machines, expert handling and hassle-free pickup &amp; delivery.
              </p>

              {/* Dual CTA Buttons */}
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  onClick={() => setCurrentView('booking')}
                  className="px-6 sm:px-7 py-3 sm:py-3.5 rounded-full bg-[#EBCB91] hover:bg-[#dfbd7f] text-[#071B35] text-xs sm:text-sm font-bold transition-all shadow-md flex items-center space-x-2 group"
                >
                  <Shirt className="w-4 h-4 text-[#071B35] group-hover:rotate-12 transition-transform" />
                  <span>Book a Pickup</span>
                  <ArrowRight className="w-4 h-4 text-[#071B35]" />
                </button>

                <button
                  onClick={() => {
                    const el = document.getElementById('service-cards');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-6 sm:px-7 py-3 sm:py-3.5 rounded-full border border-white/30 hover:bg-white/10 text-white text-xs sm:text-sm font-semibold transition-all flex items-center space-x-2"
                >
                  <span>Explore Services</span>
                  <ArrowRight className="w-4 h-4 text-slate-300" />
                </button>
              </div>
            </div>

            {/* Right Side: Luxury Folded Towels & Trust Indicator Cards */}
            <div className="lg:col-span-6 relative flex flex-col sm:flex-row items-center gap-4">
              {/* Photo Card with Hanging Tag */}
              <div className="relative flex-1 rounded-3xl overflow-hidden shadow-2xl border border-white/10 aspect-[4/3] sm:aspect-[4/3] bg-slate-900 group">
                <img
                  src="/images/hero-luxury-towels.jpg"
                  alt="Neatly folded clean towels and garments at The Laundry Lounge"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/images/hero-towels.jpg';
                  }}
                />

                {/* Hanging Boutique Tag with Logo */}
                <div className="absolute top-1/2 right-6 -translate-y-1/2 bg-[#101B2E] text-white px-3.5 py-3 rounded-xl border border-white/20 shadow-xl text-center pointer-events-none transform rotate-[-3deg] animate-in fade-in">
                  <div className="w-2 h-2 rounded-full bg-slate-400 mx-auto mb-1 border border-white"></div>
                  <div className="w-5 h-5 mx-auto mb-1 rounded bg-white p-0.5">
                    <img src="/logo-icon.png" alt="Lounge" className="w-full h-full object-contain" />
                  </div>
                  <p className="text-[9px] font-bold tracking-tight text-white leading-tight">
                    The Laundry
                  </p>
                  <p className="text-[9px] font-bold tracking-tight text-[#EBCB91] leading-tight">
                    Lounge®
                  </p>
                </div>
              </div>

              {/* 4 Compact Trust Indicators Stacked on Right */}
              <div className="flex flex-row sm:flex-col gap-2.5 w-full sm:w-48 shrink-0">
                <div className="flex-1 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-2.5 sm:p-3 flex items-center space-x-2.5 text-white shadow-xs">
                  <div className="w-7 h-7 rounded-full bg-[#EBCB91]/20 flex items-center justify-center shrink-0 text-[#EBCB91]">
                    <Leaf className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[11px] font-bold leading-tight">Hygienic Cleaning</span>
                </div>

                <div className="flex-1 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-2.5 sm:p-3 flex items-center space-x-2.5 text-white shadow-xs">
                  <div className="w-7 h-7 rounded-full bg-[#EBCB91]/20 flex items-center justify-center shrink-0 text-[#EBCB91]">
                    <Gem className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[11px] font-bold leading-tight">Fabric-Safe Process</span>
                </div>

                <div className="flex-1 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-2.5 sm:p-3 flex items-center space-x-2.5 text-white shadow-xs">
                  <div className="w-7 h-7 rounded-full bg-[#EBCB91]/20 flex items-center justify-center shrink-0 text-[#EBCB91]">
                    <Clock className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[11px] font-bold leading-tight">On-Time Delivery</span>
                </div>

                <div className="flex-1 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-2.5 sm:p-3 flex items-center space-x-2.5 text-white shadow-xs">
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

      {/* ========================================================= */}
      {/* SECTION 4: 4 SERVICE CARDS (Directly Below Hero)         */}
      {/* ========================================================= */}
      <section id="service-cards" className="py-8 sm:py-12 -mt-4 relative z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Card 1: Dry Cleaning */}
            <div
              onClick={() => setCurrentView('services')}
              className="bg-white rounded-3xl border border-[#E7E1D8] overflow-hidden shadow-soft-sm hover:shadow-soft-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                  <img
                    src="/images/service-dryclean-shirt.jpg"
                    alt="Dry Cleaning pressed shirt"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/catalog/shirt.jpg';
                    }}
                  />
                  <div className="absolute bottom-3 left-3 w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center text-[#071B35]">
                    <Shirt className="w-4 h-4" />
                  </div>
                </div>
                <div className="p-4 sm:p-5">
                  <h3 className="text-base font-extrabold text-[#071B35]">Dry Cleaning</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Gentle care for delicate and premium fabrics.
                  </p>
                </div>
              </div>
              <div className="px-5 pb-4 flex justify-end">
                <div className="w-7 h-7 rounded-full bg-slate-100 group-hover:bg-[#071B35] group-hover:text-white transition-colors flex items-center justify-center text-xs">
                  ➔
                </div>
              </div>
            </div>

            {/* Card 2: Normal Wash */}
            <div
              onClick={() => setCurrentView('services')}
              className="bg-white rounded-3xl border border-[#E7E1D8] overflow-hidden shadow-soft-sm hover:shadow-soft-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                  <img
                    src="/images/service-washer-drum.jpg"
                    alt="Normal Wash in industrial machine drum"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/industrial-washer.jpg';
                    }}
                  />
                  <div className="absolute bottom-3 left-3 w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center text-[#071B35]">
                    <Droplets className="w-4 h-4" />
                  </div>
                </div>
                <div className="p-4 sm:p-5">
                  <h3 className="text-base font-extrabold text-[#071B35]">Normal Wash</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Everyday washing for daily wear clothes.
                  </p>
                </div>
              </div>
              <div className="px-5 pb-4 flex justify-end">
                <div className="w-7 h-7 rounded-full bg-slate-100 group-hover:bg-[#071B35] group-hover:text-white transition-colors flex items-center justify-center text-xs">
                  ➔
                </div>
              </div>
            </div>

            {/* Card 3: Steam Ironing */}
            <div
              onClick={() => setCurrentView('services')}
              className="bg-white rounded-3xl border border-[#E7E1D8] overflow-hidden shadow-soft-sm hover:shadow-soft-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                  <img
                    src="/images/service-steam-iron.jpg"
                    alt="Steam Ironing with precision pressure"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/steam-press.jpg';
                    }}
                  />
                  <div className="absolute bottom-3 left-3 w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center text-[#071B35]">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
                <div className="p-4 sm:p-5">
                  <h3 className="text-base font-extrabold text-[#071B35]">Steam Ironing</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Crisp, wrinkle-free clothes with professional steam care.
                  </p>
                </div>
              </div>
              <div className="px-5 pb-4 flex justify-end">
                <div className="w-7 h-7 rounded-full bg-slate-100 group-hover:bg-[#071B35] group-hover:text-white transition-colors flex items-center justify-center text-xs">
                  ➔
                </div>
              </div>
            </div>

            {/* Card 4: Premium Fabric Care */}
            <div
              onClick={() => setCurrentView('services')}
              className="bg-white rounded-3xl border border-[#E7E1D8] overflow-hidden shadow-soft-sm hover:shadow-soft-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                  <img
                    src="/images/service-premium-towels.jpg"
                    alt="Premium Fabric Care delicate towels and silks"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/hero-studio.jpg';
                    }}
                  />
                  <div className="absolute bottom-3 left-3 w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center text-[#071B35]">
                    <Crown className="w-4 h-4" />
                  </div>
                </div>
                <div className="p-4 sm:p-5">
                  <h3 className="text-base font-extrabold text-[#071B35]">Premium Fabric Care</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Special care for silk, wool, linen and designer wear.
                  </p>
                </div>
              </div>
              <div className="px-5 pb-4 flex justify-end">
                <div className="w-7 h-7 rounded-full bg-slate-100 group-hover:bg-[#071B35] group-hover:text-white transition-colors flex items-center justify-center text-xs">
                  ➔
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 5: HOW IT WORKS (Our Process)                     */}
      {/* ========================================================= */}
      <section id="how-it-works" className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Header & Learn More Button */}
            <div className="lg:col-span-4 space-y-3">
              <div className="flex items-center space-x-2 text-xs font-bold text-[#C59B48] uppercase tracking-wider">
                <span>OUR PROCESS</span>
                <span className="w-8 h-[1px] bg-[#C59B48]"></span>
              </div>
              <h2 className="text-3xl font-extrabold text-[#071B35] tracking-tight">
                How It Works?
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-xs">
                Get your clothes cleaned in 4 simple steps.
              </p>
              <div className="pt-2">
                <button
                  onClick={() => setCurrentView('booking')}
                  className="px-6 py-2.5 rounded-full bg-[#071B35] hover:bg-[#102B4C] text-white text-xs font-bold transition-all shadow-xs flex items-center space-x-2"
                >
                  <span>Learn More</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Right 4 Horizontal Connected Process Steps */}
            <div className="lg:col-span-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
                {/* Step 1 */}
                <div className="relative text-center flex flex-col items-center">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-[#E7E1D8] shadow-xs flex items-center justify-center text-[#071B35] mb-3">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <h4 className="text-xs sm:text-sm font-extrabold text-[#071B35]">Book a Pickup</h4>
                  <p className="text-[11px] text-slate-500 mt-1 max-w-[140px]">
                    Choose items &amp; schedule a pickup.
                  </p>
                  <span className="hidden lg:block absolute -right-3 top-4 text-slate-300 font-bold">➔</span>
                </div>

                {/* Step 2 */}
                <div className="relative text-center flex flex-col items-center">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-[#E7E1D8] shadow-xs flex items-center justify-center text-[#071B35] mb-3">
                    <Truck className="w-5 h-5" />
                  </div>
                  <h4 className="text-xs sm:text-sm font-extrabold text-[#071B35]">We Pick Up</h4>
                  <p className="text-[11px] text-slate-500 mt-1 max-w-[140px]">
                    From your home or office.
                  </p>
                  <span className="hidden lg:block absolute -right-3 top-4 text-slate-300 font-bold">➔</span>
                </div>

                {/* Step 3 */}
                <div className="relative text-center flex flex-col items-center">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-[#E7E1D8] shadow-xs flex items-center justify-center text-[#071B35] mb-3">
                    <Droplets className="w-5 h-5" />
                  </div>
                  <h4 className="text-xs sm:text-sm font-extrabold text-[#071B35]">We Clean &amp; Care</h4>
                  <p className="text-[11px] text-slate-500 mt-1 max-w-[140px]">
                    Professional washing, dry cleaning &amp; finishing.
                  </p>
                  <span className="hidden lg:block absolute -right-3 top-4 text-slate-300 font-bold">➔</span>
                </div>

                {/* Step 4 */}
                <div className="text-center flex flex-col items-center">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-[#E7E1D8] shadow-xs flex items-center justify-center text-[#071B35] mb-3">
                    <Package className="w-5 h-5" />
                  </div>
                  <h4 className="text-xs sm:text-sm font-extrabold text-[#071B35]">We Deliver</h4>
                  <p className="text-[11px] text-slate-500 mt-1 max-w-[140px]">
                    Fresh, clean clothes on time.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 6: LAUNDRY COST ESTIMATOR (Two-Column Section)    */}
      {/* Left: Estimator Card | Right: Popular Services & Pricing  */}
      {/* ========================================================= */}
      <section id="estimator-section" className="py-6 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Card: Clean White Estimator Card with 6 Selectable Items */}
            <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E7E1D8] shadow-soft-sm p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center space-x-2 text-[#071B35] font-extrabold text-xl sm:text-2xl mb-1">
                  <Calculator className="w-6 h-6 text-[#C59B48]" />
                  <span>Laundry Cost Estimator</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 mb-6">
                  Select items, add quantity and get an instant price.
                </p>

                {/* Grid of 6 Selectable Laundry Items */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {estimatorItems.map((item) => {
                    const count = estimatorCounts[item.id] || 0;
                    return (
                      <div
                        key={item.id}
                        className={`p-3 rounded-2xl border transition-all flex items-center justify-between ${
                          count > 0
                            ? 'border-[#071B35] bg-[#FAF8F4] shadow-2xs'
                            : 'border-slate-200/80 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center space-x-2.5">
                          <span className="text-xl">{item.icon}</span>
                          <div>
                            <h4 className="text-xs font-bold text-[#071B35]">{item.name}</h4>
                            <p className="text-xs font-extrabold text-slate-800">₹{item.price}</p>
                          </div>
                        </div>

                        {/* Stepper Buttons */}
                        <div className="flex items-center space-x-2 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold">
                          <button
                            onClick={() => updateEstimatorCount(item.id, -1)}
                            className="text-slate-500 hover:text-rose-600 transition-colors p-0.5"
                            aria-label={`Decrease ${item.name}`}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-4 text-center font-extrabold text-[#071B35]">
                            {count}
                          </span>
                          <button
                            onClick={() => updateEstimatorCount(item.id, 1)}
                            className="text-slate-500 hover:text-[#071B35] transition-colors p-0.5"
                            aria-label={`Increase ${item.name}`}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Summary Bar */}
              <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-400">Estimated Total</p>
                  <p className="text-2xl sm:text-3xl font-black text-[#071B35]">
                    ₹{totalEstimatedPrice}
                  </p>
                </div>

                <button
                  onClick={handleProceedFromEstimator}
                  className="px-6 py-3 rounded-full bg-[#071B35] hover:bg-[#102B4C] text-white text-xs sm:text-sm font-bold transition-all shadow-sm flex items-center space-x-2"
                >
                  <span>Continue to Book</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right Card: Popular Services & Starting Prices Comparison Panel */}
            <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E7E1D8] shadow-soft-sm p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center space-x-2 text-[#071B35] font-extrabold text-lg sm:text-xl mb-1">
                  <Tag className="w-5 h-5 text-[#C59B48]" />
                  <span>Popular Services &amp; Starting Prices</span>
                </div>
                <p className="text-xs text-slate-500 mb-5">
                  Transparent, verified pricing with zero hidden charges.
                </p>

                {/* Item-Wise Starting Prices */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E1D8]/80 text-xs">
                    <div>
                      <span className="font-bold text-[#071B35]">Dry Cleaning (Shirt / Pant)</span>
                      <p className="text-[11px] text-slate-500">Starch finish &amp; hanger pack</p>
                    </div>
                    <span className="font-extrabold text-[#071B35] text-sm">From ₹50</span>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E1D8]/80 text-xs">
                    <div>
                      <span className="font-bold text-[#071B35]">Executive Suit / Blazer</span>
                      <p className="text-[11px] text-slate-500">Form-fitted lapel steaming</p>
                    </div>
                    <span className="font-extrabold text-[#071B35] text-sm">From ₹150</span>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E1D8]/80 text-xs">
                    <div>
                      <span className="font-bold text-[#071B35]">Banarasi Saree Roll Press</span>
                      <p className="text-[11px] text-slate-500">Zero-heat roll polish &amp; zari shine</p>
                    </div>
                    <span className="font-extrabold text-[#071B35] text-sm">From ₹50</span>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E1D8]/80 text-xs">
                    <div>
                      <span className="font-bold text-[#071B35]">Heavy Blankets &amp; Quilts</span>
                      <p className="text-[11px] text-slate-500">Ozone sanitized &amp; vacuum packed</p>
                    </div>
                    <span className="font-extrabold text-[#071B35] text-sm">From ₹120</span>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF8F4] border border-[#E7E1D8]/80 text-xs">
                    <div>
                      <span className="font-bold text-[#071B35]">Everyday Wash &amp; Fold</span>
                      <p className="text-[11px] text-slate-500">Hygienic enzyme wash by weight</p>
                    </div>
                    <span className="font-extrabold text-[#071B35] text-sm">₹35 / Kg</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => setCurrentView('services')}
                  className="text-xs font-bold text-[#071B35] hover:text-[#C59B48] flex items-center space-x-1"
                >
                  <span>Explore Full Price Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] text-slate-400">Rewa Local Rates</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 7: BEFORE AND AFTER TRANSFORMATION                */}
      {/* ========================================================= */}
      <section className="py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl border border-[#E7E1D8] shadow-soft-sm p-6 sm:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Left Column: Draggable Slider */}
              <div className="lg:col-span-7">
                <div
                  ref={sliderRef}
                  onMouseDown={() => setIsDraggingSlider(true)}
                  onMouseUp={() => setIsDraggingSlider(false)}
                  onMouseLeave={() => setIsDraggingSlider(false)}
                  onMouseMove={handleMouseMove}
                  onTouchMove={handleTouchMove}
                  className="relative rounded-2xl overflow-hidden aspect-[16/11] bg-slate-100 cursor-ew-resize select-none border border-slate-200 shadow-sm"
                >
                  {/* Clean Shirt Base */}
                  <img
                    src="/images/after-shirt-half.jpg"
                    alt="Spotless clean garment after treatment"
                    className="w-full h-full object-cover"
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
                      className="h-full object-cover max-w-none"
                      style={{
                        width: sliderRef.current?.getBoundingClientRect().width || '100%',
                      }}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/before-after-shirt.jpg';
                      }}
                    />
                  </div>

                  {/* Before Badge */}
                  <div className="absolute bottom-3 left-3 bg-black/80 text-white text-[10px] font-bold px-3 py-1 rounded-full pointer-events-none">
                    Before
                  </div>

                  {/* After Badge */}
                  <div className="absolute bottom-3 right-3 bg-[#071B35]/90 text-white text-[10px] font-bold px-3 py-1 rounded-full pointer-events-none">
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

                <p className="text-[11px] text-slate-400 text-center mt-2.5">
                  Drag the slider handle to inspect fabric transformation
                </p>
              </div>

              {/* Right Column: Heading & Copy */}
              <div className="lg:col-span-5 space-y-4">
                <div className="flex items-center space-x-2 text-xs font-bold text-[#C59B48] uppercase tracking-wider">
                  <span>TRANSFORMATION</span>
                  <span className="w-8 h-[1px] bg-[#C59B48]"></span>
                </div>

                <h2 className="text-3xl sm:text-4xl font-extrabold text-[#071B35] tracking-tight leading-tight">
                  From Stains <br />
                  <span className="text-[#C59B48]">to Spotless</span>
                </h2>

                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
                  See the real difference with our professional cleaning. Equipped with European steam technology and gentle eco-detergents to tackle stubborn coffee, oil and collar marks safely.
                </p>

                <div className="pt-2">
                  <button
                    onClick={() => setCurrentView('booking')}
                    className="px-6 py-3 rounded-full bg-[#071B35] hover:bg-[#102B4C] text-white text-xs sm:text-sm font-bold transition-all shadow-xs flex items-center space-x-2"
                  >
                    <span>View More Results</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 8: OUR FACILITY                                   */}
      {/* ========================================================= */}
      <section id="facility" className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-8">
            {/* Left Header */}
            <div className="lg:col-span-4 space-y-2">
              <div className="flex items-center space-x-2 text-xs font-bold text-[#C59B48] uppercase tracking-wider">
                <span>OUR FACILITY</span>
                <span className="w-8 h-[1px] bg-[#C59B48]"></span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071B35] tracking-tight">
                Modern Facility. <br />
                Superior Care.
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed max-w-sm">
                Equipped with advanced machines, hygienic processing and trained staff for the best fabric care.
              </p>
              <div className="pt-2">
                <button
                  onClick={() => setShowFacilityModal(true)}
                  className="px-5 py-2.5 rounded-full bg-[#071B35] hover:bg-[#102B4C] text-white text-xs font-bold transition-all shadow-xs flex items-center space-x-1.5"
                >
                  <span>View Our Facility</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Right 3 Photograph Cards */}
            <div className="lg:col-span-8">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl overflow-hidden border border-[#E7E1D8] aspect-[16/10] bg-slate-100 shadow-2xs group">
                  <img
                    src="/images/facility-washers.jpg"
                    alt="Row of professional industrial washing machines"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/industrial-washer.jpg';
                    }}
                  />
                </div>

                <div className="rounded-2xl overflow-hidden border border-[#E7E1D8] aspect-[16/10] bg-slate-100 shadow-2xs group">
                  <img
                    src="/images/facility-roller-press.jpg"
                    alt="Industrial laundry processing equipment and roller press"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/laundry-processing.png';
                    }}
                  />
                </div>

                <div className="rounded-2xl overflow-hidden border border-[#E7E1D8] aspect-[16/10] bg-slate-100 shadow-2xs group">
                  <img
                    src="/images/facility-ironing-tech.jpg"
                    alt="Garment steam ironing and finishing by expert technician"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/steam-press.jpg';
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 9 & 10: 2-COLUMN ROW                              */}
      {/* (Why Choose Us? + What Our Customers Say)                 */}
      {/* ========================================================= */}
      <section className="py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left: Why Choose Us? (4 Horizontal Benefit Items) */}
            <div className="lg:col-span-6 bg-white rounded-3xl border border-[#E7E1D8] shadow-soft-sm p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center space-x-2 text-[#071B35] font-extrabold text-lg sm:text-xl mb-4">
                  <Award className="w-5 h-5 text-[#C59B48]" />
                  <span>Why Choose Us?</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-2xl bg-[#FAF8F4] border border-[#E7E1D8] text-center flex flex-col items-center">
                    <Droplets className="w-5 h-5 text-[#071B35] mb-2" />
                    <h5 className="text-[11px] font-extrabold text-[#071B35] leading-tight">
                      Advanced Machines
                    </h5>
                  </div>

                  <div className="p-3 rounded-2xl bg-[#FAF8F4] border border-[#E7E1D8] text-center flex flex-col items-center">
                    <Leaf className="w-5 h-5 text-[#071B35] mb-2" />
                    <h5 className="text-[11px] font-extrabold text-[#071B35] leading-tight">
                      Eco-Friendly Cleaning
                    </h5>
                  </div>

                  <div className="p-3 rounded-2xl bg-[#FAF8F4] border border-[#E7E1D8] text-center flex flex-col items-center">
                    <Users className="w-5 h-5 text-[#071B35] mb-2" />
                    <h5 className="text-[11px] font-extrabold text-[#071B35] leading-tight">
                      Expert Team
                    </h5>
                  </div>

                  <div className="p-3 rounded-2xl bg-[#FAF8F4] border border-[#E7E1D8] text-center flex flex-col items-center">
                    <ShieldCheck className="w-5 h-5 text-[#071B35] mb-2" />
                    <h5 className="text-[11px] font-extrabold text-[#071B35] leading-tight">
                      Fabric-Safe &amp; Hygienic
                    </h5>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 mt-4">
                Verified fabric care protocols with 100% RO softened water and gentle temperature controls.
              </p>
            </div>

            {/* Right: What Our Customers Say (Carousel with Previous / Next Controls) */}
            <div className="lg:col-span-6 bg-white rounded-3xl border border-[#E7E1D8] shadow-soft-sm p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2 text-[#071B35] font-extrabold text-lg sm:text-xl">
                    <span className="text-[#C59B48] text-2xl font-serif">“</span>
                    <span>What Our Customers Say</span>
                  </div>

                  {/* Carousel Controls */}
                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={prevTestimonial}
                      className="w-7 h-7 rounded-full border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-600 transition-colors"
                      aria-label="Previous review"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={nextTestimonial}
                      className="w-7 h-7 rounded-full border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-600 transition-colors"
                      aria-label="Next review"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Star Rating */}
                <div className="flex text-amber-400 space-x-1 mb-2">
                  {[...Array(testimonials[activeTestimonialIdx].rating)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                  ))}
                </div>

                {/* Review Text */}
                <p className="text-slate-700 text-xs sm:text-sm leading-relaxed italic min-h-[48px]">
                  {testimonials[activeTestimonialIdx].text}
                </p>
              </div>

              {/* Customer Avatar & Name */}
              <div className="flex items-center space-x-3 pt-3 border-t border-slate-100 mt-3">
                <img
                  src={testimonials[activeTestimonialIdx].avatar}
                  alt={testimonials[activeTestimonialIdx].name}
                  className="w-9 h-9 rounded-full object-cover border border-slate-200"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/logo-icon.png';
                  }}
                />
                <div>
                  <h4 className="text-xs font-bold text-[#071B35]">
                    {testimonials[activeTestimonialIdx].name}
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    {testimonials[activeTestimonialIdx].city}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 11: PICKUP AND DELIVERY BANNER                    */}
      {/* ========================================================= */}
      <section className="py-6 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#071B35] rounded-3xl p-6 sm:p-9 shadow-soft-md text-white relative overflow-hidden">
            {/* Subtle Washing Machine Drum Watermark */}
            <div className="absolute -right-8 -bottom-8 w-48 h-48 rounded-full border-8 border-white/5 pointer-events-none flex items-center justify-center">
              <div className="w-32 h-32 rounded-full border-4 border-white/5"></div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
              {/* Left: White Delivery Van with Logo */}
              <div className="lg:col-span-4 flex items-center justify-center">
                <img
                  src="/images/delivery-van-lounge.png"
                  alt="The Laundry Lounge doorstep pickup van"
                  className="max-h-24 sm:max-h-28 object-contain drop-shadow-xl"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/logo-icon.png';
                  }}
                />
              </div>

              {/* Center & Right: Copy & Availability Input */}
              <div className="lg:col-span-8 space-y-3">
                <div>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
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
                      className="w-full pl-10 pr-4 py-2.5 sm:py-3 rounded-full bg-white text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#EBCB91]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-2.5 sm:py-3 rounded-full bg-[#EBCB91] hover:bg-[#dfbd7f] text-[#071B35] text-xs sm:text-sm font-bold transition-all shadow-sm flex items-center justify-center space-x-1.5 shrink-0"
                  >
                    <span>Check Availability</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                {checkStatus.tested && (
                  <div
                    className={`text-xs font-semibold px-3 py-1.5 rounded-xl ${
                      checkStatus.available
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-200 border border-amber-500/30'
                    }`}
                  >
                    {checkStatus.message}
                    {checkStatus.available && (
                      <button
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
      <section id="faq" className="py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-2 mb-8">
            <div className="flex items-center justify-center space-x-2 text-xs font-bold text-[#C59B48] uppercase tracking-wider">
              <span>FAQ</span>
              <span className="w-8 h-[1px] bg-[#C59B48]"></span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071B35] tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {localFaqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden transition-all shadow-2xs"
                >
                  <button
                    onClick={() => toggleFaq(idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between text-xs sm:text-sm font-bold text-[#071B35] hover:bg-slate-50 transition-colors"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* 2 Flagship Branches Info Box */}
          <div className="mt-10 bg-white rounded-2xl border border-[#E7E1D8] p-6 shadow-2xs">
            <div className="flex items-center space-x-2 font-bold text-sm text-[#071B35] mb-3">
              <MapPin className="w-4 h-4 text-[#C59B48]" />
              <span>Our 2 Retail Flagship Branches in Rewa:</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E1D8]">
                <p className="font-extrabold text-[#071B35]">Branch 1: The Laundry Lounge (Arun Nagar)</p>
                <p className="text-slate-600 mt-1">
                  Near Gayatri School, In Front of Apna Super Bazar, Arun Nagar, Rewa (M.P.)
                </p>
                <a href="tel:9893733683" className="text-[#071B35] font-bold mt-2 inline-block hover:underline">
                  📞 98937 33683
                </a>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E7E1D8]">
                <p className="font-extrabold text-[#071B35]">Branch 2: Hari Om Laundry (Ring Road)</p>
                <p className="text-slate-600 mt-1">
                  Behind Hotel The Vijay Villas, Gadariya Ring Road, Rewa (M.P.)
                </p>
                <a href="tel:9329838804" className="text-[#071B35] font-bold mt-2 inline-block hover:underline">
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
