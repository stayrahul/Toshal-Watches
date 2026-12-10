import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Calendar, Check, ShoppingBag } from 'lucide-react';
import { WatchImage } from './WatchImage';
import { useStore } from '../context/StoreContext';
import {
  formatNpr,
  getCategoryLabel,
  getEffectivePrice,
  isLuxuryEligible,
} from '../utils/commerce';
import type { Product } from '../types/store';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, openViewingModal, settings } = useStore();
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!justAdded) return;
    const timer = window.setTimeout(() => setJustAdded(false), 1400);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  const effectivePrice = getEffectivePrice(product);
  const hasDiscount =
    typeof product.discountedPriceNpr === 'number' &&
    product.discountedPriceNpr > 0 &&
    product.discountedPriceNpr < product.priceNpr;
  const savingsPercent = hasDiscount
    ? Math.round(((product.priceNpr - effectivePrice) / product.priceNpr) * 100)
    : 0;
  const luxury = isLuxuryEligible(product, settings.luxuryThresholdNpr);
  const outOfStock = product.stockQuantity <= 0;
  const primaryImg = product.images[0];
  const secondaryImg = product.images[1] || product.images[0];

  const stockLabel = outOfStock
    ? 'Out of Stock'
    : product.stockQuantity <= 3
      ? `${product.stockQuantity} left`
      : 'In Stock';

  const handleAddToCart = () => {
    if (outOfStock) return;
    addToCart(product, 1);
    setJustAdded(true);
  };

  return (
    <article className="group flex flex-col bg-[#121215] border border-white/[0.08] rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4AF37]/35">
      <Link
        to={`/product/${product.slug}`}
        className="relative block aspect-[4/3] bg-[#0E0E11] overflow-hidden"
        aria-label={`View ${product.title}`}
      >
        <WatchImage
          src={primaryImg}
          alt={product.title}
          fallbackTitle={product.title}
          className="w-full h-full object-cover transition-all duration-300 group-hover:scale-[1.03] group-hover:opacity-0"
        />
        <WatchImage
          src={secondaryImg}
          alt={`${product.title} alternate angle`}
          fallbackTitle={product.title}
          className="absolute inset-0 w-full h-full object-cover opacity-0 transition-all duration-300 group-hover:scale-[1.03] group-hover:opacity-100"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end justify-end p-3">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#FAFAFA] bg-[#09090B]/80 backdrop-blur-sm border border-white/[0.12] px-2.5 py-1 rounded-md">
            <span>Inspect</span>
            <ArrowUpRight className="w-3 h-3 text-[#D4AF37]" />
          </span>
        </div>
      </Link>

      <div className="flex-1 flex flex-col p-5">
        {/* Clean unboxed single-line metadata kicker */}
        <div className="flex items-center gap-1.5 text-xs text-[#A1A1AA] truncate">
          <span className="text-[#D4AF37] font-medium shrink-0">{product.brand}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{getCategoryLabel(product.category)}</span>
          <span aria-hidden="true">·</span>
          <span
            className={`shrink-0 ${
              outOfStock
                ? 'text-rose-400'
                : product.stockQuantity <= 3
                  ? 'text-amber-300'
                  : 'text-[#A1A1AA]'
            }`}
          >
            {stockLabel}
          </span>
        </div>

        <Link to={`/product/${product.slug}`} className="mt-2 block">
          <h3 className="text-base font-semibold text-[#FAFAFA] leading-snug group-hover:text-[#D4AF37] transition-colors line-clamp-2 min-h-[2.75rem]">
            {product.title}
          </h3>
        </Link>

        <p className="mt-1 text-xs text-[#71717A] font-mono tabular-nums truncate">
          {product.sku} · {product.movement} · {product.specs.diameterMm}
        </p>

        {/* Bottom-aligned Price + Actions block for uniform card baselines */}
        <div className="mt-auto pt-4">
          <div className="pt-4 border-t border-white/[0.06] flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2 tabular-nums min-w-0">
              <span className="text-base font-semibold text-[#FAFAFA] whitespace-nowrap">
                {formatNpr(effectivePrice)}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-xs text-[#71717A] line-through whitespace-nowrap">
                    {formatNpr(product.priceNpr)}
                  </span>
                  {savingsPercent > 0 && (
                    <span className="text-[11px] text-emerald-400 font-medium whitespace-nowrap">
                      -{savingsPercent}%
                    </span>
                  )}
                </>
              )}
            </div>
            {luxury && (
              <span className="text-[11px] text-[#D4AF37] font-medium whitespace-nowrap shrink-0">
                Viewing
              </span>
            )}
          </div>

          {/* Actions */}
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAddToCart}
              aria-label={`Add ${product.title} to bag`}
              className={`flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap min-h-[40px] ${
                justAdded
                  ? 'bg-[#D4AF37] text-[#09090B]'
                  : 'bg-[#FAFAFA] text-[#09090B] hover:bg-[#D4AF37] disabled:bg-white/10 disabled:text-[#71717A] disabled:cursor-not-allowed'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="w-3.5 h-3.5" strokeWidth={2.2} />
                  <span>Added to Bag</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>{outOfStock ? 'Sold Out' : 'Add to Bag'}</span>
                </>
              )}
            </button>

            {luxury && (
              <button
                type="button"
                onClick={() => openViewingModal(product)}
                aria-label={`Book showroom viewing for ${product.title}`}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-lg border border-white/[0.12] text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors whitespace-nowrap min-h-[40px]"
              >
                <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>View</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
