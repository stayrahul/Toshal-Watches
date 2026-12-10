import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { STORE_INFO } from '../data/seedData';
import { QrPaymentCard } from '../components/QrPaymentCard';
import { WatchImage } from '../components/WatchImage';
import { createOrderInFirestore } from '../lib/storeService';
import { submitOrderToApi } from '../lib/storeApi';
import {
  buildOrderWhatsAppUrl,
  calculateCartTotals,
  formatNpr,
  generateOrderCode,
  getEffectivePrice,
} from '../utils/commerce';
import type { DeliveryArea, OrderRecord, PaymentMethod } from '../types/store';

const DELIVERY_AREAS: DeliveryArea[] = [
  'Inside Ring Road Kathmandu',
  'Lalitpur',
  'Bhaktapur',
  'Outside Valley',
  'In-Store Pickup at Baneshwor',
];

export function CheckoutPage() {
  const { cart, clearCart, settings } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryArea, setDeliveryArea] = useState<DeliveryArea>('Inside Ring Road Kathmandu');
  const [fullAddress, setFullAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [paymentReferenceId, setPaymentReferenceId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<OrderRecord | null>(null);

  const totals = calculateCartTotals(cart, deliveryArea, settings.luxuryThresholdNpr);

  // Sync valid payment method when luxury policy or delivery area changes
  useEffect(() => {
    if (deliveryArea === 'In-Store Pickup at Baneshwor') {
      if (totals.requiresLuxuryPolicy) {
        setPaymentMethod('In-Store Pickup & Inspection');
      } else if (!settings.codEnabled && paymentMethod === 'COD') {
        setPaymentMethod('eSewa / Khalti / Fonepay QR');
      }
      return;
    }

    if (totals.requiresLuxuryPolicy) {
      if (
        paymentMethod !== 'Luxury 10% Advance Deposit' &&
        paymentMethod !== 'eSewa / Khalti / Fonepay QR'
      ) {
        setPaymentMethod('Luxury 10% Advance Deposit');
      }
    } else if (!settings.codEnabled && paymentMethod === 'COD') {
      setPaymentMethod('eSewa / Khalti / Fonepay QR');
    } else if (
      paymentMethod === 'Luxury 10% Advance Deposit' ||
      paymentMethod === 'In-Store Pickup & Inspection'
    ) {
      setPaymentMethod(settings.codEnabled ? 'COD' : 'eSewa / Khalti / Fonepay QR');
    }
  }, [deliveryArea, totals.requiresLuxuryPolicy, settings.codEnabled, paymentMethod]);

  const handleDeliveryAreaChange = (nextArea: DeliveryArea) => {
    setDeliveryArea(nextArea);
    if (nextArea === 'In-Store Pickup at Baneshwor' && !fullAddress.trim()) {
      setFullAddress('Baneshwor Showroom Pickup — Kathmandu');
    }
  };

  const needsQrReference =
    paymentMethod === 'eSewa / Khalti / Fonepay QR' ||
    paymentMethod === 'Luxury 10% Advance Deposit';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (cart.length === 0) {
      setError('Your bag is empty.');
      return;
    }
    if (customerName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (customerPhone.trim().replace(/\D/g, '').length < 7) {
      setError('Please enter a valid Nepal phone number (e.g. 98XXXXXXXX).');
      return;
    }
    const resolvedAddress =
      deliveryArea === 'In-Store Pickup at Baneshwor'
        ? fullAddress.trim() || 'In-Store Pickup at Baneshwor Showroom, Kathmandu'
        : fullAddress.trim();

    if (resolvedAddress.length < 3) {
      setError('Please enter your street address or landmark.');
      return;
    }
    if (needsQrReference && paymentReferenceId.trim().length < 4) {
      setError('Please enter your eSewa / Khalti / Fonepay transaction reference ID.');
      return;
    }

    setSubmitting(true);
    try {
      const orderCode = generateOrderCode();
      const lineItems = cart.map(({ product, quantity }) => {
        const unitPriceNpr = getEffectivePrice(product);
        return {
          productId: product.id,
          title: product.title,
          sku: product.sku,
          unitPriceNpr,
          quantity,
          lineTotalNpr: unitPriceNpr * quantity,
          image: product.images[0] || '',
        };
      });

      const orderPayload = {
        orderCode,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        deliveryArea,
        fullAddress: resolvedAddress,
        orderNotes: orderNotes.trim(),
        paymentMethod,
        paymentReferenceId: paymentReferenceId.trim(),
        items: lineItems,
        subtotalNpr: totals.subtotalNpr,
        deliveryFeeNpr: totals.deliveryFeeNpr,
        depositRequiredNpr:
          paymentMethod === 'Luxury 10% Advance Deposit' ? totals.depositRequiredNpr : 0,
        totalNpr: totals.totalNpr,
      };

      const created = await submitOrderToApi(orderPayload);
      void createOrderInFirestore(orderPayload).catch(() => undefined);

      setCompletedOrder(created);
      clearCart();
    } catch {
      setError('Unable to record your order right now. Please try again or call 9822271236.');
    } finally {
      setSubmitting(false);
    }
  };

  // Instant Order Receipt View
  if (completedOrder) {
    const whatsappHref = buildOrderWhatsAppUrl(completedOrder);
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-[#121215] border border-white/[0.1] rounded-2xl p-8 sm:p-10 space-y-8">
          <div className="text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-[#D4AF37] mx-auto" strokeWidth={1.5} />
            <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
              Order Receipt Confirmed
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#FAFAFA]">
              Thank You, {completedOrder.customerName}
            </h1>
            <p className="text-sm text-[#A1A1AA]">
              Order ID:{' '}
              <span className="font-mono text-[#FAFAFA] font-semibold tabular-nums">
                {completedOrder.orderCode}
              </span>
            </p>
          </div>

          <div className="border-y border-white/[0.08] py-6 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-[#A1A1AA]">Customer Phone</span>
              <span className="text-[#FAFAFA] tabular-nums">{completedOrder.customerPhone}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#A1A1AA]">Delivery Area</span>
              <span className="text-[#FAFAFA] text-right">{completedOrder.deliveryArea}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#A1A1AA]">Address</span>
              <span className="text-[#FAFAFA] text-right">{completedOrder.fullAddress}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#A1A1AA]">Payment Method</span>
              <span className="text-[#FAFAFA] text-right">{completedOrder.paymentMethod}</span>
            </div>
            {completedOrder.paymentReferenceId && (
              <div className="flex justify-between gap-4">
                <span className="text-[#A1A1AA]">Payment Reference ID</span>
                <span className="text-[#D4AF37] font-mono tabular-nums">
                  {completedOrder.paymentReferenceId}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A1A1AA]">
              Items Ordered
            </h2>
            {completedOrder.items.map((item) => (
              <div key={item.sku} className="flex items-center justify-between gap-4 text-sm">
                <div>
                  <p className="text-[#FAFAFA] font-medium">{item.title}</p>
                  <p className="text-xs text-[#71717A] font-mono tabular-nums">
                    {item.sku} × {item.quantity}
                  </p>
                </div>
                <span className="text-[#FAFAFA] font-semibold tabular-nums">
                  {formatNpr(item.lineTotalNpr)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-white/[0.08] space-y-2 text-sm tabular-nums">
            <div className="flex justify-between text-[#A1A1AA]">
              <span>Subtotal</span>
              <span>{formatNpr(completedOrder.subtotalNpr)}</span>
            </div>
            <div className="flex justify-between text-[#A1A1AA]">
              <span>Delivery Fee</span>
              <span>
                {completedOrder.deliveryFeeNpr === 0
                  ? 'Complimentary'
                  : formatNpr(completedOrder.deliveryFeeNpr)}
              </span>
            </div>
            {completedOrder.depositRequiredNpr > 0 && (
              <div className="flex justify-between text-[#D4AF37]">
                <span>10% Advance Confirmation Deposit</span>
                <span>{formatNpr(completedOrder.depositRequiredNpr)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-semibold text-[#FAFAFA] pt-2 border-t border-white/[0.06]">
              <span>Total Amount</span>
              <span>{formatNpr(completedOrder.totalNpr)}</span>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send Order Summary on WhatsApp to {STORE_INFO.phoneRaw}</span>
            </a>
            <Link
              to="/shop"
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium border border-white/[0.12] text-[#FAFAFA] rounded-lg hover:border-white/25 transition-colors"
            >
              <span>Continue Exploring Collection</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center space-y-5">
        <h1 className="font-display text-4xl font-semibold text-[#FAFAFA]">Your Bag is Empty</h1>
        <p className="text-sm text-[#A1A1AA]">
          Select a hand watch, wall clock, or collector&apos;s edition timepiece before proceeding to
          checkout.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Browse Collection</span>
        </Link>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-10 pb-6 border-b border-white/[0.08]">
        <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
          Nepal Delivery &amp; Baneshwor Pickup
        </p>
        <h1 className="font-display text-4xl font-semibold text-[#FAFAFA] mt-2">
          Complete Your Order
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
      >
        {/* Left: Customer & Payment Details */}
        <div className="lg:col-span-7 space-y-8">
          {/* Customer Details */}
          <section className="bg-[#121215] border border-white/[0.08] rounded-2xl p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#FAFAFA]">
              1. Delivery &amp; Contact Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="checkout-name" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                  Full Name
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Pranav Adhikari"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA] placeholder:text-[#52525B]"
                />
              </div>

              <div>
                <label htmlFor="checkout-phone" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                  Phone Number (Nepal)
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="98XXXXXXXX"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA] placeholder:text-[#52525B] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="checkout-area" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Delivery Area
              </label>
              <select
                id="checkout-area"
                value={deliveryArea}
                onChange={(e) => handleDeliveryAreaChange(e.target.value as DeliveryArea)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
              >
                {DELIVERY_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="checkout-address" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Full Street Address &amp; Nearest Landmark
              </label>
              <input
                id="checkout-address"
                type="text"
                required
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="e.g. Mid-Baneshwor, near Eyeplex Mall, House 42"
                className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA] placeholder:text-[#52525B]"
              />
            </div>

            <div>
              <label htmlFor="checkout-notes" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Order Notes (Optional)
              </label>
              <textarea
                id="checkout-notes"
                rows={2}
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Preferred delivery time window, wrist size for link adjustment, or gift wrap..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA] placeholder:text-[#52525B]"
              />
            </div>
          </section>

          {/* Smart Nepal Payment Options */}
          <section className="bg-[#121215] border border-white/[0.08] rounded-2xl p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#FAFAFA]">
              2. Payment Method
            </h2>

            {totals.requiresLuxuryPolicy && (
              <div className="p-4 rounded-xl bg-[#D4AF37]/10 border border-[#D4AF37]/30 flex items-start gap-3 text-xs text-[#E8D595]">
                <ShieldCheck className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold text-[#FAFAFA]">
                    Luxury Order Confirmation Policy Active (Order exceeds{' '}
                    {formatNpr(settings.luxuryThresholdNpr)})
                  </p>
                  <p className="leading-relaxed">
                    High-value timepieces require either a 10% advance confirmation deposit (
                    <span className="font-semibold tabular-nums">
                      {formatNpr(Math.ceil(totals.totalNpr * 0.1))}
                    </span>
                    ) via eSewa/Khalti/Fonepay QR or direct In-Store Pickup &amp; Inspection at our
                    Baneshwor showroom.
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-3" role="radiogroup" aria-label="Payment Method">
              {/* Option A: Standard COD */}
              {!totals.requiresLuxuryPolicy && settings.codEnabled && (
                <label
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === 'COD'
                      ? 'border-[#D4AF37] bg-[#D4AF37]/8'
                      : 'border-white/[0.1] bg-[#09090B] hover:border-white/25'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'COD'}
                    onChange={() => setPaymentMethod('COD')}
                    className="mt-1 accent-[#D4AF37]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#FAFAFA]">Cash on Delivery (COD)</p>
                    <p className="text-xs text-[#A1A1AA] mt-0.5">
                      Inspect your timepiece upon Valley rider arrival and pay in cash or QR.
                    </p>
                  </div>
                </label>
              )}

              {/* Option B: Luxury 10% Advance Deposit */}
              {totals.requiresLuxuryPolicy && (
                <label
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                    paymentMethod === 'Luxury 10% Advance Deposit'
                      ? 'border-[#D4AF37] bg-[#D4AF37]/8'
                      : 'border-white/[0.1] bg-[#09090B] hover:border-white/25'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'Luxury 10% Advance Deposit'}
                    onChange={() => setPaymentMethod('Luxury 10% Advance Deposit')}
                    className="mt-1 accent-[#D4AF37]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#FAFAFA]">
                      10% Luxury Advance Deposit + Balance on Delivery
                    </p>
                    <p className="text-xs text-[#A1A1AA] mt-0.5 tabular-nums">
                      Pay {formatNpr(Math.ceil(totals.totalNpr * 0.1))} now via eSewa / Khalti /
                      Fonepay QR; pay remaining{' '}
                      {formatNpr(totals.totalNpr - Math.ceil(totals.totalNpr * 0.1))} on delivery.
                    </p>
                  </div>
                </label>
              )}

              {/* Option C: Full QR Payment */}
              <label
                className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                  paymentMethod === 'eSewa / Khalti / Fonepay QR'
                    ? 'border-[#D4AF37] bg-[#D4AF37]/8'
                    : 'border-white/[0.1] bg-[#09090B] hover:border-white/25'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'eSewa / Khalti / Fonepay QR'}
                  onChange={() => setPaymentMethod('eSewa / Khalti / Fonepay QR')}
                  className="mt-1 accent-[#D4AF37]"
                />
                <div>
                  <p className="text-sm font-semibold text-[#FAFAFA]">
                    Full Payment via eSewa / Khalti / Fonepay QR
                  </p>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">
                    Instant digital settlement for priority same-day dispatch across Kathmandu.
                  </p>
                </div>
              </label>

              {/* Option D: In-Store Pickup & Inspection */}
              <label
                className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                  paymentMethod === 'In-Store Pickup & Inspection'
                    ? 'border-[#D4AF37] bg-[#D4AF37]/8'
                    : 'border-white/[0.1] bg-[#09090B] hover:border-white/25'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'In-Store Pickup & Inspection'}
                  onChange={() => {
                    setPaymentMethod('In-Store Pickup & Inspection');
                    handleDeliveryAreaChange('In-Store Pickup at Baneshwor');
                  }}
                  className="mt-1 accent-[#D4AF37]"
                />
                <div>
                  <p className="text-sm font-semibold text-[#FAFAFA]">
                    In-Store Pickup &amp; Inspection at Baneshwor
                  </p>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">
                    Reserve your piece and settle in person at {STORE_INFO.location} (6 AM – 9 PM).
                  </p>
                </div>
              </label>
            </div>

            {/* QR Code & Transaction Ref Field */}
            {needsQrReference && (
              <div className="space-y-4 pt-2">
                <QrPaymentCard
                  qrImageUrl={settings.qrImageUrl}
                  accountName={settings.qrAccountName}
                  amountDueNpr={
                    paymentMethod === 'Luxury 10% Advance Deposit'
                      ? Math.ceil(totals.totalNpr * 0.1)
                      : totals.totalNpr
                  }
                  amountLabel={
                    paymentMethod === 'Luxury 10% Advance Deposit'
                      ? '10% Deposit Payable Now'
                      : 'Full Amount Payable'
                  }
                />

                <div>
                  <label
                    htmlFor="checkout-payment-ref"
                    className="block text-xs font-medium text-[#D4D4D8] mb-1.5"
                  >
                    eSewa / Khalti / Fonepay Transaction Reference ID
                  </label>
                  <input
                    id="checkout-payment-ref"
                    type="text"
                    required
                    value={paymentReferenceId}
                    onChange={(e) => setPaymentReferenceId(e.target.value)}
                    placeholder="e.g. FONEPAY-89421039 or ESEWA-00AB91"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA] placeholder:text-[#52525B]"
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-[#121215] border border-white/[0.08] rounded-2xl p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-2xl font-semibold text-[#FAFAFA]">Order Summary</h2>

          <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
            {cart.map(({ product, quantity }) => (
              <div
                key={product.id}
                className="flex items-center gap-3.5 pb-4 border-b border-white/[0.06] last:border-b-0"
              >
                <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#09090B] border border-white/[0.08] shrink-0">
                  <WatchImage
                    src={product.images[0]}
                    alt={product.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#FAFAFA] truncate">{product.title}</p>
                  <p className="text-xs text-[#71717A] font-mono tabular-nums">
                    {product.sku} × {quantity}
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#FAFAFA] tabular-nums shrink-0">
                  {formatNpr(getEffectivePrice(product) * quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-white/[0.08] space-y-2.5 text-sm tabular-nums">
            <div className="flex justify-between text-[#A1A1AA]">
              <span>Subtotal</span>
              <span className="text-[#FAFAFA]">{formatNpr(totals.subtotalNpr)}</span>
            </div>
            <div className="flex justify-between text-[#A1A1AA]">
              <span>Delivery ({deliveryArea})</span>
              <span className="text-[#FAFAFA]">
                {totals.deliveryFeeNpr === 0 ? 'Complimentary' : formatNpr(totals.deliveryFeeNpr)}
              </span>
            </div>
            {paymentMethod === 'Luxury 10% Advance Deposit' && (
              <div className="flex justify-between text-[#D4AF37]">
                <span>10% Advance Deposit Due Now</span>
                <span className="font-semibold">
                  {formatNpr(Math.ceil(totals.totalNpr * 0.1))}
                </span>
              </div>
            )}
            <div className="flex justify-between text-base font-semibold text-[#FAFAFA] pt-3 border-t border-white/[0.08]">
              <span>Total (NPR)</span>
              <span>{formatNpr(totals.totalNpr)}</span>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3.5 py-2.5"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-6 text-sm font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Confirming Order...' : 'Place Order & Generate Receipt'}
          </button>

          <div className="space-y-2 pt-2 text-xs text-[#71717A]">
            <p className="flex items-center gap-2">
              <Truck className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              <span>Same-day Kathmandu Valley rider delivery for orders before 5:00 PM.</span>
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
              <span>
                {STORE_INFO.businessName} · {STORE_INFO.location} ({STORE_INFO.phoneRaw})
              </span>
            </p>
          </div>
        </aside>
      </form>
    </main>
  );
}
