-- ============================================================================
-- TOSHAL WATCHES — Complete PostgreSQL / Supabase Schema, RLS Policies & Seed
-- Business: TOSHAL WATCHES (Proprietor: Toshal Khatiwada)
-- Location: Baneshwor, Kathmandu, Nepal | Currency: NPR (Rs.)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 2 AND 140),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  sku TEXT NOT NULL UNIQUE CHECK (sku ~ '^[A-Z0-9-]+$'),
  category TEXT NOT NULL CHECK (category IN ('hand-watch', 'wall-clock', 'luxury')),
  brand TEXT NOT NULL CHECK (char_length(brand) BETWEEN 1 AND 60),
  price_npr INTEGER NOT NULL CHECK (price_npr >= 0),
  discounted_price_npr INTEGER CHECK (discounted_price_npr IS NULL OR discounted_price_npr >= 0),
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_luxury BOOLEAN NOT NULL DEFAULT FALSE,
  movement TEXT NOT NULL CHECK (movement IN ('Automatic', 'Quartz', 'Mechanical', 'Silent Sweep')),
  material TEXT NOT NULL CHECK (material IN ('Leather', 'Stainless Steel', 'Silicone', 'Wood', 'Metal')),
  gender TEXT NOT NULL CHECK (gender IN ('Men', 'Women', 'Unisex', 'Home/Office')),
  description TEXT NOT NULL,
  specifications JSONB NOT NULL DEFAULT '{}'::jsonb,
  images TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category);
CREATE INDEX IF NOT EXISTS idx_products_brand ON public.products (brand);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products (is_featured);

-- 2. ORDERS TABLE
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL CHECK (char_length(customer_name) BETWEEN 2 AND 100),
  customer_phone TEXT NOT NULL CHECK (char_length(customer_phone) BETWEEN 7 AND 20),
  delivery_area TEXT NOT NULL CHECK (
    delivery_area IN (
      'Inside Ring Road Kathmandu',
      'Lalitpur',
      'Bhaktapur',
      'Outside Valley',
      'In-Store Pickup at Baneshwor'
    )
  ),
  full_address TEXT NOT NULL CHECK (char_length(full_address) BETWEEN 3 AND 300),
  order_notes TEXT DEFAULT '',
  payment_method TEXT NOT NULL CHECK (
    payment_method IN ('COD', 'eSewa / Khalti / Fonepay QR', 'Luxury 10% Advance Deposit', 'In-Store Pickup & Inspection')
  ),
  payment_reference_id TEXT DEFAULT '',
  subtotal_npr INTEGER NOT NULL CHECK (subtotal_npr >= 0),
  delivery_fee_npr INTEGER NOT NULL DEFAULT 0 CHECK (delivery_fee_npr >= 0),
  deposit_required_npr INTEGER NOT NULL DEFAULT 0 CHECK (deposit_required_npr >= 0),
  total_npr INTEGER NOT NULL CHECK (total_npr >= 0),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    status IN ('Pending', 'Confirmed', 'Out for Delivery', 'Delivered', 'Cancelled')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders (created_at DESC);

