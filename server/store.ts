import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_STORE_SETTINGS, SEED_PRODUCTS } from '../src/data/seedData';
import { isSafeImageUrl, slugifyTitle } from '../src/utils/commerce';
import type {
  AppointmentRecord,
  AppointmentStatus,
  OrderRecord,
  OrderStatus,
  Product,
  StoreSettings,
} from '../src/types/store';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '..', 'data');
const storeFile = path.join(dataDir, 'store.json');

interface StoreDatabase {
  products: Product[];
  settings: StoreSettings;
  orders: OrderRecord[];
  appointments: AppointmentRecord[];
  isLiveCatalog: boolean;
}

function clampString(value: unknown, max: number): string {
  return String(value ?? '').trim().slice(0, max);
}

function sanitizeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function createInitialDb(): StoreDatabase {
  return {
    products: structuredClone(SEED_PRODUCTS),
    settings: { ...DEFAULT_STORE_SETTINGS },
    orders: [],
    appointments: [],
    isLiveCatalog: true,
  };
}

function readDb(): StoreDatabase {
  try {
    if (!fs.existsSync(storeFile)) {
      const initial = createInitialDb();
      writeDb(initial);
      return initial;
    }
    const raw = fs.readFileSync(storeFile, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreDatabase>;
    return {
      products: Array.isArray(parsed.products) ? parsed.products : structuredClone(SEED_PRODUCTS),
      settings: parsed.settings ? { ...DEFAULT_STORE_SETTINGS, ...parsed.settings } : { ...DEFAULT_STORE_SETTINGS },
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      appointments: Array.isArray(parsed.appointments) ? parsed.appointments : [],
      isLiveCatalog: parsed.isLiveCatalog ?? true,
    };
  } catch {
    return createInitialDb();
  }
}

function writeDb(db: StoreDatabase): void {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(storeFile, JSON.stringify(db, null, 2), 'utf8');
}

export function getCatalogState(): {
  products: Product[];
  settings: StoreSettings;
  isLiveCatalog: boolean;
} {
  const db = readDb();
  return {
    products: db.products,
    settings: db.settings,
    isLiveCatalog: db.isLiveCatalog,
  };
}

export function getAdminRecordsState(): {
  orders: OrderRecord[];
  appointments: AppointmentRecord[];
} {
  const db = readDb();
  return {
    orders: db.orders,
    appointments: db.appointments,
  };
}

export function seedCatalogState(): void {
  const db = readDb();
  db.products = structuredClone(SEED_PRODUCTS);
  db.settings = { ...DEFAULT_STORE_SETTINGS };
  db.isLiveCatalog = true;
  writeDb(db);
}

export function upsertProductState(
  input: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Product {
  const safeImages = (Array.isArray(input.images) ? input.images : [])
    .map((u) => String(u).trim())
    .filter((u) => isSafeImageUrl(u))
    .slice(0, 6);

  if (safeImages.length === 0) {
    throw new Error('At least one valid image URL is required.');
  }

  const db = readDb();
  const now = new Date().toISOString();
  const cleanId = existingId ? existingId.replace(/[^a-zA-Z0-9_-]/g, '') : sanitizeId('tw');
  const existingIdx = db.products.findIndex((p) => p.id === cleanId);

  const priceNpr = Math.max(0, Math.round(Number(input.priceNpr) || 0));
  const rawDiscount =
    typeof input.discountedPriceNpr === 'number' &&
    input.discountedPriceNpr > 0 &&
    input.discountedPriceNpr <= priceNpr
      ? Math.round(input.discountedPriceNpr)
      : null;

  const product: Product = {
    id: cleanId,
    title: clampString(input.title, 140),
    slug: slugifyTitle(clampString(input.slug || input.title, 120)) || sanitizeId('watch'),
    sku: clampString(input.sku, 40).toUpperCase().replace(/[^A-Z0-9-]/g, '') || 'TW-CUSTOM',
    category: input.category,
    brand: clampString(input.brand, 60),
    priceNpr,
    discountedPriceNpr: rawDiscount,
    stockQuantity: Math.max(0, Math.min(10000, Math.round(Number(input.stockQuantity) || 0))),
    isFeatured: Boolean(input.isFeatured),
    isLuxury: Boolean(input.isLuxury),
    movement: input.movement,
    material: input.material,
    gender: input.gender,
    description: clampString(input.description, 2000),
    specs: {
      diameterMm: clampString(input.specs?.diameterMm || '40 mm', 40),
      waterResistance: clampString(input.specs?.waterResistance || '50M', 60),
      glassType: clampString(input.specs?.glassType || 'Sapphire Crystal', 80),
      warrantyPeriod: clampString(
        input.specs?.warrantyPeriod || '2 Years Official Warranty',
        80,
      ),
    },
    images: safeImages,
    createdAt: existingIdx >= 0 ? db.products[existingIdx].createdAt || now : now,
    updatedAt: now,
  };

  if (existingIdx >= 0) {
    db.products[existingIdx] = product;
  } else {
    db.products.unshift(product);
  }
  db.isLiveCatalog = true;
  writeDb(db);
  return product;
}

export function toggleProductStockState(productId: string, stockQuantity: number): void {
  const db = readDb();
  const target = db.products.find((p) => p.id === productId);
  if (!target) {
    throw new Error('Timepiece not found.');
  }
  target.stockQuantity = Math.max(0, Math.min(10000, Math.round(stockQuantity)));
  target.updatedAt = new Date().toISOString();
  writeDb(db);
}

export function deleteProductState(productId: string): void {
  const db = readDb();
  db.products = db.products.filter((p) => p.id !== productId);
  writeDb(db);
}

export function createOrderState(
  order: Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt' | 'status'>,
): OrderRecord {
  const db = readDb();
  const now = new Date().toISOString();
  const record: OrderRecord = {
    id: sanitizeId('ord'),
    orderCode: clampString(order.orderCode, 32).toUpperCase().replace(/[^A-Z0-9-]/g, ''),
    customerName: clampString(order.customerName, 100),
    customerPhone: clampString(order.customerPhone, 24),
    deliveryArea: order.deliveryArea,
    fullAddress: clampString(order.fullAddress, 300),
    orderNotes: clampString(order.orderNotes ?? '', 500),
    paymentMethod: order.paymentMethod,
    paymentReferenceId: clampString(order.paymentReferenceId ?? '', 120),
    items: (Array.isArray(order.items) ? order.items : []).slice(0, 20).map((item) => ({
      productId: clampString(item.productId, 128),
      title: clampString(item.title, 140),
      sku: clampString(item.sku, 40),
      unitPriceNpr: Math.max(0, Math.round(Number(item.unitPriceNpr) || 0)),
      quantity: Math.max(1, Math.round(Number(item.quantity) || 1)),
      lineTotalNpr: Math.max(0, Math.round(Number(item.lineTotalNpr) || 0)),
      image: clampString(item.image, 500),
    })),
    subtotalNpr: Math.max(0, Math.round(Number(order.subtotalNpr) || 0)),
    deliveryFeeNpr: Math.max(0, Math.round(Number(order.deliveryFeeNpr) || 0)),
    depositRequiredNpr: Math.max(0, Math.round(Number(order.depositRequiredNpr) || 0)),
    totalNpr: Math.max(0, Math.round(Number(order.totalNpr) || 0)),
    status: 'Pending',
    createdAt: now,
    updatedAt: now,
  };
  db.orders.unshift(record);
  writeDb(db);
  return record;
}

export function updateOrderStatusState(orderId: string, status: OrderStatus): void {
  const db = readDb();
  const target = db.orders.find((o) => o.id === orderId);
  if (!target) {
    throw new Error('Order not found.');
  }
  target.status = status;
  target.updatedAt = new Date().toISOString();
  writeDb(db);
}

export function createAppointmentState(
  appointment: Omit<AppointmentRecord, 'id' | 'createdAt' | 'updatedAt' | 'status'>,
): AppointmentRecord {
  const db = readDb();
  const now = new Date().toISOString();
  const record: AppointmentRecord = {
    id: sanitizeId('appt'),
    productId: clampString(appointment.productId || 'showroom-general', 128),
    productTitle: clampString(appointment.productTitle, 160),
    productSku: clampString(appointment.productSku || 'SHOWROOM', 40),
    customerName: clampString(appointment.customerName, 100),
    customerPhone: clampString(appointment.customerPhone, 24),
    preferredDate: clampString(appointment.preferredDate, 20),
    preferredTime: clampString(appointment.preferredTime, 20),
    notes: clampString(appointment.notes ?? '', 500),
    status: 'Pending',
    createdAt: now,
    updatedAt: now,
  };
  db.appointments.unshift(record);
  writeDb(db);
  return record;
}

export function updateAppointmentState(
  appointmentId: string,
  patch: {
    status: AppointmentStatus;
    preferredDate?: string;
    preferredTime?: string;
    notes?: string;
  },
): void {
  const db = readDb();
  const target = db.appointments.find((a) => a.id === appointmentId);
  if (!target) {
    throw new Error('Appointment not found.');
  }
  target.status = patch.status;
  if (patch.preferredDate !== undefined) {
    target.preferredDate = clampString(patch.preferredDate, 20);
  }
  if (patch.preferredTime !== undefined) {
    target.preferredTime = clampString(patch.preferredTime, 20);
  }
  if (patch.notes !== undefined) {
    target.notes = clampString(patch.notes, 500);
  }
  target.updatedAt = new Date().toISOString();
  writeDb(db);
}

export function saveSettingsState(settings: StoreSettings): StoreSettings {
  const db = readDb();
  const safeHero = isSafeImageUrl(settings.heroImageUrl)
    ? clampString(settings.heroImageUrl, 500)
    : DEFAULT_STORE_SETTINGS.heroImageUrl;
  const safeQr =
    settings.qrImageUrl?.trim() && isSafeImageUrl(settings.qrImageUrl)
      ? clampString(settings.qrImageUrl, 500)
      : '';

  db.settings = {
    announcementText: clampString(settings.announcementText, 260),
    openingHours: clampString(settings.openingHours, 80),
    heroHeadline: clampString(settings.heroHeadline, 160),
    heroSubheadline: clampString(settings.heroSubheadline, 360),
    heroImageUrl: safeHero,
    codEnabled: Boolean(settings.codEnabled),
    qrImageUrl: safeQr,
    qrAccountName: clampString(settings.qrAccountName, 120),
    luxuryThresholdNpr: Math.max(
      1000,
      Math.min(10000000, Math.round(Number(settings.luxuryThresholdNpr) || 15000)),
    ),
  };
  writeDb(db);
  return db.settings;
}
