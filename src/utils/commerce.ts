import type {
  CartItem,
  CatalogFilters,
  DeliveryArea,
  OrderRecord,
  Product,
  ProductCategory,
} from '../types/store';

export const LUXURY_THRESHOLD_NPR = 15000;
export const WHATSAPP_NUMBER = '9779822271236';

export function getEffectivePrice(product: Pick<Product, 'priceNpr' | 'discountedPriceNpr'>): number {
  if (
    typeof product.discountedPriceNpr === 'number' &&
    product.discountedPriceNpr > 0 &&
    product.discountedPriceNpr < product.priceNpr
  ) {
    return product.discountedPriceNpr;
  }
  return product.priceNpr;
}

export function formatNpr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rs. ${safe.toLocaleString('en-IN')}`;
}

export function isLuxuryEligible(
  product: Pick<Product, 'isLuxury' | 'priceNpr' | 'discountedPriceNpr'>,
  threshold = LUXURY_THRESHOLD_NPR,
): boolean {
  return product.isLuxury || getEffectivePrice(product) > threshold;
}

export function getCategoryLabel(category: ProductCategory): string {
  switch (category) {
    case 'hand-watch':
      return 'Hand Watch';
    case 'wall-clock':
      return 'Wall Clock';
    case 'luxury':
      return 'Luxury Edition';
  }
}

export function getDeliveryFeeNpr(area: DeliveryArea, subtotalNpr: number): number {
  if (area === 'In-Store Pickup at Baneshwor') return 0;
  if (subtotalNpr >= LUXURY_THRESHOLD_NPR && area !== 'Outside Valley') return 0;
  switch (area) {
    case 'Inside Ring Road Kathmandu':
      return 150;
    case 'Lalitpur':
      return 200;
    case 'Bhaktapur':
      return 250;
    case 'Outside Valley':
      return 350;
  }
}

export interface CartTotals {
  subtotalNpr: number;
  deliveryFeeNpr: number;
  totalNpr: number;
  requiresLuxuryPolicy: boolean;
  depositRequiredNpr: number;
  itemCount: number;
}

export function calculateCartTotals(
  items: CartItem[],
  deliveryArea: DeliveryArea,
  threshold = LUXURY_THRESHOLD_NPR,
): CartTotals {
  const subtotalNpr = items.reduce(
    (sum, item) => sum + getEffectivePrice(item.product) * item.quantity,
    0,
  );
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const deliveryFeeNpr = items.length > 0 ? getDeliveryFeeNpr(deliveryArea, subtotalNpr) : 0;
  const totalNpr = subtotalNpr + deliveryFeeNpr;
  const hasLuxuryItem = items.some((i) => isLuxuryEligible(i.product, threshold));
  const requiresLuxuryPolicy = subtotalNpr > threshold || hasLuxuryItem;
  const depositRequiredNpr =
    requiresLuxuryPolicy && deliveryArea !== 'In-Store Pickup at Baneshwor'
      ? Math.ceil(totalNpr * 0.1)
      : 0;

  return {
    subtotalNpr,
    deliveryFeeNpr,
    totalNpr,
    requiresLuxuryPolicy,
    depositRequiredNpr,
    itemCount,
  };
}

export function filterAndSortProducts(products: Product[], filters: CatalogFilters): Product[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = products.filter((product) => {
    if (filters.category !== 'all' && product.category !== filters.category) return false;
    if (filters.brand !== 'all' && product.brand !== filters.brand) return false;
    if (filters.movement !== 'all' && product.movement !== filters.movement) return false;
    if (filters.material !== 'all' && product.material !== filters.material) return false;
    if (filters.gender !== 'all' && product.gender !== filters.gender) return false;

    const price = getEffectivePrice(product);
    if (filters.minPrice !== null && price < filters.minPrice) return false;
    if (filters.maxPrice !== null && price > filters.maxPrice) return false;

    if (query.length > 0) {
      const hay = `${product.title} ${product.brand} ${product.sku} ${product.description}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case 'price-asc':
        return getEffectivePrice(a) - getEffectivePrice(b);
      case 'price-desc':
        return getEffectivePrice(b) - getEffectivePrice(a);
      case 'newest':
        return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
      case 'featured':
      default:
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        return getEffectivePrice(b) - getEffectivePrice(a);
    }
  });
}

export function generateOrderCode(now = new Date()): string {
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `TW-${yy}${mm}${dd}-${rand}`;
}

export function slugifyTitle(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export function sanitizePhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('977')) return digits;
  if (digits.length === 10 && digits.startsWith('9')) return `977${digits}`;
  return digits;
}

export function buildProductWhatsAppUrl(product: Product): string {
  const price = formatNpr(getEffectivePrice(product));
  const msg = [
    `Namaste TOSHAL WATCHES,`,
    `I would like to inquire about / order this timepiece:`,
    `• Watch: ${product.title}`,
    `• Brand: ${product.brand}`,
    `• SKU: ${product.sku}`,
    `• Price: ${price}`,
    `Please confirm availability at your Baneshwor showroom.`,
  ].join('\n');
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
}

export function buildOrderWhatsAppUrl(order: OrderRecord): string {
  const lines = order.items.map(
    (item) => `• ${item.title} (${item.sku}) × ${item.quantity} — ${formatNpr(item.lineTotalNpr)}`,
  );
  const msg = [
    `Namaste TOSHAL WATCHES (Baneshwor),`,
    `New Order Confirmation:`,
    `Order ID: ${order.orderCode}`,
    `Customer: ${order.customerName} (${order.customerPhone})`,
    `Delivery Area: ${order.deliveryArea}`,
    `Address: ${order.fullAddress}`,
    `Payment: ${order.paymentMethod}${order.paymentReferenceId ? ` (Ref: ${order.paymentReferenceId})` : ''}`,
    ``,
    `Items:`,
    ...lines,
    ``,
    `Total: ${formatNpr(order.totalNpr)}`,
    order.depositRequiredNpr > 0
      ? `10% Luxury Advance Deposit: ${formatNpr(order.depositRequiredNpr)}`
      : null,
    order.orderNotes ? `Notes: ${order.orderNotes}` : null,
  ]
    .filter(Boolean)
    .join('\n');
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
}

export function buildCustomerWhatsAppUrl(phone: string, message: string): string {
  const normalized = sanitizePhoneForWhatsApp(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function isValidShowroomTime(timeLabel: string): boolean {
  const match = timeLabel.trim().match(/^(0?[1-9]|1[0-2]):([0-5][0-9])\s?(AM|PM)$/i);
  if (!match) return false;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3].toUpperCase();
  if (period === 'AM' && hours === 12) hours = 0;
  if (period === 'PM' && hours !== 12) hours += 12;
  const totalMinutes = hours * 60 + minutes;
  return totalMinutes >= 6 * 60 && totalMinutes <= 21 * 60;
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
