import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { WatchImage } from './WatchImage';
import { calculateCartTotals, formatNpr, getEffectivePrice } from '../utils/commerce';

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, updateCartQty, removeFromCart, settings } = useStore();
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname === '/checkout' && cartOpen) {
      setCartOpen(false);
    }
  }, [pathname, cartOpen, setCartOpen]);

  useEffect(() => {
    if (!cartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;

  const totals = calculateCartTotals(
    cart,
    'Inside Ring Road Kathmandu',
    settings.luxuryThresholdNpr,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={() => setCartOpen(false)}
        aria-hidden="true"
      />

      {/* Slide-Over Panel */}
      <div className="relative z-10 w-full max-w-md bg-[#0E0E11] border-l border-white/[0.1] h-full flex flex-col">
        <div className="px-6 py-5 border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#FAFAFA]">Your Bag</h2>
            <p className="text-xs text-[#A1A1AA] tabular-nums mt-0.5">
              {totals.itemCount} {totals.itemCount === 1 ? 'timepiece' : 'timepieces'} selected
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close shopping bag"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-white/[0.1] text-[#A1A1AA] hover:text-[#FAFAFA] hover:border-white/25 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="text-sm text-[#A1A1AA]">Your shopping bag is currently empty.</p>
              <Link
                to="/shop"
                onClick={() => setCartOpen(false)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] transition-colors"
              >
                <span>Explore Collection</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            cart.map(({ product, quantity }) => {
              const unitPrice = getEffectivePrice(product);
              return (
                <div
                  key={product.id}
                  className="flex gap-4 pb-4 border-b border-white/[0.06] last:border-b-0"
                >
                  <Link
                    to={`/product/${product.slug}`}
                    onClick={() => setCartOpen(false)}
                    className="w-20 h-20 rounded-lg overflow-hidden bg-[#18181C] shrink-0 border border-white/[0.08]"
                  >
                    <WatchImage
                      src={product.images[0]}
                      alt={product.title}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/product/${product.slug}`}
                        onClick={() => setCartOpen(false)}
                        className="text-sm font-medium text-[#FAFAFA] hover:text-[#D4AF37] transition-colors line-clamp-2"
                      >
                        {product.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id)}
                        aria-label={`Remove ${product.title} from bag`}
                        className="p-1 text-[#71717A] hover:text-rose-400 transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-[#71717A] font-mono tabular-nums mt-0.5">
                      {product.sku}
                    </p>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center border border-white/[0.1] rounded-lg bg-[#121215]">
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, quantity - 1)}
                          aria-label={`Decrease quantity for ${product.title}`}
                          className="w-8 h-8 inline-flex items-center justify-center text-[#A1A1AA] hover:text-[#FAFAFA]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-medium tabular-nums text-[#FAFAFA]">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(product.id, quantity + 1)}
                          aria-label={`Increase quantity for ${product.title}`}
                          className="w-8 h-8 inline-flex items-center justify-center text-[#A1A1AA] hover:text-[#FAFAFA]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-[#FAFAFA] tabular-nums">
                        {formatNpr(unitPrice * quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-5 border-t border-white/[0.08] bg-[#121215] space-y-4">
            {totals.requiresLuxuryPolicy ? (
              <div className="p-3 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/30 flex items-start gap-2.5 text-xs text-[#E8D595]">
                <ShieldCheck className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Luxury Order Policy: Orders above {formatNpr(settings.luxuryThresholdNpr)} include
                  complimentary Kathmandu Valley delivery with a 10% advance confirmation deposit or
                  in-store Baneshwor inspection.
                </p>
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-white/[0.03] border border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                  <span>
                    Add{' '}
                    <span className="text-[#D4AF37] font-semibold tabular-nums">
                      {formatNpr(Math.max(0, settings.luxuryThresholdNpr - totals.subtotalNpr))}
                    </span>{' '}
                    more for complimentary Valley delivery
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full bg-[#D4AF37] rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.round((totals.subtotalNpr / Math.max(1, settings.luxuryThresholdNpr)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-[#A1A1AA]">
                <span>Subtotal</span>
                <span className="text-[#FAFAFA] font-semibold tabular-nums">
                  {formatNpr(totals.subtotalNpr)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#71717A]">
                <span>Delivery</span>
                <span>Calculated by Valley area at checkout</span>
              </div>
            </div>

            <Link
              to="/checkout"
              onClick={() => setCartOpen(false)}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] transition-colors"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
