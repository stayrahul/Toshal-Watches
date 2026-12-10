import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { GENERATED_IMAGES, STORE_INFO } from '../data/seedData';
import { ProductCard } from '../components/ProductCard';
import { WatchImage } from '../components/WatchImage';
import { formatNpr, getEffectivePrice } from '../utils/commerce';
import type { ProductCategory } from '../types/store';

interface HeroSlide {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  image: string;
  priceLabel: string | null;
  to: string;
  ctaLabel: string;
}

export function HomePage() {
  const { products, settings, openViewingModal } = useStore();
  const [heroIndex, setHeroIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [highlightFilter, setHighlightFilter] = useState<'all' | ProductCategory>('all');

  const featuredProducts = useMemo(() => {
    const pool =
      highlightFilter === 'all'
        ? products.filter((p) => p.isFeatured)
        : products.filter((p) => p.category === highlightFilter);
    return (pool.length > 0 ? pool : products).slice(0, 6);
  }, [products, highlightFilter]);
  const displayProducts = featuredProducts;

  const heroSlides = useMemo<HeroSlide[]>(() => {
    const curated = products
      .filter((p) => p.isLuxury || p.isFeatured)
      .slice(0, 3);

    const flagshipProduct = curated[0] ?? products[0];
    const leadImage = settings.heroImageUrl || GENERATED_IMAGES.heroChronograph;

    const slides: HeroSlide[] = [
      {
        id: 'flagship-lead',
        kicker: flagshipProduct
          ? `REF. ${flagshipProduct.sku} · ${flagshipProduct.movement.toUpperCase()}`
          : 'FLAGSHIP SHOWROOM EDITION',
        title: flagshipProduct
          ? flagshipProduct.title
          : 'Obsidian Titanium Mechanical Series',
        subtitle: flagshipProduct
          ? `${flagshipProduct.brand} · ${flagshipProduct.specs.diameterMm} · ${flagshipProduct.specs.glassType}`
          : 'Curated flagship mechanical chronograph at Baneshwor',
        image: leadImage,
        priceLabel: flagshipProduct ? formatNpr(getEffectivePrice(flagshipProduct)) : null,
        to: flagshipProduct ? `/product/${flagshipProduct.slug}` : '/shop?category=luxury',
        ctaLabel: 'Inspect Piece',
      },
    ];

    for (const item of curated) {
      if (item.id === flagshipProduct?.id && item.images[0] === leadImage) continue;
      if (slides.length >= 3) break;
      slides.push({
        id: item.id,
        kicker: `REF. ${item.sku} · ${item.movement.toUpperCase()}`,
        title: item.title,
        subtitle: `${item.brand} · ${item.specs.diameterMm} · ${item.specs.glassType}`,
        image: item.images[0] || GENERATED_IMAGES.heroChronograph,
        priceLabel: formatNpr(getEffectivePrice(item)),
        to: `/product/${item.slug}`,
        ctaLabel: 'Inspect Piece',
      });
    }

    if (slides.length === 1) {
      slides.push({
        id: 'wall-clock-highlight',
        kicker: 'ARCHITECTURAL SILENT SWEEP',
        title: 'Solid Walnut & Brushed Brass Wall Clocks',
        subtitle: 'Silent sweep quartz movement for Kathmandu residences & studios',
        image: GENERATED_IMAGES.clockWalnutBrass,
        priceLabel: null,
        to: '/shop?category=wall-clock',
        ctaLabel: 'Browse Clocks',
      });
    }

    return slides;
  }, [products, settings.heroImageUrl]);

  const safeHeroIndex = heroIndex % heroSlides.length;
  const activeSlide = heroSlides[safeHeroIndex];

  useEffect(() => {
    if (heroPaused || heroSlides.length <= 1) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroSlides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [heroPaused, heroSlides.length]);

  const handWatchCount = products.filter((p) => p.category === 'hand-watch').length;
  const wallClockCount = products.filter((p) => p.category === 'wall-clock').length;
  const luxuryCount = products.filter((p) => p.category === 'luxury').length;

  const categories = [
    {
      id: 'hand-watch',
      title: 'Hand Watches',
      subtitle: 'Automatic divers & ultra-thin dress calibres',
      count: handWatchCount,
      image: GENERATED_IMAGES.watchDiverSteel,
      to: '/shop?category=hand-watch',
    },
    {
      id: 'wall-clock',
      title: 'Wall Clocks',
      subtitle: 'American walnut & obsidian silent-sweep horology',
      count: wallClockCount,
      image: GENERATED_IMAGES.clockWalnutBrass,
      to: '/shop?category=wall-clock',
    },
    {
      id: 'luxury',
      title: "Luxury & Collector's Edition",
      subtitle: 'Private Baneshwor showroom inspection available',
      count: luxuryCount,
      image: GENERATED_IMAGES.watchLuxuryGold,
      to: '/shop?category=luxury',
    },
  ];

  const trustPillars = [
    {
      icon: ShieldCheck,
      title: '100% Genuine Timepieces',
      description: 'Every serial number and movement is inspected prior to showcase release.',
    },
    {
      icon: Award,
      title: 'Official Store Warranty',
      description: 'Up to 5 years of backed movement warranty and Baneshwor servicing support.',
    },
    {
      icon: Store,
      title: 'Baneshwor In-Store Inspection',
      description: 'Try collector pieces in person daily from 6:00 AM to 9:00 PM before purchase.',
    },
    {
      icon: Truck,
      title: 'Valley-Wide Rider Delivery',
      description: 'Same-day insured hand delivery across Kathmandu, Lalitpur, and Bhaktapur.',
    },
  ];

  return (
    <main>
      {/* 1. Upgraded Editorial Hero Showcase */}
      <section className="relative overflow-hidden border-b border-white/[0.08] hero-spotlight">
        {/* Subtle Architectural Hairline Grid Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Editorial Narrative */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center space-y-6"
            >
              <div className="inline-flex items-center gap-2.5 self-start px-3.5 py-1.5 rounded-full bg-[#121215]/90 border border-white/[0.1] backdrop-blur-sm">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                </span>
                <span className="text-[11px] tracking-[0.14em] uppercase text-[#D4D4D8] font-medium">
                  {STORE_INFO.shortLocation} · Curated by {STORE_INFO.ownerName}
                </span>
              </div>

              <h1
                className="font-display font-semibold text-[#FAFAFA] leading-[1.03] tracking-tight"
                style={{
                  fontSize: 'clamp(2.55rem, 4.7vw, 4.35rem)',
                  textWrap: 'balance',
                }}
              >
                {settings.heroHeadline}
              </h1>

              <p className="text-base sm:text-[17px] text-[#A1A1AA] leading-relaxed max-w-xl">
                {settings.heroSubheadline}
              </p>

              {/* Primary & Secondary CTAs */}
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] transition-all shadow-[0_0_30px_rgba(212,175,55,0.18)] whitespace-nowrap"
                >
                  <span>Explore Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <button
                  type="button"
                  onClick={() => openViewingModal(null)}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-medium bg-[#121215]/80 border border-white/[0.14] text-[#FAFAFA] rounded-lg hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors whitespace-nowrap"
                >
                  <Calendar className="w-4 h-4 text-[#D4AF37]" />
                  <span>Book Private Viewing</span>
                </button>
              </div>

              {/* Quick Category Shortcuts */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs text-[#71717A] mr-1">Browse:</span>
                {[
                  { label: `Hand Watches (${handWatchCount})`, to: '/shop?category=hand-watch' },
                  { label: `Wall Clocks (${wallClockCount})`, to: '/shop?category=wall-clock' },
                  { label: `Luxury (${luxuryCount})`, to: '/shop?category=luxury' },
                ].map((shortcut) => (
                  <Link
                    key={shortcut.to}
                    to={shortcut.to}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs text-[#D4D4D8] bg-white/[0.03] border border-white/[0.08] rounded-md hover:border-[#D4AF37]/50 hover:text-[#D4AF37] transition-colors tabular-nums"
                  >
                    <span>{shortcut.label}</span>
                    <ArrowUpRight className="w-3 h-3 opacity-70" />
                  </Link>
                ))}
              </div>

              {/* Architectural Trust Bar */}
              <div className="pt-6 border-t border-white/[0.08] grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm sm:text-base font-semibold text-[#FAFAFA] tabular-nums">
                    6 AM – 9 PM
                  </p>
                  <p className="text-[11px] text-[#A1A1AA] mt-0.5">Open Daily</p>
                </div>
                <div>
                  <p className="text-sm sm:text-base font-semibold text-[#FAFAFA] tabular-nums">
                    Same Day
                  </p>
                  <p className="text-[11px] text-[#A1A1AA] mt-0.5">Valley Delivery</p>
                </div>
                <div>
                  <p className="text-sm sm:text-base font-semibold text-[#FAFAFA] tabular-nums">
                    Up to 5 Yrs
                  </p>
                  <p className="text-[11px] text-[#A1A1AA] mt-0.5">Store Warranty</p>
                </div>
                <div>
                  <p className="text-sm sm:text-base font-semibold text-[#FAFAFA] tabular-nums">
                    100%
                  </p>
                  <p className="text-[11px] text-[#A1A1AA] mt-0.5">Serial Verified</p>
                </div>
              </div>
            </motion.div>

            {/* Right Interactive Flagship Showcase */}
            <motion.div
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              onMouseEnter={() => setHeroPaused(true)}
              onMouseLeave={() => setHeroPaused(false)}
              onFocusCapture={() => setHeroPaused(true)}
              onBlurCapture={() => setHeroPaused(false)}
              className="lg:col-span-6 space-y-3"
            >
              <div className="relative rounded-2xl overflow-hidden border border-white/[0.12] bg-[#121215] aspect-[4/3] sm:aspect-[16/12] lg:aspect-[5/4] shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeSlide.id}
                    initial={{ opacity: 0.25, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.2 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0"
                  >
                    <WatchImage
                      src={activeSlide.image}
                      alt={activeSlide.title}
                      fallbackTitle={activeSlide.title}
                      className="w-full h-full object-cover"
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Scrims for legibility */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/30 to-transparent pointer-events-none" />
                <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#09090B]/65 to-transparent pointer-events-none" />

                {/* Top Overlay Bar: Reference Kicker & Carousel Controls */}
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center px-3 py-1 rounded-md bg-[#09090B]/75 backdrop-blur-md border border-white/[0.12] text-[11px] font-mono tracking-[0.12em] text-[#D4AF37]">
                    {activeSlide.kicker}
                  </span>

                  {heroSlides.length > 1 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setHeroIndex(
                            (prev) => (prev - 1 + heroSlides.length) % heroSlides.length,
                          )
                        }
                        aria-label="Previous flagship timepiece"
                        className="w-8 h-8 rounded-lg bg-[#09090B]/75 backdrop-blur-md border border-white/[0.14] text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] inline-flex items-center justify-center transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroIndex((prev) => (prev + 1) % heroSlides.length)}
                        aria-label="Next flagship timepiece"
                        className="w-8 h-8 rounded-lg bg-[#09090B]/75 backdrop-blur-md border border-white/[0.14] text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] inline-flex items-center justify-center transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Bottom Glass Showcase Caption */}
                <div className="absolute bottom-4 left-4 right-4 rounded-xl bg-[#09090B]/75 backdrop-blur-md border border-white/[0.1] p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-xl sm:text-2xl font-semibold text-[#FAFAFA] truncate">
                      {activeSlide.title}
                    </p>
                    <p className="text-xs text-[#A1A1AA] mt-0.5 truncate">{activeSlide.subtitle}</p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    {activeSlide.priceLabel && (
                      <span className="text-sm font-semibold text-[#D4AF37] tabular-nums whitespace-nowrap">
                        {activeSlide.priceLabel}
                      </span>
                    )}
                    <Link
                      to={activeSlide.to}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#FAFAFA] text-[#09090B] rounded-lg hover:bg-[#D4AF37] transition-colors whitespace-nowrap"
                    >
                      <span>{activeSlide.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>

              {/* Slide Selector Tabs */}
              {heroSlides.length > 1 && (
                <div className="grid grid-cols-3 gap-2.5">
                  {heroSlides.map((slide, idx) => {
                    const isSelected = idx === safeHeroIndex;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => setHeroIndex(idx)}
                        aria-label={`Preview ${slide.title}`}
                        className={`text-left p-2.5 rounded-xl border transition-all ${
                          isSelected
                            ? 'bg-[#121215] border-[#D4AF37]/50'
                            : 'bg-[#121215]/40 border-white/[0.06] hover:border-white/[0.16]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-lg overflow-hidden bg-[#0E0E11] shrink-0 border border-white/[0.08]">
                            <WatchImage
                              src={slide.image}
                              alt={slide.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p
                              className={`text-[10px] font-mono tabular-nums ${
                                isSelected ? 'text-[#D4AF37]' : 'text-[#71717A]'
                              }`}
                            >
                              0{idx + 1}
                            </p>
                            <p className="text-xs font-medium text-[#FAFAFA] truncate">
                              {slide.title}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Horology Craftsmanship Strip */}
      <div className="bg-[#0C0C0F] border-b border-white/[0.06] py-3.5 px-4 overflow-x-auto">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-6 text-[11px] font-mono tracking-[0.16em] uppercase text-[#A1A1AA] whitespace-nowrap">
          <span>Swiss &amp; Japanese Calibres</span>
          <span className="text-[#D4AF37]" aria-hidden="true">◆</span>
          <span>Sapphire Crystal</span>
          <span className="text-[#D4AF37]" aria-hidden="true">◆</span>
          <span>Silent-Sweep Wall Clocks</span>
          <span className="text-[#D4AF37]" aria-hidden="true">◆</span>
          <span>Baneshwor Private Lounge</span>
          <span className="text-[#D4AF37]" aria-hidden="true">◆</span>
          <span>Same-Day Valley Rider</span>
        </div>
      </div>

      {/* 2. Three-Category Curated Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
              Curated Departments
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold text-[#FAFAFA] mt-2"
              style={{ textWrap: 'balance' }}
            >
              Three Pillars of Timekeeping
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-sm font-medium text-[#A1A1AA] hover:text-[#D4AF37] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span>Browse Full Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={cat.to}
              className="group relative rounded-xl overflow-hidden border border-white/[0.08] hover:border-[#D4AF37]/40 bg-[#121215] aspect-[4/3] block transition-colors"
            >
              <WatchImage
                src={cat.image}
                alt={cat.title}
                fallbackTitle={cat.title}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
              <div className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#09090B]/70 backdrop-blur-sm border border-white/[0.12] flex items-center justify-center text-[#FAFAFA] group-hover:border-[#D4AF37] group-hover:text-[#D4AF37] transition-colors">
                <ArrowUpRight className="w-4 h-4" />
              </div>
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-xs text-[#D4AF37] tabular-nums">
                  {cat.count} {cat.count === 1 ? 'Piece' : 'Pieces'} Available
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#FAFAFA] mt-1 group-hover:text-[#D4AF37] transition-colors">
                  {cat.title}
                </h3>
                <p className="text-xs text-[#D4D4D8] mt-1.5 leading-relaxed">{cat.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Featured / New Arrivals Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-white/[0.08]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 pt-8">
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
              Showroom Highlights
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold text-[#FAFAFA] mt-2"
              style={{ textWrap: 'balance' }}
            >
              Featured &amp; New Arrivals
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4">
            <div
              role="tablist"
              aria-label="Filter showroom highlights by category"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#121215] border border-white/[0.08]"
            >
              {[
                { id: 'all' as const, label: 'Highlights' },
                { id: 'hand-watch' as const, label: 'Hand Watches' },
                { id: 'wall-clock' as const, label: 'Wall Clocks' },
                { id: 'luxury' as const, label: 'Luxury' },
              ].map((tab) => {
                const active = highlightFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setHighlightFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                        : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <Link
              to="/shop"
              className="text-sm font-medium text-[#FAFAFA] hover:text-[#D4AF37] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>View All {products.length} Pieces</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 4. Trust & Authenticity + Baneshwor Showroom Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        {/* Trust Pillars Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 py-12 border-y border-white/[0.08]">
          {trustPillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div key={pillar.title} className="space-y-3">
                <div className="w-9 h-9 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/25 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-[#D4AF37]" strokeWidth={1.6} />
                </div>
                <h3 className="text-sm font-semibold text-[#FAFAFA]">{pillar.title}</h3>
                <p className="text-xs text-[#A1A1AA] leading-relaxed">{pillar.description}</p>
              </div>
            );
          })}
        </div>

        {/* Showroom Location & Hours Architectural Banner */}
        <div className="mt-16 rounded-2xl border border-white/[0.08] bg-[#121215] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-between space-y-8">
            <div className="space-y-4">
              <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
                Visit Our Showroom
              </p>
              <h2
                className="font-display text-3xl sm:text-4xl font-semibold text-[#FAFAFA]"
                style={{ textWrap: 'balance' }}
              >
                Private Horology Lounge in Baneshwor, Kathmandu
              </h2>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Hosted personally by proprietor{' '}
                <span className="text-[#FAFAFA] font-medium">{STORE_INFO.ownerName}</span>. Inspect
                mechanical movements under studio light, verify serial cards, and have bracelets
                sized on the spot.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-white/[0.08] text-sm">
              <div className="space-y-1">
                <p className="text-xs text-[#71717A] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Showroom Address
                </p>
                <p className="text-[#FAFAFA] font-medium">{STORE_INFO.location}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-[#71717A] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Opening Hours
                </p>
                <p className="text-[#FAFAFA] font-medium tabular-nums">{settings.openingHours}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => openViewingModal(null)}
                className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] transition-colors whitespace-nowrap"
              >
                <Calendar className="w-4 h-4" />
                <span>Book Showroom Viewing</span>
              </button>

              <a
                href={STORE_INFO.mapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 text-xs font-medium border border-white/[0.12] text-[#FAFAFA] rounded-lg hover:border-white/30 transition-colors whitespace-nowrap"
              >
                <span>Get Directions</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <a
                href={STORE_INFO.whatsappBaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 text-xs font-medium border border-white/[0.12] text-[#D4AF37] rounded-lg hover:border-[#D4AF37] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp 9822271236</span>
              </a>
            </div>
          </div>

          {/* Architectural Vector Map of Baneshwor, Kathmandu */}
          <div className="lg:col-span-6 relative bg-[#0B0B0E] border-t lg:border-t-0 lg:border-l border-white/[0.08] min-h-[300px] flex items-center justify-center p-6">
            <svg
              viewBox="0 0 600 420"
              className="w-full h-full max-h-[380px]"
              role="img"
              aria-label="Map showing Toshal Watches showroom location in Baneshwor, Kathmandu"
            >
              <defs>
                <pattern id="grid-baneshwor" width="32" height="32" patternUnits="userSpaceOnUse">
                  <path
                    d="M 32 0 L 0 0 0 32"
                    fill="none"
                    stroke="rgba(255,255,255,0.035)"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="600" height="420" fill="#0B0B0E" />
              <rect width="600" height="420" fill="url(#grid-baneshwor)" />

              {/* Major Kathmandu Corridors */}
              <path
                d="M 0 215 L 600 205"
                stroke="rgba(212,175,55,0.28)"
                strokeWidth="7"
                fill="none"
              />
              <path
                d="M 0 215 L 600 205"
                stroke="rgba(212,175,55,0.6)"
                strokeWidth="1.2"
                strokeDasharray="6 6"
                fill="none"
              />
              <path
                d="M 295 0 L 310 420"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="5"
                fill="none"
              />
              <path
                d="M 110 420 Q 170 250 185 0"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="3"
                fill="none"
              />
              <path
                d="M 470 0 Q 495 210 535 420"
                stroke="rgba(255,255,255,0.09)"
                strokeWidth="4"
                fill="none"
              />

              {/* Landmark Labels */}
              <text x="64" y="196" fill="#71717A" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
                Maitighar / Babarmahal
              </text>
              <text x="455" y="192" fill="#71717A" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
                Tinkune · Ring Road
              </text>
              <text x="322" y="64" fill="#71717A" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
                Old Baneshwor
              </text>
              <text x="322" y="365" fill="#71717A" fontSize="11" fontFamily="Plus Jakarta Sans, sans-serif">
                Shankhamul · Patan
              </text>

              {/* Showroom Pin */}
              <circle cx="302" cy="210" r="36" fill="rgba(212,175,55,0.08)" stroke="rgba(212,175,55,0.35)" />
              <circle cx="302" cy="210" r="10" fill="#D4AF37" />
              <circle cx="302" cy="210" r="4" fill="#09090B" />

              {/* Showroom Callout Box */}
              <rect
                x="182"
                y="116"
                width="240"
                height="62"
                rx="8"
                fill="#121215"
                stroke="rgba(212,175,55,0.45)"
              />
              <text
                x="302"
                y="141"
                textAnchor="middle"
                fill="#FAFAFA"
                fontSize="13"
                fontWeight="600"
                letterSpacing="1.8"
                fontFamily="Cormorant Garamond, Georgia, serif"
              >
                TOSHAL WATCHES
              </text>
              <text
                x="302"
                y="161"
                textAnchor="middle"
                fill="#A1A1AA"
                fontSize="11"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                New Baneshwor, Kathmandu · 6 AM – 9 PM
              </text>
            </svg>
          </div>
        </div>
      </section>
    </main>
  );
}
