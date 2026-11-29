import React, { useState, useRef, useEffect } from 'react';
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
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const {
    setCurrentView,
    categories,
    services,
    addToCart,
    checkPincodeServiceability,
    reviews,
    faqs,
    showToast,
  } = useApp();

  // -------------------------------------------------------------
  // 1. Interactive Estimator State (Matching Reference)
  // Items: Shirt (₹50), Pant (₹60), T-Shirt (₹40), Jacket (₹150), Kurta (₹80), Bedsheet (₹100)
  // -------------------------------------------------------------
  const [estimatorCounts, setEstimatorCounts] = useState<{ [key: string]: number }>({
    shirt: 1,
    pant: 1,
    tshirt: 0,
    jacket: 0,
    kurta: 0,
    bedsheet: 0,
  });

  const estimatorItems = [
    { id: 'shirt', name: 'Shirt', price: 50, image: '/images/catalog/shirt.jpg', serviceId: 'dc-shirt' },
    { id: 'pant', name: 'Pant', price: 60, image: '/images/catalog/pant.jpg', serviceId: 'dc-pant' },
    { id: 'tshirt', name: 'T-Shirt', price: 40, image: '/images/catalog/tshirt.jpg', serviceId: 'dc-tshirt' },
    { id: 'jacket', name: 'Jacket', price: 150, image: '/images/catalog/jacket.jpg', serviceId: 'dc-blazer' },
    { id: 'kurta', name: 'Kurta', price: 80, image: '/images/catalog/kurta.jpg', serviceId: 'dc-kurta' },
    { id: 'bedsheet', name: 'Bedsheet', price: 100, image: '/images/catalog/bedsheet.jpg', serviceId: 'dc-bedsheet' },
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
          image: item.image,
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
        colors: ['#071B3A', '#1677D2', '#EAF3FC', '#10b981'],
      });
      showToast(`Added items (₹${totalEstimatedPrice}) to cart!`, 'success');
      setCurrentView('booking');
    } else {
      // Default to 1 shirt and 1 pant if 0
      updateEstimatorCount('shirt', 1);
      updateEstimatorCount('pant', 1);
      showToast('Added 1 Shirt & 1 Pant to estimate. Click again to book!', 'info');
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
  // 3. Area / Pincode Availability Checker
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
        message: `Doorstep Pickup Available in ${clean}! Free collection within 60 mins.`,
      });
      confetti({
        particleCount: 60,
        spread: 50,
        origin: { y: 0.8 },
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
  // 4. FAQ Accordion State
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

  // Optional Machine Simulator Modal Toggle
  const [showSimulatorModal, setShowSimulatorModal] = useState(false);

  return (
    <div className="bg-[#F8FAFC] text-[#101D35] min-h-screen">
      {/* ========================================================= */}
      {/* SECTION 1: HERO SECTION (Split Layout)                    */}
      {/* ========================================================= */}
      <section id="hero" className="relative pt-8 sm:pt-14 pb-12 sm:pb-20 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Content (7 cols on lg) */}
            <div className="lg:col-span-7 space-y-6">
              {/* Small Top Label */}
              <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-[#EAF3FC] text-[#1677D2] text-xs font-semibold tracking-wide">
                <span>Laundry &amp; Dry Cleaning in Rewa</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold text-[#071B3A] tracking-tight leading-[1.12]">
                Professional Care <br className="hidden sm:inline" />
                for Your Clothes
              </h1>

              {/* Description Subtitle */}
              <p className="text-slate-600 text-base sm:text-lg max-w-xl leading-relaxed">
                Premium laundry, dry cleaning and fabric care with advanced machines and expert care.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  onClick={() => setCurrentView('booking')}
                  className="px-7 py-3.5 rounded-full bg-[#071B3A] hover:bg-[#0c274f] text-white text-sm font-semibold transition-all shadow-sm flex items-center space-x-2.5 group"
                >
                  <Shirt className="w-4 h-4 text-sky-400 group-hover:rotate-12 transition-transform" />
                  <span>Book a Pickup</span>
                </button>

                <button
                  onClick={() => {
                    const el = document.getElementById('services-preview');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-6 py-3.5 rounded-full bg-white border border-slate-300 hover:bg-slate-50 text-[#101D35] text-sm font-semibold transition-all shadow-2xs flex items-center space-x-2"
                >
                  <span>Explore Services</span>
                  <ArrowRight className="w-4 h-4 text-slate-500" />
                </button>
              </div>

              {/* Trust Indicators (4 items horizontal) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-slate-200/80">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4 text-[#071B3A] shrink-0" />
                  <span className="text-xs font-semibold text-[#071B3A] leading-tight">
                    Safe for All Fabrics
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <Leaf className="w-4 h-4 text-[#071B3A] shrink-0" />
                  <span className="text-xs font-semibold text-[#071B3A] leading-tight">
                    Eco-Friendly Process
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-[#071B3A] shrink-0" />
                  <span className="text-xs font-semibold text-[#071B3A] leading-tight">
                    On-Time Pickup &amp; Delivery
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <Crown className="w-4 h-4 text-[#071B3A] shrink-0" />
                  <span className="text-xs font-semibold text-[#071B3A] leading-tight">
                    Trusted by 1000+ Customers
                  </span>
                </div>
              </div>
            </div>

            {/* Right Side: Neatly Folded Towels Photograph with Clean Fresh Well-Cared Tag */}
            <div className="lg:col-span-5 relative">
              <div className="relative rounded-[2rem] sm:rounded-[2.5rem] overflow-hidden shadow-soft-md bg-white border border-slate-200/90 aspect-[4/3] sm:aspect-[16/12] flex items-center justify-center group">
                <img
                  src="/images/hero-towels.jpg"
                  alt="Neatly folded clean towels at The Laundry Lounge"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/images/hero-studio.jpg';
                  }}
                />

                {/* Clean Fresh Well-Cared Tag */}
                <div className="absolute bottom-6 right-6 bg-[#FAF7F2] text-[#3A332C] px-3.5 py-3 rounded-xl border border-amber-200/60 shadow-lg text-center font-serif pointer-events-none transform rotate-[-4deg] animate-in fade-in">
                  <div className="w-2 h-2 rounded-full bg-slate-400 mx-auto mb-1 border border-white"></div>
                  <p className="text-[10px] uppercase font-bold tracking-wider text-slate-700 font-sans">
                    Clean
                  </p>
                  <p className="text-[10px] uppercase font-bold tracking-wider text-slate-700 font-sans">
                    Fresh
                  </p>
                  <p className="text-[10px] uppercase font-bold tracking-wider text-slate-700 font-sans">
                    Well-Cared
                  </p>
                </div>
              </div>

              {/* Interactive Machine Simulator Mini Trigger */}
              <div className="mt-3 flex items-center justify-between px-2">
                <button
                  onClick={() => setShowSimulatorModal(true)}
                  className="text-[11px] font-bold text-[#1677D2] hover:underline flex items-center space-x-1"
                >
                  <Droplets className="w-3.5 h-3.5" />
                  <span>Try Interactive 3D Wash Cycle Simulator</span>
                </button>
                <span className="text-[11px] text-slate-400">Rewa Flagship Facility</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 2: LAUNDRY ESTIMATOR                              */}
      {/* ========================================================= */}
      <section id="estimator" className="py-6 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-soft-sm p-6 sm:p-8 lg:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Left Column: Heading & Calculate Button */}
              <div className="lg:col-span-4 space-y-3">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071B3A] tracking-tight">
                  Get an Instant <br />
                  Laundry Estimate
                </h2>
                <p className="text-slate-500 text-xs sm:text-sm leading-relaxed">
                  Select items, add quantity and see the estimated price.
                </p>

                <div className="pt-2">
                  <button
                    onClick={handleProceedFromEstimator}
                    className="w-full sm:w-auto px-6 py-3 rounded-full bg-[#071B3A] hover:bg-[#0c274f] text-white text-xs sm:text-sm font-semibold transition-all shadow-xs flex items-center justify-center space-x-2"
                  >
                    <span>
                      {totalEstimatedItems > 0
                        ? `Book Pickup (₹${totalEstimatedPrice})`
                        : 'Calculate Now'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {totalEstimatedItems > 0 && (
                    <p className="text-[11px] text-[#1677D2] font-semibold mt-2">
                      ✓ {totalEstimatedItems} items selected • Total: ₹{totalEstimatedPrice}
                    </p>
                  )}
                </div>
              </div>

              {/* Right Column: 6 Item Cards (Grid) */}
              <div className="lg:col-span-8">
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 sm:gap-4">
                  {estimatorItems.map((item) => {
                    const count = estimatorCounts[item.id] || 0;
                    return (
                      <div
                        key={item.id}
                        className={`p-2.5 sm:p-3 rounded-2xl border transition-all text-center flex flex-col justify-between ${
                          count > 0
                            ? 'border-[#1677D2] bg-sky-50/30 shadow-2xs'
                            : 'border-slate-200/80 bg-white hover:border-slate-300'
                        }`}
                      >
                        {/* Image Frame */}
                        <div className="w-full aspect-square rounded-xl overflow-hidden bg-slate-50 border border-slate-100 mb-2 flex items-center justify-center">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = '/images/catalog/shirt.jpg';
                            }}
                          />
                        </div>

                        {/* Title & Price */}
                        <div>
                          <h4 className="text-xs font-bold text-[#071B3A] truncate">{item.name}</h4>
                          <p className="text-xs font-extrabold text-slate-800 mt-0.5">₹{item.price}</p>
                        </div>

                        {/* Stepper Buttons */}
                        <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 mt-2 text-xs font-bold text-slate-700">
                          <button
                            onClick={() => updateEstimatorCount(item.id, -1)}
                            className="hover:text-rose-600 transition-colors p-0.5"
                            aria-label={`Decrease ${item.name}`}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-extrabold text-[#071B3A]">{count}</span>
                          <button
                            onClick={() => updateEstimatorCount(item.id, 1)}
                            className="hover:text-[#1677D2] transition-colors p-0.5"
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
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 3: HOW IT WORKS                                   */}
      {/* ========================================================= */}
      <section id="how-it-works" className="py-12 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Badge */}
          <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#EAF3FC] text-[#1677D2] text-[11px] font-bold tracking-wider uppercase">
            <span>SIMPLE STEPS</span>
          </div>

          {/* Heading */}
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#071B3A] tracking-tight mt-2.5">
            How It Works?
          </h2>

          <p className="text-slate-500 text-xs sm:text-sm mt-1 max-w-lg mx-auto">
            Book, relax and get your clothes cleaned – it's that easy!
          </p>

          {/* 4 Connected Process Steps */}
          <div className="relative mt-12 sm:mt-16">
            {/* Horizontal Dashed Connector Line (Desktop) */}
            <div className="hidden lg:block absolute top-7 left-[12%] right-[12%] h-[1px] border-t-2 border-dashed border-slate-200 z-0"></div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 relative z-10">
              {/* Step 1 */}
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-[#EAF3FC] text-[#1677D2] flex items-center justify-center shadow-xs border border-sky-100">
                  <Calendar className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#071B3A]">Book a Pickup</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-[200px]">
                    Choose items &amp; schedule
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-[#EAF3FC] text-[#1677D2] flex items-center justify-center shadow-xs border border-sky-100">
                  <Truck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#071B3A]">We Pick Up</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-[200px]">
                    From your home/office
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-[#EAF3FC] text-[#1677D2] flex items-center justify-center shadow-xs border border-sky-100">
                  <Droplets className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#071B3A]">We Clean &amp; Care</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-[200px]">
                    Professional wash &amp; finishing
                  </p>
                </div>
              </div>

              {/* Step 4 */}
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-[#EAF3FC] text-[#1677D2] flex items-center justify-center shadow-xs border border-sky-100">
                  <Shirt className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#071B3A]">We Deliver</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-[200px]">
                    Fresh, clean clothes on time
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 4: OUR FACILITY                                   */}
      {/* ========================================================= */}
      <section id="facility" className="py-8 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-soft-sm p-6 sm:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Left Column: Photograph of Modern Facility */}
              <div className="lg:col-span-6">
                <div className="relative rounded-2xl overflow-hidden border border-slate-200 aspect-[16/10] bg-slate-100 shadow-sm group">
                  <img
                    src="/images/facility-modern.jpg"
                    alt="The Laundry Lounge commercial wash machines and processing line"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/images/industrial-washer.jpg';
                    }}
                  />
                  <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-[10px] font-bold text-[#071B3A] border border-slate-200">
                    Arun Nagar Central Plant
                  </div>
                </div>
              </div>

              {/* Right Column: Copy & Stats */}
              <div className="lg:col-span-6 space-y-5">
                <div className="inline-flex items-center px-3 py-1 rounded-full bg-[#EAF3FC] text-[#1677D2] text-[11px] font-bold tracking-wider uppercase">
                  <span>OUR FACILITY</span>
                </div>

                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#071B3A] tracking-tight">
                  Modern Machines. <br />
                  Professional Care.
                </h2>

                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
                  Equipped with industrial-grade machines, hygienic processing and expert staff to give your clothes the best care.
                </p>

                {/* 3 Stats */}
                <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-1.5 text-[#071B3A]">
                      <Droplets className="w-4 h-4 text-[#1677D2]" />
                      <span className="text-xl sm:text-2xl font-black">5+</span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
                      Advanced Machines
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center space-x-1.5 text-[#071B3A]">
                      <Award className="w-4 h-4 text-[#1677D2]" />
                      <span className="text-xl sm:text-2xl font-black">1000+</span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
                      Happy Customers
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center space-x-1.5 text-[#071B3A]">
                      <ShieldCheck className="w-4 h-4 text-[#1677D2]" />
                      <span className="text-xl sm:text-2xl font-black">99%</span>
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
                      Fabric Safe
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 5: 2-CARD ROW (Before & After + Services Grid)    */}
      {/* ========================================================= */}
      <section id="services-preview" className="py-6 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            {/* Card 1: From Stains to Spotless (Interactive Slider) */}
            <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-soft-sm p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#071B3A] tracking-tight">
                  From Stains to Spotless
                </h3>
                <p className="text-slate-500 text-xs sm:text-sm mt-1 mb-5">
                  See the real difference with our professional cleaning.
                </p>
              </div>

              {/* Draggable Slider Container */}
              <div
                ref={sliderRef}
                onMouseDown={() => setIsDraggingSlider(true)}
                onMouseUp={() => setIsDraggingSlider(false)}
                onMouseLeave={() => setIsDraggingSlider(false)}
                onMouseMove={handleMouseMove}
                onTouchMove={handleTouchMove}
                className="relative rounded-2xl overflow-hidden aspect-[16/10] bg-slate-100 cursor-ew-resize select-none border border-slate-200"
              >
                {/* Full "After" Clean Image Base */}
                <img
                  src="/images/after-shirt-half.jpg"
                  alt="Spotless clean garment after treatment"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/images/before-after-shirt.jpg';
                  }}
                />

                {/* Clipped "Before" Stained Image Overlay */}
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

                {/* "Before" Label Badge */}
                <div className="absolute bottom-3 left-3 bg-black/70 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-md pointer-events-none">
                  Before
                </div>

                {/* "After" Label Badge */}
                <div className="absolute bottom-3 right-3 bg-black/70 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-md pointer-events-none">
                  After
                </div>

                {/* Divider Line & Drag Handle */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.5)] flex items-center justify-center pointer-events-none"
                  style={{ left: `${sliderPosition}%` }}
                >
                  <div className="w-8 h-8 rounded-full bg-white text-[#071B3A] shadow-md flex items-center justify-center text-xs font-bold border border-slate-200">
                    ⟷
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 text-center mt-3">
                Drag the slider handle to inspect fabric transformation
              </p>
            </div>

            {/* Card 2: Complete Fabric Care Solutions (2x2 Grid) */}
            <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-soft-sm p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center px-3 py-1 rounded-full bg-[#EAF3FC] text-[#1677D2] text-[11px] font-bold tracking-wider uppercase mb-2">
                  <span>OUR SERVICES</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#071B3A] tracking-tight mb-5">
                  Complete Fabric Care Solutions
                </h3>

                {/* 2x2 Services Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Service 1: Dry Cleaning */}
                  <div
                    onClick={() => setCurrentView('services')}
                    className="p-4 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-white hover:border-[#1677D2] transition-all cursor-pointer group shadow-2xs"
                  >
                    <Shirt className="w-5 h-5 text-[#071B3A] group-hover:text-[#1677D2] transition-colors" />
                    <h4 className="text-sm font-bold text-[#071B3A] mt-2">Dry Cleaning</h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      Premium care for delicate fabrics.
                    </p>
                  </div>

                  {/* Service 2: Normal Wash */}
                  <div
                    onClick={() => setCurrentView('services')}
                    className="p-4 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-white hover:border-[#1677D2] transition-all cursor-pointer group shadow-2xs"
                  >
                    <Droplets className="w-5 h-5 text-[#071B3A] group-hover:text-[#1677D2] transition-colors" />
                    <h4 className="text-sm font-bold text-[#071B3A] mt-2">Normal Wash</h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      Everyday washing for daily wear.
                    </p>
                  </div>

                  {/* Service 3: Steam Ironing */}
                  <div
                    onClick={() => setCurrentView('services')}
                    className="p-4 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-white hover:border-[#1677D2] transition-all cursor-pointer group shadow-2xs"
                  >
                    <Clock className="w-5 h-5 text-[#071B3A] group-hover:text-[#1677D2] transition-colors" />
                    <h4 className="text-sm font-bold text-[#071B3A] mt-2">Steam Ironing</h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      Crisp, wrinkle-free clothes.
                    </p>
                  </div>

                  {/* Service 4: Premium Care */}
                  <div
                    onClick={() => setCurrentView('services')}
                    className="p-4 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-white hover:border-[#1677D2] transition-all cursor-pointer group shadow-2xs"
                  >
                    <Crown className="w-5 h-5 text-[#071B3A] group-hover:text-[#1677D2] transition-colors" />
                    <h4 className="text-sm font-bold text-[#071B3A] mt-2">Premium Care</h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      Special care for silk, wool &amp; designer wear.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-between border-t border-slate-100 mt-4">
                <button
                  onClick={() => setCurrentView('services')}
                  className="text-xs font-bold text-[#1677D2] hover:underline flex items-center space-x-1"
                >
                  <span>View Full Price List &amp; Catalogs</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] text-slate-400">Rewa Express Pickup</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 6: CUSTOMER REVIEWS                               */}
      {/* ========================================================= */}
      <section id="reviews" className="py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-2 mb-10">
            <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#EAF3FC] text-[#1677D2] text-[11px] font-bold tracking-wider uppercase">
              <span>CUSTOMER REVIEWS</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071B3A] tracking-tight">
              Loved by Our Customers
            </h2>
          </div>

          {/* 3 Real Testimonial Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Review 1: Pooja Mishra */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs p-6 space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex text-amber-400 space-x-1 mb-3">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-slate-700 text-xs sm:text-sm leading-relaxed italic">
                  "Excellent service! My clothes always come back fresh and well-pressed."
                </p>
              </div>

              <div className="flex items-center space-x-3 pt-3 border-t border-slate-100">
                <img
                  src="/images/avatar-pooja.jpg"
                  alt="Pooja Mishra"
                  className="w-10 h-10 rounded-full object-cover border border-slate-200"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/logo-icon.png';
                  }}
                />
                <div>
                  <h4 className="text-xs font-bold text-[#071B3A]">Pooja Mishra</h4>
                  <p className="text-[11px] text-slate-500">Rewa</p>
                </div>
              </div>
            </div>

            {/* Review 2: Rohit Agarwal */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs p-6 space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex text-amber-400 space-x-1 mb-3">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-slate-700 text-xs sm:text-sm leading-relaxed italic">
                  "Very professional and on-time delivery. Highly recommended!"
                </p>
              </div>

              <div className="flex items-center space-x-3 pt-3 border-t border-slate-100">
                <img
                  src="/images/avatar-rohit.jpg"
                  alt="Rohit Agarwal"
                  className="w-10 h-10 rounded-full object-cover border border-slate-200"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/logo-icon.png';
                  }}
                />
                <div>
                  <h4 className="text-xs font-bold text-[#071B3A]">Rohit Agarwal</h4>
                  <p className="text-[11px] text-slate-500">Rewa</p>
                </div>
              </div>
            </div>

            {/* Review 3: Kavita Sahu */}
            <div className="bg-white rounded-2xl border border-[#E2E8F0] shadow-2xs p-6 space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex text-amber-400 space-x-1 mb-3">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-slate-700 text-xs sm:text-sm leading-relaxed italic">
                  "They handle delicate fabrics with great care. Truly reliable."
                </p>
              </div>

              <div className="flex items-center space-x-3 pt-3 border-t border-slate-100">
                <img
                  src="/images/avatar-kavita.jpg"
                  alt="Kavita Sahu"
                  className="w-10 h-10 rounded-full object-cover border border-slate-200"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/logo-icon.png';
                  }}
                />
                <div>
                  <h4 className="text-xs font-bold text-[#071B3A]">Kavita Sahu</h4>
                  <p className="text-[11px] text-slate-500">Rewa</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECTION 7: SCHEDULE A PICKUP TODAY! (Navy CTA Banner)     */}
      {/* ========================================================= */}
      <section className="py-6 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#071B3A] rounded-3xl p-6 sm:p-10 shadow-soft-md text-white">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Left Content */}
              <div className="lg:col-span-7 flex items-start space-x-4">
                <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0 text-sky-400 mt-1">
                  <Truck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    Schedule a Pickup Today!
                  </h3>
                  <p className="text-slate-300 text-xs sm:text-sm mt-1 leading-relaxed">
                    Get your laundry picked up from your home or office.
                  </p>
                </div>
              </div>

              {/* Right Form: Area / Pincode Input + Button */}
              <div className="lg:col-span-5">
                <form onSubmit={handleCheckArea} className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={areaInput}
                      onChange={(e) => setAreaInput(e.target.value)}
                      placeholder="Enter your area / pincode"
                      className="w-full pl-10 pr-4 py-3 rounded-full bg-white text-slate-900 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-full bg-white hover:bg-slate-100 text-[#071B3A] text-xs sm:text-sm font-bold transition-all shadow-sm flex items-center justify-center space-x-1.5 shrink-0"
                  >
                    <span>Check Availability</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                {checkStatus.tested && (
                  <div
                    className={`mt-2.5 text-xs font-semibold px-3 py-1.5 rounded-xl ${
                      checkStatus.available
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-200 border border-amber-500/30'
                    }`}
                  >
                    {checkStatus.message}
                    {checkStatus.available && (
                      <button
                        onClick={() => setCurrentView('booking')}
                        className="ml-2 underline font-bold text-white hover:text-sky-200"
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
      {/* SECTION 8: 2 RETAIL HUBS & FAQ ACCORDION                  */}
      {/* ========================================================= */}
      <section id="faq" className="py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-2 mb-8">
            <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#EAF3FC] text-[#1677D2] text-[11px] font-bold tracking-wider uppercase">
              <span>FAQ</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#071B3A] tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {localFaqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden transition-all shadow-2xs"
                >
                  <button
                    onClick={() => toggleFaq(idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between text-xs sm:text-sm font-bold text-[#071B3A] hover:bg-slate-50 transition-colors"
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
          <div className="mt-10 bg-white rounded-2xl border border-[#E2E8F0] p-6 shadow-2xs">
            <div className="flex items-center space-x-2 font-bold text-sm text-[#071B3A] mb-3">
              <MapPin className="w-4 h-4 text-[#1677D2]" />
              <span>Our 2 Retail Flagship Branches in Rewa:</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="font-extrabold text-[#071B3A]">Branch 1: The Laundry Lounge (Arun Nagar)</p>
                <p className="text-slate-600 mt-1">
                  Near Gayatri School, In Front of Apna Super Bazar, Arun Nagar, Rewa (M.P.)
                </p>
                <a href="tel:9893733683" className="text-[#1677D2] font-bold mt-2 inline-block hover:underline">
                  📞 98937 33683
                </a>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="font-extrabold text-[#071B3A]">Branch 2: Hari Om Laundry (Ring Road)</p>
                <p className="text-slate-600 mt-1">
                  Behind Hotel The Vijay Villas, Gadariya Ring Road, Rewa (M.P.)
                </p>
                <a href="tel:9329838804" className="text-[#1677D2] font-bold mt-2 inline-block hover:underline">
                  📞 93298 38804
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* OPTIONAL SIMULATOR MODAL                                  */}
      {/* ========================================================= */}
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
              <h3 className="text-xl font-bold text-[#071B3A] mb-1">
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
