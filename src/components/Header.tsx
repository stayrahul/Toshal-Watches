import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Calendar, Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { STORE_INFO } from '../data/seedData';

export function Header() {
  const { settings, cart, setCartOpen, openViewingModal } = useStore();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const navLinks = [
    { label: 'Collection', to: '/shop' },
    { label: 'Hand Watches', to: '/shop?category=hand-watch' },
    { label: 'Wall Clocks', to: '/shop?category=wall-clock' },
    { label: 'Luxury', to: '/shop?category=luxury' },
  ];

  const isLinkActive = (to: string) => {
    const currentFull = `${location.pathname}${location.search}`;
    if (to === '/shop') return location.pathname === '/shop' && !location.search;
    return currentFull === to;
  };

  return (
    <>
      {/* Static Slim Announcement Bar */}
      <div className="bg-[#121215] border-b border-white/[0.08] px-4 py-2 text-center">
        <p className="text-xs text-[#D4D4D8] tracking-[0.02em] leading-snug max-w-6xl mx-auto truncate">
          {settings.announcementText}
        </p>
      </div>

      {/* Sticky 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#09090B]/92 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 md:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            className="font-display text-base sm:text-xl lg:text-2xl font-semibold tracking-[0.1em] sm:tracking-[0.14em] text-[#FAFAFA] hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
          >
            {STORE_INFO.businessName}
          </Link>

          {/* Zone 2: Concise Storefront Navigation Links (No Admin Link) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A1A1AA]"
          >
            {navLinks.map((item) => {
              const active = isLinkActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
                    active
                      ? 'text-[#FAFAFA] border-[#D4AF37]'
                      : 'border-transparent hover:text-[#FAFAFA] hover:border-white/25'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Concierge Viewing + Bag + Mobile Menu */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openViewingModal(null)}
              className="hidden lg:inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-white/[0.12] text-[#FAFAFA] rounded-lg hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" strokeWidth={1.75} />
              <span>Book Viewing</span>
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Open shopping bag with ${itemCount} items`}
              className="relative inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 text-xs font-semibold tracking-wide bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
              <span>Bag</span>
              <span className="tabular-nums">({itemCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-white/[0.12] text-[#FAFAFA] hover:border-white/25 transition-colors shrink-0"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-white/[0.08] bg-[#121215] px-4 py-3 space-y-1"
          >
            {navLinks.map((item) => {
              const active = isLinkActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3 py-3 text-sm font-medium rounded-lg transition-colors ${
                    active
                      ? 'bg-[#D4AF37]/12 text-[#D4AF37]'
                      : 'text-[#FAFAFA] hover:text-[#D4AF37] hover:bg-white/[0.03]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openViewingModal(null);
              }}
              className="w-full mt-2 flex items-center justify-center gap-2 px-3 py-3 text-xs font-semibold border border-[#D4AF37]/40 text-[#D4AF37] rounded-lg hover:bg-[#D4AF37]/10 transition-colors"
            >
              <Calendar className="w-4 h-4" />
              <span>Book Baneshwor Showroom Viewing</span>
            </button>
          </nav>
        )}
      </header>
    </>
  );
}
