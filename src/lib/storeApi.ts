import type {
  AppointmentRecord,
  AppointmentStatus,
  OrderRecord,
  OrderStatus,
  Product,
  StoreSettings,
} from '../types/store';

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export async function fetchCatalogFromApi(): Promise<{
  products: Product[];
  settings: StoreSettings;
  isLiveCatalog: boolean;
}> {
  const res = await fetch('/api/catalog');
  return parseJson(res);
}

export async function submitOrderToApi(
  order: Omit<OrderRecord, 'id' | 'createdAt' | 'updatedAt' | 'status'>,
): Promise<OrderRecord> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
  });
  return parseJson(res);
}

export async function submitAppointmentToApi(
  appointment: Omit<AppointmentRecord, 'id' | 'createdAt' | 'updatedAt' | 'status'>,
): Promise<AppointmentRecord> {
  const res = await fetch('/api/appointments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(appointment),
  });
  return parseJson(res);
}

export async function fetchAdminSession(): Promise<{ authenticated: boolean }> {
  const res = await fetch('/api/admin/session', { credentials: 'same-origin' });
  return parseJson(res);
}

export async function loginAdminWithPasscode(passcode: string): Promise<{ authenticated: boolean }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ passcode }),
  });
  return parseJson(res);
}

export async function logoutAdminSession(): Promise<void> {
  const res = await fetch('/api/admin/logout', {
    method: 'POST',
    credentials: 'same-origin',
  });
  await parseJson(res);
}

export async function fetchAdminRecordsFromApi(): Promise<{
  orders: OrderRecord[];
  appointments: AppointmentRecord[];
}> {
  const res = await fetch('/api/admin/records', { credentials: 'same-origin' });
  return parseJson(res);
}

export async function seedCatalogViaApi(): Promise<void> {
  const res = await fetch('/api/admin/seed', {
    method: 'POST',
    credentials: 'same-origin',
  });
  await parseJson(res);
}

export async function upsertProductViaApi(
  input: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<Product> {
  const url = existingId ? `/api/admin/products/${encodeURIComponent(existingId)}` : '/api/admin/products';
  const res = await fetch(url, {
    method: existingId ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(input),
  });
  return parseJson(res);
}

export async function toggleProductStockViaApi(
  productId: string,
  stockQuantity: number,
): Promise<void> {
  const res = await fetch(`/api/admin/products/${encodeURIComponent(productId)}/stock`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ stockQuantity }),
  });
  await parseJson(res);
}

export async function deleteProductViaApi(productId: string): Promise<void> {
  const res = await fetch(`/api/admin/products/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
    credentials: 'same-origin',
  });
  await parseJson(res);
}

export async function updateOrderStatusViaApi(
  orderId: string,
  status: OrderStatus,
): Promise<void> {
  const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ status }),
  });
  await parseJson(res);
}

export async function updateAppointmentViaApi(
  appointmentId: string,
  patch: {
    status: AppointmentStatus;
    preferredDate?: string;
    preferredTime?: string;
    notes?: string;
  },
): Promise<void> {
  const res = await fetch(`/api/admin/appointments/${encodeURIComponent(appointmentId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(patch),
  });
  await parseJson(res);
}

export async function saveStoreSettingsViaApi(settings: StoreSettings): Promise<StoreSettings> {
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(settings),
  });
  return parseJson(res);
}
