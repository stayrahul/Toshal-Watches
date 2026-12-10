import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { DEFAULT_STORE_SETTINGS, SEED_PRODUCTS } from '../data/seedData';
import { isSafeImageUrl, slugifyTitle } from '../utils/commerce';
import type {
  AppointmentRecord,
  AppointmentStatus,
  OrderRecord,
  OrderStatus,
  Product,
  StoreSettings,
} from '../types/store';

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function sanitizeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function fetchProductsFromFirestore(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(
      collection(db, path),
      where('category', 'in', ['hand-watch', 'wall-clock', 'luxury']),
      limit(100),
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      return [];
    }
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title ?? ''),
        slug: String(data.slug ?? d.id),
        sku: String(data.sku ?? ''),
        category: data.category,
        brand: String(data.brand ?? ''),
        priceNpr: Number(data.priceNpr ?? 0),
        discountedPriceNpr:
          typeof data.discountedPriceNpr === 'number' ? data.discountedPriceNpr : null,
        stockQuantity: Number(data.stockQuantity ?? 0),
        isFeatured: Boolean(data.isFeatured),
        isLuxury: Boolean(data.isLuxury),
        movement: data.movement,
        material: data.material,
        gender: data.gender,
        description: String(data.description ?? ''),
        specs: {
          diameterMm: String(data.specs?.diameterMm ?? ''),
          waterResistance: String(data.specs?.waterResistance ?? ''),
          glassType: String(data.specs?.glassType ?? ''),
          warrantyPeriod: String(data.specs?.warrantyPeriod ?? ''),
        },
        images: Array.isArray(data.images) ? data.images.map(String) : [],
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
      } satisfies Product;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchStoreSettingsFromFirestore(): Promise<StoreSettings | null> {
  const path = 'settings/store';
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      announcementText: String(data.announcementText ?? DEFAULT_STORE_SETTINGS.announcementText),
      openingHours: String(data.openingHours ?? DEFAULT_STORE_SETTINGS.openingHours),
      heroHeadline: String(data.heroHeadline ?? DEFAULT_STORE_SETTINGS.heroHeadline),
      heroSubheadline: String(data.heroSubheadline ?? DEFAULT_STORE_SETTINGS.heroSubheadline),
      heroImageUrl: String(data.heroImageUrl ?? DEFAULT_STORE_SETTINGS.heroImageUrl),
      codEnabled: Boolean(data.codEnabled ?? DEFAULT_STORE_SETTINGS.codEnabled),
      qrImageUrl: String(data.qrImageUrl ?? ''),
      qrAccountName: String(data.qrAccountName ?? DEFAULT_STORE_SETTINGS.qrAccountName),
      luxuryThresholdNpr: Number(
        data.luxuryThresholdNpr ?? DEFAULT_STORE_SETTINGS.luxuryThresholdNpr,
      ),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createOrderInFirestore(
  order: Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt' | 'status'>,
): Promise<OrderRecord> {
  const orderId = sanitizeDocId('ord');
  const path = `orders/${orderId}`;
  const cleanPayload = {
    orderCode: clampString(order.orderCode.toUpperCase().replace(/[^A-Z0-9-]/g, ''), 32),
    customerName: clampString(order.customerName, 100),
    customerPhone: clampString(order.customerPhone, 24),
    deliveryArea: order.deliveryArea,
    fullAddress: clampString(order.fullAddress, 300),
    orderNotes: clampString(order.orderNotes ?? '', 500),
    paymentMethod: order.paymentMethod,
    paymentReferenceId: clampString(order.paymentReferenceId ?? '', 120),
    items: order.items.slice(0, 20).map((item) => ({
      productId: clampString(item.productId, 128),
      title: clampString(item.title, 140),
      sku: clampString(item.sku, 40),
      unitPriceNpr: Math.max(0, Math.round(item.unitPriceNpr)),
      quantity: Math.max(1, Math.round(item.quantity)),
      lineTotalNpr: Math.max(0, Math.round(item.lineTotalNpr)),
      image: clampString(item.image, 500),
    })),
    subtotalNpr: Math.max(0, Math.round(order.subtotalNpr)),
    deliveryFeeNpr: Math.max(0, Math.round(order.deliveryFeeNpr)),
    depositRequiredNpr: Math.max(0, Math.round(order.depositRequiredNpr)),
    totalNpr: Math.max(0, Math.round(order.totalNpr)),
    status: 'Pending' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', orderId), cleanPayload);
    return {
      ...order,
      id: orderId,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createAppointmentInFirestore(
  appointment: Omit<AppointmentRecord, 'id' | 'createdAt' | 'updatedAt' | 'status'>,
): Promise<AppointmentRecord> {
  const apptId = sanitizeDocId('appt');
  const path = `appointments/${apptId}`;
  const cleanPayload = {
    productId: clampString(appointment.productId || 'showroom-general', 128),
    productTitle: clampString(appointment.productTitle, 160),
    productSku: clampString(appointment.productSku || 'SHOWROOM', 40),
    customerName: clampString(appointment.customerName, 100),
    customerPhone: clampString(appointment.customerPhone, 24),
    preferredDate: clampString(appointment.preferredDate, 20),
    preferredTime: clampString(appointment.preferredTime, 20),
    notes: clampString(appointment.notes ?? '', 500),
    status: 'Pending' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'appointments', apptId), cleanPayload);
    return {
      ...appointment,
      id: apptId,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ============================================================================
// ADMIN-ONLY OPERATIONS
// ============================================================================

export async function seedCatalogToFirestore(): Promise<void> {
  const path = 'products';
  try {
    const batch = writeBatch(db);
    for (const item of SEED_PRODUCTS) {
      const ref = doc(db, 'products', item.id);
      batch.set(ref, {
        title: item.title,
        slug: item.slug,
        sku: item.sku,
        category: item.category,
        brand: item.brand,
        priceNpr: item.priceNpr,
        discountedPriceNpr: item.discountedPriceNpr,
        stockQuantity: item.stockQuantity,
        isFeatured: item.isFeatured,
        isLuxury: item.isLuxury,
        movement: item.movement,
        material: item.material,
        gender: item.gender,
        description: item.description,
        specs: item.specs,
        images: item.images,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'settings', 'store'), {
      ...DEFAULT_STORE_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertProductInFirestore(
  input: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<Product> {
  const safeImages = input.images
    .map((u) => u.trim())
    .filter((u) => isSafeImageUrl(u))
    .slice(0, 6);

  if (safeImages.length === 0) {
    throw new Error('At least one valid image URL is required.');
  }

  const slug = slugifyTitle(input.slug || input.title) || sanitizeDocId('watch');
  const sku = clampString(input.sku.toUpperCase().replace(/[^A-Z0-9-]/g, ''), 40) || 'TW-CUSTOM';
  const docId = existingId ? existingId.replace(/[^a-zA-Z0-9_-]/g, '') : sanitizeDocId('tw');
  const path = `products/${docId}`;

  const baseFields = {
    title: clampString(input.title, 140),
    slug,
    sku,
    category: input.category,
    brand: clampString(input.brand, 60),
    priceNpr: Math.max(0, Math.round(input.priceNpr)),
    discountedPriceNpr:
      typeof input.discountedPriceNpr === 'number' &&
      input.discountedPriceNpr > 0 &&
      input.discountedPriceNpr <= input.priceNpr
        ? Math.round(input.discountedPriceNpr)
        : null,
    stockQuantity: Math.max(0, Math.min(10000, Math.round(input.stockQuantity))),
    isFeatured: Boolean(input.isFeatured),
    isLuxury: Boolean(input.isLuxury),
    movement: input.movement,
    material: input.material,
    gender: input.gender,
    description: clampString(input.description, 2000),
    specs: {
      diameterMm: clampString(input.specs.diameterMm || '40 mm', 40),
      waterResistance: clampString(input.specs.waterResistance || '50M', 60),
      glassType: clampString(input.specs.glassType || 'Sapphire Crystal', 80),
      warrantyPeriod: clampString(input.specs.warrantyPeriod || '2 Years Official Warranty', 80),
    },
    images: safeImages,
  };

  try {
    const ref = doc(db, 'products', docId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...baseFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...baseFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      ...baseFields,
      id: docId,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function toggleProductStockInFirestore(
  productId: string,
  newStockQuantity: number,
): Promise<void> {
  const path = `products/${productId}`;
  try {
    const ref = doc(db, 'products', productId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const seedMatch = SEED_PRODUCTS.find((p) => p.id === productId);
      if (seedMatch) {
        await setDoc(ref, {
          title: seedMatch.title,
          slug: seedMatch.slug,
          sku: seedMatch.sku,
          category: seedMatch.category,
          brand: seedMatch.brand,
          priceNpr: seedMatch.priceNpr,
          discountedPriceNpr: seedMatch.discountedPriceNpr,
          stockQuantity: Math.max(0, Math.round(newStockQuantity)),
          isFeatured: seedMatch.isFeatured,
          isLuxury: seedMatch.isLuxury,
          movement: seedMatch.movement,
          material: seedMatch.material,
          gender: seedMatch.gender,
          description: seedMatch.description,
          specs: seedMatch.specs,
          images: seedMatch.images,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return;
      }
    }
    await updateDoc(ref, {
      stockQuantity: Math.max(0, Math.round(newStockQuantity)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchOrdersForAdmin(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        orderCode: String(data.orderCode ?? d.id),
        customerName: String(data.customerName ?? ''),
        customerPhone: String(data.customerPhone ?? ''),
        deliveryArea: data.deliveryArea,
        fullAddress: String(data.fullAddress ?? ''),
        orderNotes: String(data.orderNotes ?? ''),
        paymentMethod: data.paymentMethod,
        paymentReferenceId: String(data.paymentReferenceId ?? ''),
        items: Array.isArray(data.items) ? data.items : [],
        subtotalNpr: Number(data.subtotalNpr ?? 0),
        deliveryFeeNpr: Number(data.deliveryFeeNpr ?? 0),
        depositRequiredNpr: Number(data.depositRequiredNpr ?? 0),
        totalNpr: Number(data.totalNpr ?? 0),
        status: data.status as OrderStatus,
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateOrderStatusInFirestore(
  orderId: string,
  status: OrderStatus,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAppointmentsForAdmin(): Promise<AppointmentRecord[]> {
  const path = 'appointments';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        productId: String(data.productId ?? ''),
        productTitle: String(data.productTitle ?? ''),
        productSku: String(data.productSku ?? ''),
        customerName: String(data.customerName ?? ''),
        customerPhone: String(data.customerPhone ?? ''),
        preferredDate: String(data.preferredDate ?? ''),
        preferredTime: String(data.preferredTime ?? ''),
        notes: String(data.notes ?? ''),
        status: data.status as AppointmentStatus,
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateAppointmentInFirestore(
  appointmentId: string,
  patch: {
    status: AppointmentStatus;
    preferredDate?: string;
    preferredTime?: string;
    notes?: string;
  },
): Promise<void> {
  const path = `appointments/${appointmentId}`;
  const updateBody: Record<string, unknown> = {
    status: patch.status,
    updatedAt: serverTimestamp(),
  };
  if (patch.preferredDate !== undefined) {
    updateBody.preferredDate = clampString(patch.preferredDate, 20);
  }
  if (patch.preferredTime !== undefined) {
    updateBody.preferredTime = clampString(patch.preferredTime, 20);
  }
  if (patch.notes !== undefined) {
    updateBody.notes = clampString(patch.notes, 500);
  }
  try {
    await updateDoc(doc(db, 'appointments', appointmentId), updateBody);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveStoreSettingsInFirestore(settings: StoreSettings): Promise<void> {
  const path = 'settings/store';
  const safeHero = isSafeImageUrl(settings.heroImageUrl)
    ? clampString(settings.heroImageUrl, 500)
    : DEFAULT_STORE_SETTINGS.heroImageUrl;
  const safeQr =
    settings.qrImageUrl.trim() && isSafeImageUrl(settings.qrImageUrl)
      ? clampString(settings.qrImageUrl, 500)
      : '';

  try {
    await setDoc(doc(db, 'settings', 'store'), {
      announcementText: clampString(settings.announcementText, 260),
      openingHours: clampString(settings.openingHours, 80),
      heroHeadline: clampString(settings.heroHeadline, 160),
      heroSubheadline: clampString(settings.heroSubheadline, 360),
      heroImageUrl: safeHero,
      codEnabled: Boolean(settings.codEnabled),
      qrImageUrl: safeQr,
      qrAccountName: clampString(settings.qrAccountName, 120),
      luxuryThresholdNpr: Math.max(1000, Math.min(10000000, Math.round(settings.luxuryThresholdNpr))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
