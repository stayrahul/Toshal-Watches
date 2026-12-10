import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderWhatsAppUrl,
  buildProductWhatsAppUrl,
  calculateCartTotals,
  filterAndSortProducts,
  formatNpr,
  getDeliveryFeeNpr,
  isLuxuryEligible,
  isSafeImageUrl,
  isValidShowroomTime,
  sanitizePhoneForWhatsApp,
  slugifyTitle,
} from './commerce';
import { SEED_PRODUCTS } from '../data/seedData';
import type { CatalogFilters, OrderRecord } from '../types/store';

const baseFilters: CatalogFilters = {
  category: 'all',
  brand: 'all',
  movement: 'all',
  material: 'all',
  gender: 'all',
  minPrice: null,
  maxPrice: null,
  search: '',
  sortBy: 'featured',
};

test('formatNpr formats Nepal Rupees with Indian/Nepali digit grouping', () => {
  assert.equal(formatNpr(11500), 'Rs. 11,500');
  assert.equal(formatNpr(148000), 'Rs. 1,48,000');
  assert.equal(formatNpr(0), 'Rs. 0');
});

test('isLuxuryEligible flags luxury items and items priced above Rs. 15,000', () => {
  const handWatch = SEED_PRODUCTS[0]; // Rs. 11,500
  const luxuryWatch = SEED_PRODUCTS[4]; // Rs. 1,39,500
  assert.equal(isLuxuryEligible(handWatch), false);
  assert.equal(isLuxuryEligible(luxuryWatch), true);
  assert.equal(
    isLuxuryEligible({ isLuxury: false, priceNpr: 16500, discountedPriceNpr: null }),
    true,
  );
});

test('calculateCartTotals enforces 10% luxury advance deposit when subtotal exceeds Rs. 15,000', () => {
  const luxuryTotals = calculateCartTotals(
    [{ product: SEED_PRODUCTS[4], quantity: 1 }],
    'Inside Ring Road Kathmandu',
  );
  assert.equal(luxuryTotals.subtotalNpr, 139500);
  assert.equal(luxuryTotals.deliveryFeeNpr, 0);
  assert.equal(luxuryTotals.requiresLuxuryPolicy, true);
  assert.equal(luxuryTotals.depositRequiredNpr, 13950);

  const pickupTotals = calculateCartTotals(
    [{ product: SEED_PRODUCTS[4], quantity: 1 }],
    'In-Store Pickup at Baneshwor',
  );
  assert.equal(pickupTotals.depositRequiredNpr, 0);
  assert.equal(pickupTotals.deliveryFeeNpr, 0);

  const standardTotals = calculateCartTotals(
    [{ product: SEED_PRODUCTS[1], quantity: 1 }],
    'Lalitpur',
  );
  assert.equal(standardTotals.subtotalNpr, 9600);
  assert.equal(standardTotals.deliveryFeeNpr, 200);
  assert.equal(standardTotals.requiresLuxuryPolicy, false);
  assert.equal(standardTotals.depositRequiredNpr, 0);
});

test('getDeliveryFeeNpr computes area-specific fees accurately', () => {
  assert.equal(getDeliveryFeeNpr('Inside Ring Road Kathmandu', 9000), 150);
  assert.equal(getDeliveryFeeNpr('Lalitpur', 9000), 200);
  assert.equal(getDeliveryFeeNpr('Bhaktapur', 9000), 250);
  assert.equal(getDeliveryFeeNpr('Outside Valley', 9000), 350);
  assert.equal(getDeliveryFeeNpr('In-Store Pickup at Baneshwor', 9000), 0);
});

test('filterAndSortProducts filters by category, movement, and sorts by price', () => {
  const clocks = filterAndSortProducts(SEED_PRODUCTS, {
    ...baseFilters,
    category: 'wall-clock',
  });
  assert.equal(clocks.length, 2);
  assert.ok(clocks.every((p) => p.category === 'wall-clock'));

  const sortedAsc = filterAndSortProducts(SEED_PRODUCTS, {
    ...baseFilters,
    sortBy: 'price-asc',
  });
  assert.equal(sortedAsc[0].sku, 'TW-WC-201');
  assert.equal(sortedAsc[sortedAsc.length - 1].sku, 'TW-LX-301');
});

test('WhatsApp URL builders include SKU, price, and order details', () => {
  const productUrl = buildProductWhatsAppUrl(SEED_PRODUCTS[4]);
  assert.ok(productUrl.startsWith('https://wa.me/9779822271236?text='));
  assert.ok(decodeURIComponent(productUrl).includes('TW-LX-301'));
  assert.ok(decodeURIComponent(productUrl).includes('Rs. 1,39,500'));

  const mockOrder: OrderRecord = {
    id: 'ord-1',
    orderCode: 'TW-261209-4411',
    customerName: 'Aarav Shrestha',
    customerPhone: '9841000111',
    deliveryArea: 'Inside Ring Road Kathmandu',
    fullAddress: 'New Baneshwor Chowk',
    orderNotes: '',
    paymentMethod: 'COD',
    paymentReferenceId: '',
    items: [
      {
        productId: 'tw-hw-101',
        title: 'Seiko Mariner Steel 200M',
        sku: 'TW-HW-101',
        unitPriceNpr: 11500,
        quantity: 1,
        lineTotalNpr: 11500,
        image: '',
      },
    ],
    subtotalNpr: 11500,
    deliveryFeeNpr: 150,
    depositRequiredNpr: 0,
    totalNpr: 11650,
    status: 'Pending',
    createdAt: '2026-12-09T06:00:00.000Z',
  };
  const orderUrl = buildOrderWhatsAppUrl(mockOrder);
  assert.ok(decodeURIComponent(orderUrl).includes('TW-261209-4411'));
  assert.equal(sanitizePhoneForWhatsApp('9822271236'), '9779822271236');
});

test('isValidShowroomTime enforces 6:00 AM to 9:00 PM Baneshwor hours', () => {
  assert.equal(isValidShowroomTime('06:00 AM'), true);
  assert.equal(isValidShowroomTime('09:00 PM'), true);
  assert.equal(isValidShowroomTime('02:30 PM'), true);
  assert.equal(isValidShowroomTime('05:30 AM'), false);
  assert.equal(isValidShowroomTime('09:30 PM'), false);
});

test('isSafeImageUrl blocks javascript: and data: XSS URLs while allowing local assets and https', () => {
  assert.equal(isSafeImageUrl('/src/assets/images/test.jpg'), true);
  assert.equal(isSafeImageUrl('https://res.cloudinary.com/demo/image/upload/watch.jpg'), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(slugifyTitle('Seiko Mariner Steel 200M!'), 'seiko-mariner-steel-200m');
});
