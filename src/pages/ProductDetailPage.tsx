import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  ZoomIn,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { WatchImage } from '../components/WatchImage';
import { ProductCard } from '../components/ProductCard';
import { STORE_INFO } from '../data/seedData';
import {
  buildProductWhatsAppUrl,
  formatNpr,
  getCategoryLabel,
  getEffectivePrice,
  isLuxuryEligible,
} from '../utils/commerce';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { products, addToCart, openViewingModal, settings } = useStore();

  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug) ?? null,
    [products, slug],
  );

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    setActiveImageIdx(0);
    setZoomed(false);
    setJustAdded(false);
  }, [slug]);

  useEffect(() => {
    if (!justAdded) return;
    const timer = window.setTimeout(() => setJustAdded(false), 1500);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  if (!product) {
    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center space-y-5">
        <h1 className="font-display text-4xl font-semibold text-[#FAFAFA]">Timepiece Not Found</h1>
        <p className="text-sm text-[#A1A1AA]">
          This reference may have been retired from the Baneshwor showroom vault.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Collection</span>
        </Link>
      </main>
    );
  }

  const effectivePrice = getEffectivePrice(product);
  const hasDiscount =
    typeof product.discountedPriceNpr === 'number' &&
    product.discountedPriceNpr > 0 &&
    product.discountedPriceNpr < product.priceNpr;
  const luxury = isLuxuryEligible(product, settings.luxuryThresholdNpr);
  const outOfStock = product.stockQuantity <= 0;
  const images = product.images.length > 0 ? product.images : [''];
  const currentImg = images[Math.min(activeImageIdx, images.length - 1)];
  const whatsappUrl = buildProductWhatsAppUrl(product);

  const relatedProducts = products
    .filter((p) => p.id !== product.id)
    .sort((a, b) => (a.category === product.category ? -1 : b.category === product.category ? 1 : 0))
    .slice(0, 3);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!zoomed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({ x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) });
  };

  const handleBuyNow = () => {
    if (outOfStock) return;
    addToCart(product, 1, false);
    navigate('/checkout');
  };

  const specRows = [
    { label: 'Brand', value: product.brand },
    { label: 'SKU Reference', value: product.sku, mono: true },
    { label: 'Case / Clock Diameter', value: product.specs.diameterMm, mono: true },
    { label: 'Movement Type', value: product.movement },
    { label: 'Water Resistance', value: product.specs.waterResistance },
    { label: 'Glass / Crystal', value: product.specs.glassType },
    { label: 'Strap / Frame Material', value: product.material },
    { label: 'Gender / Placement', value: product.gender },
    { label: 'Warranty Period', value: product.specs.warrantyPeriod },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8 flex items-center gap-2 text-xs text-[#A1A1AA]">
        <Link to="/" className="hover:text-[#FAFAFA] transition-colors">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link to="/shop" className="hover:text-[#FAFAFA] transition-colors">
          Collection
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          to={`/shop?category=${product.category}`}
          className="hover:text-[#FAFAFA] transition-colors"
        >
          {getCategoryLabel(product.category)}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[#FAFAFA] truncate">{product.title}</span>
      </nav>

      {/* Main Contiguous PDP Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Sticky Multi-Image Gallery with High-Res Zoom */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
          <div
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setZoomed(false)}
            onClick={() => setZoomed((z) => !z)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setZoomed((z) => !z);
              }
            }}
            aria-label={zoomed ? 'Exit high-resolution zoom' : 'Zoom in on timepiece photography'}
            className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#121215] border border-white/[0.08] cursor-zoom-in select-none"
          >
            <div
              className="w-full h-full transition-transform duration-200"
              style={{
                transform: zoomed ? 'scale(1.85)' : 'scale(1)',
                transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
              }}
            >
              <WatchImage
                src={currentImg}
                alt={`${product.title} view ${activeImageIdx + 1}`}
                fallbackTitle={product.title}
                className="w-full h-full object-cover"
              />
            </div>

            <span className="absolute bottom-4 right-4 px-3 py-1.5 rounded-lg bg-[#09090B]/80 border border-white/[0.12] text-xs text-[#FAFAFA] inline-flex items-center gap-1.5 pointer-events-none">
              <ZoomIn className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{zoomed ? 'Click to Reset' : 'Click to Zoom'}</span>
            </span>
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => {
                    setActiveImageIdx(idx);
                    setZoomed(false);
                  }}
                  aria-label={`Show image ${idx + 1} of ${product.title}`}
                  className={`aspect-[4/3] rounded-lg overflow-hidden border transition-colors ${
                    activeImageIdx === idx
                      ? 'border-[#D4AF37]'
                      : 'border-white/[0.08] opacity-70 hover:opacity-100'
                  }`}
                >
                  <WatchImage
                    src={imgUrl}
                    alt={`${product.title} thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sticky Contiguous Purchase Module */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center flex-wrap gap-2 text-xs text-[#A1A1AA]">
              <span className="text-[#D4AF37] font-semibold tracking-wide">{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{getCategoryLabel(product.category)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{product.sku}</span>
            </div>

            <h1
              className="font-display text-3xl sm:text-4xl font-semibold text-[#FAFAFA] leading-tight"
              style={{ textWrap: 'balance' }}
            >
              {product.title}
            </h1>

            <div className="flex items-baseline gap-3 pt-1 tabular-nums">
              <span className="text-2xl sm:text-3xl font-semibold text-[#FAFAFA]">
                {formatNpr(effectivePrice)}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-base text-[#71717A] line-through">
                    {formatNpr(product.priceNpr)}
                  </span>
                  <span className="text-xs font-medium text-[#D4AF37]">
                    Save {formatNpr(product.priceNpr - effectivePrice)}
                  </span>
                </>
              )}
            </div>

            <p className="text-xs text-[#A1A1AA] flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-[#D4AF37]" />
              {outOfStock ? (
                <span className="text-rose-400 font-medium">
                  Currently Out of Stock — Inquire on WhatsApp for restock date
                </span>
              ) : (
                <span className="tabular-nums">
                  In Stock at Baneshwor Showroom ({product.stockQuantity} available)
                </span>
              )}
            </p>
          </div>

          <p className="text-sm text-[#D4D4D8] leading-relaxed">{product.description}</p>

          {/* Dual Conversion Flow: Luxury vs Standard */}
          <div className="pt-2 space-y-3">
            {luxury ? (
              <>
                <div className="p-4 rounded-xl bg-[#121215] border border-[#D4AF37]/30 space-y-1.5">
                  <p className="text-xs font-semibold text-[#D4AF37] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Collector&apos;s Edition — Private Inspection Available</span>
                  </p>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">
                    Inspect this piece personally with {STORE_INFO.ownerName} at our Baneshwor
                    showroom (6:00 AM – 9:00 PM) or reserve online with a 10% confirmation deposit.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openViewingModal(product)}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] transition-colors"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Book In-Store Viewing at Baneshwor</span>
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={handleBuyNow}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-[#FAFAFA] text-[#09090B] rounded-lg hover:bg-white/90 disabled:bg-white/10 disabled:text-[#71717A] transition-colors"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{outOfStock ? 'Out of Stock' : 'Buy Now'}</span>
                  </button>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium border border-white/[0.14] text-[#FAFAFA] rounded-lg hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Inquire on WhatsApp</span>
                  </a>
                </div>

                {!outOfStock && (
                  <button
                    type="button"
                    onClick={() => addToCart(product, 1)}
                    className="w-full py-2.5 text-xs font-medium text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors"
                  >
                    + Add to Shopping Bag to continue browsing
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={() => {
                    addToCart(product, 1);
                    setJustAdded(true);
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] disabled:bg-white/10 disabled:text-[#71717A] transition-colors"
                >
                  {justAdded ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                  <span>
                    {outOfStock ? 'Out of Stock' : justAdded ? 'Added to Bag' : 'Add to Cart'}
                  </span>
                </button>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-medium border border-white/[0.14] text-[#FAFAFA] rounded-lg hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Order via WhatsApp (9822271236)</span>
                </a>
              </>
            )}
          </div>

          {/* Technical Specifications Table */}
          <div className="pt-6 border-t border-white/[0.08]">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A1A1AA] mb-4">
              Technical Specifications
            </h2>
            <dl className="divide-y divide-white/[0.06] border-y border-white/[0.06] text-sm">
              {specRows.map((row) => (
                <div key={row.label} className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-[#A1A1AA]">{row.label}</dt>
                  <dd
                    className={`text-[#FAFAFA] text-right font-medium ${
                      row.mono ? 'font-mono tabular-nums text-xs sm:text-sm' : ''
                    }`}
                  >
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Related Pieces */}
      {relatedProducts.length > 0 && (
        <section className="mt-24 pt-12 border-t border-white/[0.08]">
          <div className="flex items-end justify-between mb-8">
            <h2 className="font-display text-3xl font-semibold text-[#FAFAFA]">
              More from the Vault
            </h2>
            <Link to="/shop" className="text-xs text-[#D4AF37] hover:underline">
              Explore All
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
