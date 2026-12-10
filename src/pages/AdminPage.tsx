import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  Database,
  Edit3,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  Settings,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { GENERATED_IMAGES, SHOWROOM_TIME_SLOTS, STORE_INFO } from '../data/seedData';
import {
  deleteProductViaApi,
  fetchAdminRecordsFromApi,
  saveStoreSettingsViaApi,
  seedCatalogViaApi,
  toggleProductStockViaApi,
  updateAppointmentViaApi,
  updateOrderStatusViaApi,
  upsertProductViaApi,
} from '../lib/storeApi';
import {
  buildCustomerWhatsAppUrl,
  formatNpr,
  getCategoryLabel,
  getEffectivePrice,
  slugifyTitle,
} from '../utils/commerce';
import { WatchImage } from '../components/WatchImage';
import type {
  AppointmentRecord,
  AppointmentStatus,
  GenderType,
  MaterialType,
  MovementType,
  OrderRecord,
  OrderStatus,
  Product,
  ProductCategory,
  StoreSettings,
} from '../types/store';

type AdminTab = 'overview' | 'products' | 'orders' | 'appointments' | 'settings';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  'Pending',
  'Approved',
  'Rescheduled',
  'Completed',
  'Cancelled',
];

const EMPTY_PRODUCT_FORM: Omit<Product, 'id' | 'createdAt' | 'updatedAt'> = {
  title: '',
  slug: '',
  sku: 'TW-HW-',
  category: 'hand-watch',
  brand: '',
  priceNpr: 12000,
  discountedPriceNpr: null,
  stockQuantity: 5,
  isFeatured: false,
  isLuxury: false,
  movement: 'Automatic',
  material: 'Stainless Steel',
  gender: 'Men',
  description: '',
  specs: {
    diameterMm: '40 mm',
    waterResistance: '100M / 10 ATM',
    glassType: 'Sapphire Crystal',
    warrantyPeriod: '2 Years Official Store Warranty',
  },
  images: [GENERATED_IMAGES.watchDiverSteel],
};

