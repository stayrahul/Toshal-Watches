export type ProductCategory = 'hand-watch' | 'wall-clock' | 'luxury';

export type MovementType = 'Automatic' | 'Quartz' | 'Mechanical' | 'Silent Sweep';

export type MaterialType = 'Leather' | 'Stainless Steel' | 'Silicone' | 'Wood' | 'Metal';

export type GenderType = 'Men' | 'Women' | 'Unisex' | 'Home/Office';

export interface ProductSpecs {
  diameterMm: string;
  waterResistance: string;
  glassType: string;
  warrantyPeriod: string;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  sku: string;
  category: ProductCategory;
  brand: string;
  priceNpr: number;
  discountedPriceNpr: number | null;
  stockQuantity: number;
  isFeatured: boolean;
  isLuxury: boolean;
  movement: MovementType;
  material: MaterialType;
  gender: GenderType;
  description: string;
  specs: ProductSpecs;
  images: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type DeliveryArea =
  | 'Inside Ring Road Kathmandu'
  | 'Lalitpur'
  | 'Bhaktapur'
  | 'Outside Valley'
  | 'In-Store Pickup at Baneshwor';

export type PaymentMethod =
  | 'COD'
  | 'eSewa / Khalti / Fonepay QR'
  | 'Luxury 10% Advance Deposit'
  | 'In-Store Pickup & Inspection';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface OrderLineItem {
  productId: string;
  title: string;
  sku: string;
  unitPriceNpr: number;
  quantity: number;
  lineTotalNpr: number;
  image: string;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  deliveryArea: DeliveryArea;
  fullAddress: string;
  orderNotes: string;
  paymentMethod: PaymentMethod;
  paymentReferenceId: string;
  items: OrderLineItem[];
  subtotalNpr: number;
  deliveryFeeNpr: number;
  depositRequiredNpr: number;
  totalNpr: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt?: string;
}

export type AppointmentStatus =
  | 'Pending'
  | 'Approved'
  | 'Rescheduled'
  | 'Completed'
  | 'Cancelled';

export interface AppointmentRecord {
  id: string;
  productId: string;
  productTitle: string;
  productSku: string;
  customerName: string;
  customerPhone: string;
  preferredDate: string;
  preferredTime: string;
  notes: string;
  status: AppointmentStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface StoreSettings {
  announcementText: string;
  openingHours: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroImageUrl: string;
  codEnabled: boolean;
  qrImageUrl: string;
  qrAccountName: string;
  luxuryThresholdNpr: number;
}

export interface CatalogFilters {
  category: ProductCategory | 'all';
  brand: string;
  movement: MovementType | 'all';
  material: MaterialType | 'all';
  gender: GenderType | 'all';
  minPrice: number | null;
  maxPrice: number | null;
  search: string;
  sortBy: 'featured' | 'price-asc' | 'price-desc' | 'newest';
}