-- 3. ORDER ITEMS TABLE
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_title TEXT NOT NULL,
  product_sku TEXT NOT NULL,
  unit_price_npr INTEGER NOT NULL CHECK (unit_price_npr >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total_npr INTEGER NOT NULL CHECK (line_total_npr >= 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items (order_id);

-- 4. APPOINTMENTS TABLE (Baneshwor In-Store Luxury Viewings)
CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_title TEXT NOT NULL,
  product_sku TEXT NOT NULL DEFAULT 'SHOWROOM',
  customer_name TEXT NOT NULL CHECK (char_length(customer_name) BETWEEN 2 AND 100),
  customer_phone TEXT NOT NULL CHECK (char_length(customer_phone) BETWEEN 7 AND 20),
  preferred_date DATE NOT NULL,
  preferred_time TEXT NOT NULL,
  notes TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (
    status IN ('Pending', 'Approved', 'Rescheduled', 'Completed', 'Cancelled')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_appointments_date ON public.appointments (preferred_date, preferred_time);

-- 5. STORE SETTINGS TABLE (Singleton)
CREATE TABLE IF NOT EXISTS public.store_settings (
  id TEXT PRIMARY KEY DEFAULT 'store',
  announcement_text TEXT NOT NULL,
  opening_hours TEXT NOT NULL,
  hero_headline TEXT NOT NULL,
  hero_subheadline TEXT NOT NULL,
  hero_image_url TEXT NOT NULL,
  cod_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  qr_image_url TEXT NOT NULL DEFAULT '',
  qr_account_name TEXT NOT NULL DEFAULT 'TOSHAL WATCHES — Baneshwor',
  luxury_threshold_npr INTEGER NOT NULL DEFAULT 15000,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- Admin check helper (maps to Supabase Auth admin role or verified owner email)
CREATE OR REPLACE FUNCTION public.is_store_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT auth.role() = 'authenticated'
    AND coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin';
$$;

-- Products: Public read, Admin full write
CREATE POLICY "Public can view products"
  ON public.products FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage products"
  ON public.products FOR ALL
  USING (public.is_store_admin())
  WITH CHECK (public.is_store_admin());

-- Orders: Anyone can place a Pending order; only Admins can read/manage orders (PII protection)
CREATE POLICY "Customers can submit pending orders"
  ON public.orders FOR INSERT
  WITH CHECK (status = 'Pending');

CREATE POLICY "Admins can view and manage orders"
  ON public.orders FOR ALL
  USING (public.is_store_admin())
  WITH CHECK (public.is_store_admin());

-- Order Items: Customers can insert items for orders; Admins can view/manage
CREATE POLICY "Customers can insert order items"
  ON public.order_items FOR INSERT
  WITH CHECK (quantity > 0);

CREATE POLICY "Admins can view and manage order items"
  ON public.order_items FOR ALL
  USING (public.is_store_admin())
  WITH CHECK (public.is_store_admin());

-- Appointments: Anyone can request a Pending viewing; Admins can view/manage
CREATE POLICY "Customers can request showroom viewings"
  ON public.appointments FOR INSERT
  WITH CHECK (status = 'Pending');

CREATE POLICY "Admins can view and manage appointments"
  ON public.appointments FOR ALL
  USING (public.is_store_admin())
  WITH CHECK (public.is_store_admin());

-- Store Settings: Public read, Admin update
CREATE POLICY "Public can read store settings"
  ON public.store_settings FOR SELECT
  USING (true);

CREATE POLICY "Admins can update store settings"
  ON public.store_settings FOR ALL
  USING (public.is_store_admin())
  WITH CHECK (public.is_store_admin());

-- ============================================================================
-- SEED DATA: STORE SETTINGS + 6 REALISTIC TIMEPIECES (NPR)
-- ============================================================================

INSERT INTO public.store_settings (
  id,
  announcement_text,
  opening_hours,
  hero_headline,
  hero_subheadline,
  hero_image_url,
  cod_enabled,
  qr_image_url,
  qr_account_name,
  luxury_threshold_npr
) VALUES (
  'store',
  'Baneshwor Showroom Open: 6:00 AM – 9:00 PM • Same-Day Delivery in Kathmandu Valley • Call/WhatsApp: 9822271236',
  '6:00 AM – 9:00 PM (Daily)',
  'Precision Horology for Kathmandu''s Discerning Collectors',
  'Authentic wristwatches, silent architectural wall clocks, and Swiss-inspired collector editions curated by Toshal Khatiwada in Baneshwor.',
  '/src/assets/images/hero_luxury_chronograph_1796810324095.jpg',
  TRUE,
  '',
  'TOSHAL WATCHES — Baneshwor (eSewa / Khalti / Fonepay)',
  15000
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.products (
  title, slug, sku, category, brand, price_npr, discounted_price_npr,
  stock_quantity, is_featured, is_luxury, movement, material, gender,
  description, specifications, images
) VALUES
(
  'Seiko Mariner Steel 200M',
  'seiko-mariner-steel-200m',
  'TW-HW-101',
  'hand-watch',
  'Seiko',
  12800,
  11500,
  14,
  TRUE,
  FALSE,
  'Automatic',
  'Stainless Steel',
  'Men',
  'Engineered for daily resilience with a brushed 316L stainless steel case, deep midnight sunray dial, ceramic 120-click bezel, and luminous baton indices.',
  '{"diameterMm": "41 mm", "waterResistance": "200M / 20 ATM", "glassType": "Hardlex Sapphire-Coated", "warrantyPeriod": "2 Years Official Store Warranty"}'::jsonb,
  ARRAY['/src/assets/images/watch_diver_steel_1796809987722.jpg', '/src/assets/images/hero_luxury_chronograph_1796810324095.jpg']
),
(
  'Tissot Classique Champagne Leather',
  'tissot-classique-champagne-leather',
  'TW-HW-102',
  'hand-watch',
  'Tissot',
  9600,
  NULL,
  9,
  TRUE,
  FALSE,
  'Quartz',
  'Leather',
  'Unisex',
  'An ultra-slim 7.2mm dress silhouette pairing a warm sunburst silver dial and dauphine hands with hand-stitched espresso Italian calfskin.',
  '{"diameterMm": "38 mm", "waterResistance": "50M / 5 ATM", "glassType": "Scratch-Resistant Sapphire", "warrantyPeriod": "2 Years Official Store Warranty"}'::jsonb,
  ARRAY['/src/assets/images/watch_dress_leather_1796809988612.jpg', '/src/assets/images/watch_luxury_gold_1796809989543.jpg']
),
(
  'Rhythm Atelier American Walnut 380',
  'rhythm-atelier-american-walnut-380',
  'TW-WC-201',
  'wall-clock',
  'Rhythm',
  7800,
  6950,
  11,
  TRUE,
  FALSE,
  'Silent Sweep',
  'Wood',
  'Home/Office',
  'Hand-turned solid American walnut bezel paired with brushed champagne-brass baton indices and a whisper-quiet Japanese continuous sweep movement.',
  '{"diameterMm": "380 mm", "waterResistance": "Indoor Architectural Grade", "glassType": "Anti-Glare Mineral Crystal", "warrantyPeriod": "3 Years Movement Warranty"}'::jsonb,
  ARRAY['/src/assets/images/clock_walnut_brass_1796809988755.jpg', '/src/assets/images/clock_minimal_obsidian_1796809990413.jpg']
),
(
  'Braun Monolith Obsidian Aluminum',
  'braun-monolith-obsidian-aluminum',
  'TW-WC-202',
  'wall-clock',
  'Braun',
  8900,
  NULL,
  6,
  TRUE,
  FALSE,
  'Silent Sweep',
  'Metal',
  'Home/Office',
  'Sculpted matte-black anodized aluminum frame with a brushed silver chapter ring and zero-tick precision sweep hands suited for executive suites and modern residences.',
  '{"diameterMm": "350 mm", "waterResistance": "Indoor Architectural Grade", "glassType": "Flat Mineral Glass", "warrantyPeriod": "2 Years Official Store Warranty"}'::jsonb,
  ARRAY['/src/assets/images/clock_minimal_obsidian_1796809990413.jpg', '/src/assets/images/clock_walnut_brass_1796809988755.jpg']
),
(
  'Frederique Constant Sovereign Tourbillon',
  'frederique-constant-sovereign-tourbillon',
  'TW-LX-301',
  'luxury',
  'Frederique Constant',
  148000,
  139500,
  2,
  TRUE,
  TRUE,
  'Mechanical',
  'Leather',
  'Men',
  'Collector-grade open-balance mechanical masterpiece featuring a fluted 18k champagne-gold PVD case, lacquer onyx dial, power-reserve indicator, and genuine alligator strap. Available for private inspection at our Baneshwor showroom.',
  '{"diameterMm": "40.5 mm", "waterResistance": "50M / 5 ATM", "glassType": "Domed Anti-Reflective Sapphire", "warrantyPeriod": "5 Years International & Baneshwor Care"}'::jsonb,
  ARRAY['/src/assets/images/watch_luxury_gold_1796809989543.jpg', '/src/assets/images/hero_luxury_chronograph_1796810324095.jpg']
),
(
  'Tag Heuer Obsidian Titanium Chrono',
  'tag-heuer-obsidian-titanium-chrono',
  'TW-LX-302',
  'luxury',
  'TAG Heuer',
  86500,
  NULL,
  3,
  TRUE,
  TRUE,
  'Automatic',
  'Silicone',
  'Men',
  'Grade-5 brushed titanium automatic chronograph with skeletonized escapement aperture, champagne tachymeter bezel, and vulcanized matte charcoal strap.',
  '{"diameterMm": "42 mm", "waterResistance": "100M / 10 ATM", "glassType": "Double Anti-Reflective Sapphire", "warrantyPeriod": "5 Years International & Baneshwor Care"}'::jsonb,
  ARRAY['/src/assets/images/hero_luxury_chronograph_1796810324095.jpg', '/src/assets/images/watch_diver_steel_1796809987722.jpg']
)
ON CONFLICT (slug) DO NOTHING;