export function AdminPage() {
  const {
    authReady,
    isAdmin,
    loginWithPasscode,
    logoutAdmin,
    products,
    isUsingLiveCatalog,
    refreshCatalog,
    settings,
    refreshSettings,
  } = useStore();

  const [passcodeInput, setPasscodeInput] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [submittingPasscode, setSubmittingPasscode] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] =
    useState<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>>(EMPTY_PRODUCT_FORM);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<StoreSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  // Reschedule state
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('11:30 AM');

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setErrorMsg(null);
    setTimeout(() => setFeedback(null), 4000);
  };

  const loadAdminRecords = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingAdminData(true);
    setErrorMsg(null);
    try {
      const { orders: fetchedOrders, appointments: fetchedAppointments } =
        await fetchAdminRecordsFromApi();
      setOrders(fetchedOrders);
      setAppointments(fetchedAppointments);
    } catch {
      setErrorMsg('Unable to load live orders or appointments. Please retry.');
    } finally {
      setLoadingAdminData(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && isAdmin) {
      loadAdminRecords();
    }
  }, [authReady, isAdmin, loadAdminRecords]);

  // Auth Gate
  if (!authReady) {
    return (
      <main className="max-w-md mx-auto px-4 py-24 text-center">
        <p className="text-sm text-[#A1A1AA]">Verifying showroom administrator session...</p>
      </main>
    );
  }

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcodeInput.trim()) {
      setErrorMsg('Please enter the showroom passcode.');
      return;
    }
    setSubmittingPasscode(true);
    setErrorMsg(null);
    try {
      await loginWithPasscode(passcodeInput);
      setPasscodeInput('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Incorrect showroom passcode. Please try again.',
      );
    } finally {
      setSubmittingPasscode(false);
    }
  };

  if (!isAdmin) {
    return (
      <main className="max-w-lg mx-auto px-4 sm:px-6 py-20">
        <div className="bg-[#121215] border border-white/[0.1] rounded-2xl p-8 sm:p-10 space-y-6">
          <div className="text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#D4AF37]/10 border border-[#D4AF37]/30 flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5 text-[#D4AF37]" />
            </div>

            <div className="space-y-2">
              <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
                Owner Portal · {STORE_INFO.businessName}
              </p>
              <h1 className="font-display text-3xl font-semibold text-[#FAFAFA]">
                Passcode Protected Console
              </h1>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Enter the showroom passcode to manage inventory, orders, Baneshwor viewings, and
                storefront settings for <span className="text-[#FAFAFA]">{STORE_INFO.ownerName}</span>.
              </p>
            </div>
          </div>

          <form onSubmit={handlePasscodeSubmit} className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="admin-passcode"
                className="block text-xs font-medium uppercase tracking-[0.12em] text-[#A1A1AA]"
              >
                Showroom Passcode
              </label>
              <div className="relative">
                <input
                  id="admin-passcode"
                  type={showPasscode ? 'text' : 'password'}
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  autoComplete="current-password"
                  autoFocus
                  placeholder="Enter admin passcode"
                  className="w-full px-4 py-3 pr-11 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((v) => !v)}
                  aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#71717A] hover:text-[#FAFAFA] transition-colors"
                >
                  {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3.5 py-2.5"
              >
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submittingPasscode}
              className="w-full py-3.5 px-6 text-sm font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] disabled:opacity-60 transition-colors"
            >
              {submittingPasscode ? 'Verifying Passcode...' : 'Unlock Showroom Console'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  // Computed Overview KPIs
  const totalRevenueNpr = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalNpr, 0);
  const pendingOrdersCount = orders.filter((o) => o.status === 'Pending').length;
  const lowStockProducts = products.filter((p) => p.stockQuantity <= 3);
  const upcomingAppointments = appointments.filter(
    (a) => a.status === 'Pending' || a.status === 'Approved' || a.status === 'Rescheduled',
  );

  // Handlers
  const handleSeedDatabase = async () => {
    try {
      await seedCatalogViaApi();
      await refreshCatalog();
      await refreshSettings();
      showToast('Synced initial 6 watches and store settings.');
    } catch {
      setErrorMsg('Failed to sync initial catalog. Verify passcode session.');
    }
  };

  const openCreateProduct = () => {
    setEditingProductId(null);
    setProductForm({
      ...EMPTY_PRODUCT_FORM,
      sku: `TW-HW-${Math.floor(100 + Math.random() * 899)}`,
    });
    setImageUrlInput('');
    setProductModalOpen(true);
  };

  const openEditProduct = (product: Product) => {
    setEditingProductId(product.id);
    setProductForm({
      title: product.title,
      slug: product.slug,
      sku: product.sku,
      category: product.category,
      brand: product.brand,
      priceNpr: product.priceNpr,
      discountedPriceNpr: product.discountedPriceNpr,
      stockQuantity: product.stockQuantity,
      isFeatured: product.isFeatured,
      isLuxury: product.isLuxury,
      movement: product.movement,
      material: product.material,
      gender: product.gender,
      description: product.description,
      specs: { ...product.specs },
      images: [...product.images],
    });
    setImageUrlInput('');
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    setErrorMsg(null);
    try {
      await upsertProductViaApi(productForm, editingProductId ?? undefined);
      await refreshCatalog();
      setProductModalOpen(false);
      showToast(editingProductId ? 'Timepiece updated in inventory.' : 'New timepiece published.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save timepiece.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleStock = async (product: Product) => {
    const nextQty = product.stockQuantity > 0 ? 0 : 5;
    try {
      await toggleProductStockViaApi(product.id, nextQty);
      await refreshCatalog();
      showToast(
        nextQty === 0
          ? `${product.title} marked Out of Stock.`
          : `${product.title} restored to In Stock (${nextQty}).`,
      );
    } catch {
      setErrorMsg('Could not update stock status.');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteProductViaApi(productId);
      await refreshCatalog();
      setConfirmDeleteId(null);
      showToast('Timepiece removed from catalog.');
    } catch {
      setErrorMsg('Failed to remove timepiece.');
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    try {
      await updateOrderStatusViaApi(orderId, status);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
      showToast(`Order status updated to ${status}.`);
    } catch {
      setErrorMsg('Failed to update order status.');
    }
  };

  const handleAppointmentStatusChange = async (
    appointmentId: string,
    status: AppointmentStatus,
  ) => {
    try {
      await updateAppointmentViaApi(appointmentId, { status });
      setAppointments((prev) => prev.map((a) => (a.id === appointmentId ? { ...a, status } : a)));
      showToast(`Appointment marked ${status}.`);
    } catch {
      setErrorMsg('Failed to update appointment.');
    }
  };

  const handleSaveReschedule = async (appointmentId: string) => {
    try {
      await updateAppointmentViaApi(appointmentId, {
        status: 'Rescheduled',
        preferredDate: rescheduleDate,
        preferredTime: rescheduleTime,
      });
      setAppointments((prev) =>
        prev.map((a) =>
          a.id === appointmentId
            ? {
                ...a,
                status: 'Rescheduled',
                preferredDate: rescheduleDate,
                preferredTime: rescheduleTime,
              }
            : a,
        ),
      );
      setRescheduleId(null);
      showToast('Appointment rescheduled.');
    } catch {
      setErrorMsg('Could not reschedule appointment.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveStoreSettingsViaApi(settingsForm);
      await refreshSettings();
      showToast('Storefront settings saved live.');
    } catch {
      setErrorMsg('Failed to save store settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    [
      { id: 'overview', label: 'Overview', icon: Database },
      { id: 'products', label: 'Products', icon: Package },
      { id: 'orders', label: 'Orders', icon: ShoppingBag },
      { id: 'appointments', label: 'Appointments', icon: Calendar },
      { id: 'settings', label: 'Settings', icon: Settings },
    ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Admin Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div>
          <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
            Showroom Administration · {STORE_INFO.ownerName}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#FAFAFA] mt-1">
            {STORE_INFO.businessName} Console
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isUsingLiveCatalog && (
            <button
              type="button"
              onClick={handleSeedDatabase}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] transition-colors whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Sync 6 Seed Watches to Live DB</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              refreshCatalog();
              loadAdminRecords();
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium border border-white/[0.12] rounded-lg text-[#FAFAFA] hover:border-white/25 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingAdminData ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => logoutAdmin()}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium border border-white/[0.12] rounded-lg text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Lock Console</span>
          </button>
        </div>
      </div>

      {/* Tab Bar */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="flex items-center gap-1 p-1 bg-[#121215] border border-white/[0.08] rounded-xl overflow-x-auto"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                  : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-[#D4AF37]/12 border border-[#D4AF37]/30 text-xs text-[#E8D595] flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-[#D4AF37]" />
          <span>{feedback}</span>
        </div>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300"
        >
          {errorMsg}
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <section className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-[#121215] border border-white/[0.08] rounded-xl p-5 space-y-1.5">
              <p className="text-xs text-[#A1A1AA]">Total Revenue (NPR)</p>
              <p className="text-2xl font-semibold text-[#D4AF37] tabular-nums">
                {formatNpr(totalRevenueNpr)}
              </p>
            </div>
            <div className="bg-[#121215] border border-white/[0.08] rounded-xl p-5 space-y-1.5">
              <p className="text-xs text-[#A1A1AA]">Pending Orders</p>
              <p className="text-2xl font-semibold text-[#FAFAFA] tabular-nums">
                {pendingOrdersCount}
              </p>
            </div>
            <div className="bg-[#121215] border border-white/[0.08] rounded-xl p-5 space-y-1.5">
              <p className="text-xs text-[#A1A1AA]">Total Products</p>
              <p className="text-2xl font-semibold text-[#FAFAFA] tabular-nums">
                {products.length}
              </p>
            </div>
            <div className="bg-[#121215] border border-white/[0.08] rounded-xl p-5 space-y-1.5">
              <p className="text-xs text-[#A1A1AA]">Low / Out-of-Stock</p>
              <p className="text-2xl font-semibold text-amber-400 tabular-nums">
                {lowStockProducts.length}
              </p>
            </div>
            <div className="bg-[#121215] border border-white/[0.08] rounded-xl p-5 space-y-1.5">
              <p className="text-xs text-[#A1A1AA]">Upcoming Viewings</p>
              <p className="text-2xl font-semibold text-[#FAFAFA] tabular-nums">
                {upcomingAppointments.length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Low Stock Alerts */}
            <div className="bg-[#121215] border border-white/[0.08] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[#FAFAFA]">
                  Low &amp; Out-of-Stock Alerts
                </h2>
                <AlertTriangle className="w-4 h-4 text-amber-400" />
              </div>
              {lowStockProducts.length === 0 ? (
                <p className="text-xs text-[#A1A1AA]">All catalog items have healthy inventory.</p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {lowStockProducts.map((p) => (
                    <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#FAFAFA] truncate">{p.title}</p>
                        <p className="text-xs text-[#71717A] font-mono tabular-nums">{p.sku}</p>
                      </div>
                      <span
                        className={`text-xs font-medium tabular-nums shrink-0 ${
                          p.stockQuantity === 0 ? 'text-rose-400' : 'text-amber-400'
                        }`}
                      >
                        {p.stockQuantity === 0 ? 'Out of Stock' : `${p.stockQuantity} left`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Upcoming Showroom Viewings */}
            <div className="bg-[#121215] border border-white/[0.08] rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[#FAFAFA]">
                  Upcoming Baneshwor Viewings
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('appointments')}
                  className="text-xs text-[#D4AF37] hover:underline"
                >
                  Manage All
                </button>
              </div>
              {upcomingAppointments.length === 0 ? (
                <p className="text-xs text-[#A1A1AA]">
                  No upcoming private viewing bookings yet.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {upcomingAppointments.slice(0, 5).map((appt) => (
                    <div key={appt.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#FAFAFA] truncate">
                          {appt.customerName} · {appt.productTitle}
                        </p>
                        <p className="text-xs text-[#A1A1AA] tabular-nums">
                          {appt.preferredDate} at {appt.preferredTime} · {appt.customerPhone}
                        </p>
                      </div>
                      <span className="text-xs text-[#D4AF37] shrink-0">{appt.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: PRODUCTS & INVENTORY */}
      {activeTab === 'products' && (
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold text-[#FAFAFA]">
              Product &amp; Inventory Management
            </h2>
            <button
              type="button"
              onClick={openCreateProduct}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add Watch / Clock</span>
            </button>
          </div>

          <div className="bg-[#121215] border border-white/[0.08] rounded-xl overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] text-xs text-[#A1A1AA]">
                <tr>
                  <th className="px-4 py-3.5 font-medium">Timepiece</th>
                  <th className="px-4 py-3.5 font-medium">SKU</th>
                  <th className="px-4 py-3.5 font-medium">Category</th>
                  <th className="px-4 py-3.5 font-medium">Price (NPR)</th>
                  <th className="px-4 py-3.5 font-medium">Stock</th>
                  <th className="px-4 py-3.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {products.map((product) => (
                  <tr key={product.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-10 rounded overflow-hidden bg-[#09090B] shrink-0">
                          <WatchImage
                            src={product.images[0]}
                            alt={product.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#FAFAFA] truncate max-w-[220px]">
                            {product.title}
                          </p>
                          <p className="text-xs text-[#71717A]">
                            {product.brand} {product.isLuxury ? '· Luxury' : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#A1A1AA] tabular-nums">
                      {product.sku}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#D4D4D8]">
                      {getCategoryLabel(product.category)}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-[#FAFAFA] tabular-nums whitespace-nowrap">
                      {formatNpr(getEffectivePrice(product))}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggleStock(product)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap tabular-nums ${
                          product.stockQuantity > 0
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                            : 'border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                        }`}
                      >
                        {product.stockQuantity > 0
                          ? `In Stock (${product.stockQuantity})`
                          : 'Out of Stock'}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditProduct(product)}
                          aria-label={`Edit ${product.title}`}
                          className="p-2 rounded-lg border border-white/[0.1] text-[#D4D4D8] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === product.id ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product.id)}
                            className="px-2.5 py-1.5 text-xs bg-rose-600 text-white rounded-lg"
                          >
                            Confirm Delete
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(product.id)}
                            aria-label={`Delete ${product.title}`}
                            className="p-2 rounded-lg border border-white/[0.1] text-[#A1A1AA] hover:border-rose-500/40 hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: ORDERS */}
      {activeTab === 'orders' && (
        <section className="space-y-5">
          <h2 className="font-display text-2xl font-semibold text-[#FAFAFA]">
            Customer Orders ({orders.length})
          </h2>

          {orders.length === 0 ? (
            <div className="bg-[#121215] border border-white/[0.08] rounded-xl p-10 text-center text-sm text-[#A1A1AA]">
              No orders placed yet. Customer orders from Checkout will appear here in real time.
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-[#121215] border border-white/[0.08] rounded-xl p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/[0.06]">
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#D4AF37] tabular-nums">
                        {order.orderCode}
                      </p>
                      <p className="text-base font-medium text-[#FAFAFA] mt-0.5">
                        {order.customerName} ·{' '}
                        <span className="tabular-nums text-[#A1A1AA]">{order.customerPhone}</span>
                      </p>
                      <p className="text-xs text-[#A1A1AA] mt-0.5">
                        {order.deliveryArea} — {order.fullAddress}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <label htmlFor={`order-status-${order.id}`} className="sr-only">
                        Status for order {order.orderCode}
                      </label>
                      <select
                        id={`order-status-${order.id}`}
                        value={order.status}
                        onChange={(e) =>
                          handleOrderStatusChange(order.id, e.target.value as OrderStatus)
                        }
                        className="px-3 py-2 text-xs bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <a
                        href={buildCustomerWhatsAppUrl(
                          order.customerPhone,
                          `Namaste ${order.customerName}, this is TOSHAL WATCHES (Baneshwor). Your order ${order.orderCode} is currently marked: ${order.status}.`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#D4AF37]/40 text-[#D4AF37] rounded-lg hover:bg-[#D4AF37]/10 transition-colors whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp Customer</span>
                      </a>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1.5">
                      <p className="text-[#71717A] font-medium">Items</p>
                      {order.items.map((item, idx) => (
                        <p key={`${item.sku}-${idx}`} className="text-[#D4D4D8] tabular-nums">
                          {item.title} ({item.sku}) × {item.quantity} —{' '}
                          {formatNpr(item.lineTotalNpr)}
                        </p>
                      ))}
                      {order.orderNotes && (
                        <p className="text-[#A1A1AA] pt-1">Note: {order.orderNotes}</p>
                      )}
                    </div>
                    <div className="space-y-1.5 md:text-right tabular-nums">
                      <p className="text-[#A1A1AA]">Payment: {order.paymentMethod}</p>
                      {order.paymentReferenceId && (
                        <p className="font-mono text-[#D4AF37]">Ref: {order.paymentReferenceId}</p>
                      )}
                      {order.depositRequiredNpr > 0 && (
                        <p className="text-[#D4AF37]">
                          10% Deposit: {formatNpr(order.depositRequiredNpr)}
                        </p>
                      )}
                      <p className="text-base font-semibold text-[#FAFAFA]">
                        Total: {formatNpr(order.totalNpr)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: APPOINTMENTS */}
      {activeTab === 'appointments' && (
        <section className="space-y-5">
          <h2 className="font-display text-2xl font-semibold text-[#FAFAFA]">
            Baneshwor Showroom Viewing Appointments ({appointments.length})
          </h2>

          {appointments.length === 0 ? (
            <div className="bg-[#121215] border border-white/[0.08] rounded-xl p-10 text-center text-sm text-[#A1A1AA]">
              No showroom viewing appointments booked yet.
            </div>
          ) : (
            <div className="space-y-4">
              {appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="bg-[#121215] border border-white/[0.08] rounded-xl p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs text-[#D4AF37] font-mono tabular-nums">
                        {appt.productSku} · {appt.preferredDate} at {appt.preferredTime}
                      </p>
                      <h3 className="text-base font-semibold text-[#FAFAFA]">
                        {appt.productTitle}
                      </h3>
                      <p className="text-xs text-[#A1A1AA]">
                        Client: <span className="text-[#FAFAFA]">{appt.customerName}</span> ·{' '}
                        <span className="tabular-nums">{appt.customerPhone}</span>
                      </p>
                      {appt.notes && (
                        <p className="text-xs text-[#71717A]">Notes: {appt.notes}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <label htmlFor={`appt-status-${appt.id}`} className="sr-only">
                        Status for appointment with {appt.customerName}
                      </label>
                      <select
                        id={`appt-status-${appt.id}`}
                        value={appt.status}
                        onChange={(e) =>
                          handleAppointmentStatusChange(
                            appt.id,
                            e.target.value as AppointmentStatus,
                          )
                        }
                        className="px-3 py-2 text-xs bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                      >
                        {APPOINTMENT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleId(appt.id);
                          setRescheduleDate(appt.preferredDate);
                          setRescheduleTime(appt.preferredTime);
                        }}
                        className="px-3 py-2 text-xs border border-white/[0.12] rounded-lg text-[#FAFAFA] hover:border-[#D4AF37]"
                      >
                        Reschedule
                      </button>

                      <a
                        href={buildCustomerWhatsAppUrl(
                          appt.customerPhone,
                          `Namaste ${appt.customerName}, this is Toshal Khatiwada from TOSHAL WATCHES (Baneshwor). Your private viewing for ${appt.productTitle} on ${appt.preferredDate} at ${appt.preferredTime} is ${appt.status}.`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-[#D4AF37]/40 text-[#D4AF37] rounded-lg hover:bg-[#D4AF37]/10"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>

                  {rescheduleId === appt.id && (
                    <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-end gap-3">
                      <div>
                        <label className="block text-xs text-[#A1A1AA] mb-1">New Date</label>
                        <input
                          type="date"
                          value={rescheduleDate}
                          onChange={(e) => setRescheduleDate(e.target.value)}
                          className="px-3 py-2 text-xs bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#A1A1AA] mb-1">
                          New Time (6 AM – 9 PM)
                        </label>
                        <select
                          value={rescheduleTime}
                          onChange={(e) => setRescheduleTime(e.target.value)}
                          className="px-3 py-2 text-xs bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                        >
                          {SHOWROOM_TIME_SLOTS.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSaveReschedule(appt.id)}
                        className="px-4 py-2 text-xs font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg"
                      >
                        Save New Slot
                      </button>
                      <button
                        type="button"
                        onClick={() => setRescheduleId(null)}
                        className="px-3 py-2 text-xs text-[#A1A1AA]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 5: STORE SETTINGS */}
      {activeTab === 'settings' && (
        <section className="max-w-3xl">
          <form
            onSubmit={handleSaveSettings}
            className="bg-[#121215] border border-white/[0.08] rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <h2 className="font-display text-2xl font-semibold text-[#FAFAFA]">
              Storefront &amp; Checkout Settings
            </h2>

            <div>
              <label htmlFor="set-announcement" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Top Announcement Bar Text
              </label>
              <input
                id="set-announcement"
                type="text"
                required
                value={settingsForm.announcementText}
                onChange={(e) =>
                  setSettingsForm((prev) => ({ ...prev, announcementText: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="set-hours" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                  Showroom Opening Hours
                </label>
                <input
                  id="set-hours"
                  type="text"
                  required
                  value={settingsForm.openingHours}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({ ...prev, openingHours: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                />
              </div>

              <div>
                <label htmlFor="set-threshold" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                  Luxury Deposit Threshold (NPR)
                </label>
                <input
                  id="set-threshold"
                  type="number"
                  min={1000}
                  value={settingsForm.luxuryThresholdNpr}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({
                      ...prev,
                      luxuryThresholdNpr: Number(e.target.value) || 15000,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA] tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="set-hero-headline" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Hero Headline
              </label>
              <input
                id="set-hero-headline"
                type="text"
                required
                value={settingsForm.heroHeadline}
                onChange={(e) =>
                  setSettingsForm((prev) => ({ ...prev, heroHeadline: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
              />
            </div>

            <div>
              <label htmlFor="set-hero-sub" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Hero Subheadline
              </label>
              <textarea
                id="set-hero-sub"
                rows={2}
                required
                value={settingsForm.heroSubheadline}
                onChange={(e) =>
                  setSettingsForm((prev) => ({ ...prev, heroSubheadline: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
              />
            </div>

            <div>
              <label htmlFor="set-hero-img" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                Hero Banner Image URL (Cloudinary / Studio Asset)
              </label>
              <input
                id="set-hero-img"
                type="text"
                required
                value={settingsForm.heroImageUrl}
                onChange={(e) =>
                  setSettingsForm((prev) => ({ ...prev, heroImageUrl: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="set-qr-name" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                  Fonepay / eSewa Merchant Label
                </label>
                <input
                  id="set-qr-name"
                  type="text"
                  required
                  value={settingsForm.qrAccountName}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({ ...prev, qrAccountName: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                />
              </div>

              <div>
                <label htmlFor="set-qr-img" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                  Fonepay / eSewa QR Image URL (Optional)
                </label>
                <input
                  id="set-qr-img"
                  type="text"
                  placeholder="https://res.cloudinary.com/..."
                  value={settingsForm.qrImageUrl}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({ ...prev, qrImageUrl: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                />
              </div>
            </div>

            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settingsForm.codEnabled}
                onChange={(e) =>
                  setSettingsForm((prev) => ({ ...prev, codEnabled: e.target.checked }))
                }
                className="accent-[#D4AF37] w-4 h-4"
              />
              <span className="text-sm text-[#FAFAFA]">
                Enable Cash on Delivery (COD) for standard orders below luxury threshold
              </span>
            </label>

            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-3 text-sm font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] disabled:opacity-60 transition-colors"
            >
              {savingSettings ? 'Saving Settings...' : 'Save Live Store Settings'}
            </button>
          </form>
        </section>
      )}

      {/* ADD / EDIT PRODUCT MODAL */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setProductModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-2xl bg-[#121215] border border-white/[0.1] rounded-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-5 border-b border-white/[0.08] flex items-center justify-between">
              <h2 id="product-modal-title" className="font-display text-2xl font-semibold text-[#FAFAFA]">
                {editingProductId ? 'Edit Timepiece' : 'Add New Timepiece'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                aria-label="Close product form"
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-white/[0.1] text-[#A1A1AA]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#D4D4D8] mb-1">Title</label>
                  <input
                    type="text"
                    required
                    value={productForm.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setProductForm((prev) => ({
                        ...prev,
                        title,
                        slug: editingProductId ? prev.slug : slugifyTitle(title),
                      }));
                    }}
                    className="w-full px-3 py-2 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#D4D4D8] mb-1">Brand</label>
                  <input
                    type="text"
                    required
                    value={productForm.brand}
                    onChange={(e) => setProductForm((prev) => ({ ...prev, brand: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#D4D4D8] mb-1">SKU</label>
                  <input
                    type="text"
                    required
                    value={productForm.sku}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, sku: e.target.value.toUpperCase() }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#D4D4D8] mb-1">Slug</label>
                  <input
                    type="text"
                    required
                    value={productForm.slug}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, slug: slugifyTitle(e.target.value) }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#D4D4D8] mb-1">Category</label>
                  <select
                    value={productForm.category}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        category: e.target.value as ProductCategory,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                  >
                    <option value="hand-watch">Hand Watch</option>
                    <option value="wall-clock">Wall Clock</option>
                    <option value="luxury">Luxury Edition</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#D4D4D8] mb-1">Price (NPR)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={productForm.priceNpr}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, priceNpr: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#D4D4D8] mb-1">
                    Discounted Price (Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={productForm.discountedPriceNpr ?? ''}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        discountedPriceNpr: e.target.value ? Number(e.target.value) : null,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#D4D4D8] mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={productForm.stockQuantity}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        stockQuantity: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA] tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#D4D4D8] mb-1">Movement</label>
                  <select
                    value={productForm.movement}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        movement: e.target.value as MovementType,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                  >
                    <option value="Automatic">Automatic</option>
                    <option value="Quartz">Quartz</option>
                    <option value="Mechanical">Mechanical</option>
                    <option value="Silent Sweep">Silent Sweep</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#D4D4D8] mb-1">Material</label>
                  <select
                    value={productForm.material}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        material: e.target.value as MaterialType,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                  >
                    <option value="Stainless Steel">Stainless Steel</option>
                    <option value="Leather">Leather</option>
                    <option value="Silicone">Silicone</option>
                    <option value="Wood">Wood</option>
                    <option value="Metal">Metal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#D4D4D8] mb-1">Gender / Placement</label>
                  <select
                    value={productForm.gender}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        gender: e.target.value as GenderType,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                  >
                    <option value="Men">Men</option>
                    <option value="Women">Women</option>
                    <option value="Unisex">Unisex</option>
                    <option value="Home/Office">Home/Office</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#D4D4D8] mb-1">Case / Clock Diameter</label>
                  <input
                    type="text"
                    required
                    value={productForm.specs.diameterMm}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        specs: { ...prev.specs, diameterMm: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#D4D4D8] mb-1">Water Resistance</label>
                  <input
                    type="text"
                    required
                    value={productForm.specs.waterResistance}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        specs: { ...prev.specs, waterResistance: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#D4D4D8] mb-1">Glass / Crystal</label>
                  <input
                    type="text"
                    required
                    value={productForm.specs.glassType}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        specs: { ...prev.specs, glassType: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#D4D4D8] mb-1">Warranty Period</label>
                  <input
                    type="text"
                    required
                    value={productForm.specs.warrantyPeriod}
                    onChange={(e) =>
                      setProductForm((prev) => ({
                        ...prev,
                        specs: { ...prev.specs, warrantyPeriod: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#D4D4D8] mb-1">Description</label>
                <textarea
                  rows={3}
                  required
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                />
              </div>

              {/* Multi-Image Manager */}
              <div className="space-y-2">
                <label className="block text-xs text-[#D4D4D8]">
                  Product Images (Cloudinary / HTTPS URLs, up to 6)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="https://res.cloudinary.com/.../watch.jpg"
                    className="flex-1 px-3 py-2 text-xs bg-[#09090B] border border-white/[0.12] rounded-lg text-[#FAFAFA]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = imageUrlInput.trim();
                      if (!trimmed || productForm.images.length >= 6) return;
                      setProductForm((prev) => ({
                        ...prev,
                        images: [...prev.images, trimmed],
                      }));
                      setImageUrlInput('');
                    }}
                    className="px-4 py-2 text-xs font-semibold bg-white/10 text-[#FAFAFA] rounded-lg hover:bg-white/20"
                  >
                    Add URL
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {productForm.images.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="relative w-16 h-12 rounded-lg overflow-hidden border border-white/[0.1]"
                    >
                      <WatchImage src={url} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                      {productForm.images.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setProductForm((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label={`Remove image ${idx + 1}`}
                          className="absolute top-0.5 right-0.5 w-4 h-4 rounded bg-black/80 text-white flex items-center justify-center"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-[#FAFAFA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isFeatured}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, isFeatured: e.target.checked }))
                    }
                    className="accent-[#D4AF37]"
                  />
                  <span>Featured on Homepage</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-[#FAFAFA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isLuxury}
                    onChange={(e) =>
                      setProductForm((prev) => ({ ...prev, isLuxury: e.target.checked }))
                    }
                    className="accent-[#D4AF37]"
                  />
                  <span>Luxury / Private Viewing Eligible</span>
                </label>
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="px-4 py-2.5 text-xs border border-white/[0.12] rounded-lg text-[#A1A1AA]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-5 py-2.5 text-xs font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] disabled:opacity-60"
                >
                  {savingProduct ? 'Saving...' : 'Save Timepiece'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
