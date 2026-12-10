import { Link } from 'react-router-dom';
import { Clock, MapPin, MessageCircle, Phone } from 'lucide-react';
import { STORE_INFO } from '../data/seedData';
import { useStore } from '../context/StoreContext';

export function Footer() {
  const { settings, openViewingModal } = useStore();

  return (
    <footer className="bg-[#0C0C0F] border-t border-white/[0.08] mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link
              to="/"
              className="font-display text-2xl font-semibold tracking-[0.14em] text-[#FAFAFA] block"
            >
              {STORE_INFO.businessName}
            </Link>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Curated hand watches, architectural silent-sweep wall clocks, and collector&apos;s
              edition timepieces in the heart of Kathmandu.
            </p>
            <p className="text-xs text-[#A1A1AA]">
              Proprietor: <span className="text-[#FAFAFA]">{STORE_INFO.ownerName}</span>
            </p>
          </div>

          {/* Collections Column */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-[#FAFAFA] tracking-wide">Collections</h2>
            <ul className="space-y-2.5 text-sm text-[#A1A1AA]">
              <li>
                <Link to="/shop" className="hover:text-[#D4AF37] transition-colors">
                  All Timepieces
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?category=hand-watch"
                  className="hover:text-[#D4AF37] transition-colors"
                >
                  Hand Watches
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?category=wall-clock"
                  className="hover:text-[#D4AF37] transition-colors"
                >
                  Wall Clocks
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?category=luxury"
                  className="hover:text-[#D4AF37] transition-colors"
                >
                  Luxury &amp; Collector&apos;s Edition
                </Link>
              </li>
            </ul>
          </div>

          {/* Showroom Details Column */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-[#FAFAFA] tracking-wide">
              Baneshwor Showroom
            </h2>
            <ul className="space-y-3 text-sm text-[#A1A1AA]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" strokeWidth={1.5} />
                <span>{STORE_INFO.location}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" strokeWidth={1.5} />
                <span className="tabular-nums">{settings.openingHours}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" strokeWidth={1.5} />
                <a
                  href={`tel:${STORE_INFO.phoneDisplay.replace(/\s+/g, '')}`}
                  className="tabular-nums hover:text-[#FAFAFA] transition-colors"
                >
                  {STORE_INFO.phoneDisplay}
                </a>
              </li>
            </ul>
          </div>

          {/* Client Services Column */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-[#FAFAFA] tracking-wide">Client Concierge</h2>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => openViewingModal(null)}
                className="block text-sm text-[#A1A1AA] hover:text-[#D4AF37] transition-colors text-left"
              >
                Book Showroom Viewing
              </button>
              <a
                href={STORE_INFO.whatsappBaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-[#D4AF37] hover:text-[#E5C65C] transition-colors"
              >
                <MessageCircle className="w-4 h-4" strokeWidth={1.6} />
                <span>WhatsApp Concierge ({STORE_INFO.phoneRaw})</span>
              </a>
              <div>
                <Link
                  to="/checkout"
                  className="text-sm text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors"
                >
                  Checkout &amp; Valley Delivery
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#71717A]">
          <p>
            © {new Date().getFullYear()} {STORE_INFO.businessName}. Proprietor:{' '}
            {STORE_INFO.ownerName} · {STORE_INFO.location}.
          </p>
          <p className="tabular-nums">
            Prices in Nepali Rupees (NPR / Rs.) · Same-Day Valley Rider Delivery
          </p>
        </div>
      </div>
    </footer>
  );
}
