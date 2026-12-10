import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { filterAndSortProducts, formatNpr } from '../utils/commerce';
import type {
  CatalogFilters,
  GenderType,
  MaterialType,
  MovementType,
  ProductCategory,
} from '../types/store';

const INITIAL_FILTERS: CatalogFilters = {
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

const MOVEMENTS: MovementType[] = ['Automatic', 'Quartz', 'Mechanical', 'Silent Sweep'];
const MATERIALS: MaterialType[] = ['Leather', 'Stainless Steel', 'Silicone', 'Wood', 'Metal'];
const GENDERS: GenderType[] = ['Men', 'Women', 'Unisex', 'Home/Office'];

const PRICE_PRESETS = [
  { label: 'Any Price', min: null, max: null },
  { label: 'Under Rs. 10,000', min: null, max: 10000 },
  { label: 'Rs. 10,000 – 25,000', min: 10000, max: 25000 },
  { label: 'Above Rs. 15,000 (Luxury)', min: 15000, max: null },
];

export function ShopPage() {
  const { products } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const paramCategory = searchParams.get('category');
  const validParamCategory: ProductCategory | 'all' =
    paramCategory === 'hand-watch' || paramCategory === 'wall-clock' || paramCategory === 'luxury'
      ? paramCategory
      : 'all';

  const [filters, setFilters] = useState<CatalogFilters>({
    ...INITIAL_FILTERS,
    category: validParamCategory,
  });

  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      category: validParamCategory,
    }));
  }, [validParamCategory]);

  const brands = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.brand).filter(Boolean))).sort();
    return unique;
  }, [products]);

  const filteredProducts = useMemo(
    () => filterAndSortProducts(products, filters),
    [products, filters],
  );

  const setCategory = (cat: ProductCategory | 'all') => {
    setFilters((prev) => ({ ...prev, category: cat }));
    if (cat === 'all') {
      searchParams.delete('category');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ category: cat }, { replace: true });
    }
  };

  const resetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters =
    filters.category !== 'all' ||
    filters.brand !== 'all' ||
    filters.movement !== 'all' ||
    filters.material !== 'all' ||
    filters.gender !== 'all' ||
    filters.minPrice !== null ||
    filters.maxPrice !== null ||
    filters.search.trim().length > 0;

  const filterPanelContent = (
    <div className="space-y-6">
      {/* Category */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A1A1AA]">
          Category
        </h3>
        <div className="flex flex-col gap-1">
          {[
            { value: 'all', label: 'All Timepieces' },
            { value: 'hand-watch', label: 'Hand Watches' },
            { value: 'wall-clock', label: 'Wall Clocks' },
            { value: 'luxury', label: "Luxury & Collector's" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setCategory(opt.value as ProductCategory | 'all')}
              className={`text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                filters.category === opt.value
                  ? 'bg-[#D4AF37]/15 text-[#D4AF37] font-medium'
                  : 'text-[#D4D4D8] hover:bg-white/[0.04]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Brand */}
      <div className="space-y-2">
        <label
          htmlFor="filter-brand"
          className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#A1A1AA]"
        >
          Brand
        </label>
        <select
          id="filter-brand"
          value={filters.brand}
          onChange={(e) => setFilters((prev) => ({ ...prev, brand: e.target.value }))}
          className="w-full px-3 py-2.5 text-sm bg-[#121215] border border-white/[0.1] rounded-lg text-[#FAFAFA]"
        >
          <option value="all">All Brands</option>
          {brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      {/* Movement */}
      <div className="space-y-2">
        <label
          htmlFor="filter-movement"
          className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#A1A1AA]"
        >
          Movement
        </label>
        <select
          id="filter-movement"
          value={filters.movement}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, movement: e.target.value as MovementType | 'all' }))
          }
          className="w-full px-3 py-2.5 text-sm bg-[#121215] border border-white/[0.1] rounded-lg text-[#FAFAFA]"
        >
          <option value="all">All Movements</option>
          {MOVEMENTS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      {/* Strap / Material */}
      <div className="space-y-2">
        <label
          htmlFor="filter-material"
          className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#A1A1AA]"
        >
          Strap / Frame Material
        </label>
        <select
          id="filter-material"
          value={filters.material}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, material: e.target.value as MaterialType | 'all' }))
          }
          className="w-full px-3 py-2.5 text-sm bg-[#121215] border border-white/[0.1] rounded-lg text-[#FAFAFA]"
        >
          <option value="all">All Materials</option>
          {MATERIALS.map((mat) => (
            <option key={mat} value={mat}>
              {mat}
            </option>
          ))}
        </select>
      </div>

      {/* Gender / Placement */}
      <div className="space-y-2">
        <label
          htmlFor="filter-gender"
          className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#A1A1AA]"
        >
          Gender / Placement
        </label>
        <select
          id="filter-gender"
          value={filters.gender}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, gender: e.target.value as GenderType | 'all' }))
          }
          className="w-full px-3 py-2.5 text-sm bg-[#121215] border border-white/[0.1] rounded-lg text-[#FAFAFA]"
        >
          <option value="all">All</option>
          {GENDERS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range NPR */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A1A1AA]">
          Price Range (NPR)
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="filter-min-price" className="sr-only">
              Minimum price NPR
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              placeholder="Min Rs."
              value={filters.minPrice ?? ''}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  minPrice: e.target.value ? Number(e.target.value) : null,
                }))
              }
              className="w-full px-3 py-2 text-xs bg-[#121215] border border-white/[0.1] rounded-lg text-[#FAFAFA] tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="filter-max-price" className="sr-only">
              Maximum price NPR
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              placeholder="Max Rs."
              value={filters.maxPrice ?? ''}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  maxPrice: e.target.value ? Number(e.target.value) : null,
                }))
              }
              className="w-full px-3 py-2 text-xs bg-[#121215] border border-white/[0.1] rounded-lg text-[#FAFAFA] tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1 pt-1">
          {PRICE_PRESETS.map((preset) => {
            const active = filters.minPrice === preset.min && filters.maxPrice === preset.max;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    minPrice: preset.min,
                    maxPrice: preset.max,
                  }))
                }
                className={`text-left px-2.5 py-1.5 rounded text-xs transition-colors ${
                  active ? 'text-[#D4AF37] font-medium' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetFilters}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium border border-white/[0.12] rounded-lg text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset All Filters</span>
        </button>
      )}
    </div>
  );

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Page Header */}
      <div className="pb-8 border-b border-white/[0.08] flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
            Baneshwor Showroom Catalog
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#FAFAFA] mt-2">
            {filters.category === 'hand-watch'
              ? 'Hand Watches'
              : filters.category === 'wall-clock'
                ? 'Architectural Wall Clocks'
                : filters.category === 'luxury'
                  ? "Luxury & Collector's Edition"
                  : 'Complete Horology Collection'}
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-2 tabular-nums">
            Showing {filteredProducts.length} of {products.length} curated timepieces in NPR
          </p>
        </div>

        {/* Search + Sort Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:flex-initial sm:w-64">
            <Search className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="catalog-search" className="sr-only">
              Search watches by name, brand, or SKU
            </label>
            <input
              id="catalog-search"
              type="search"
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              placeholder="Search brand, model, SKU..."
              className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-[#121215] border border-white/[0.1] rounded-lg text-[#FAFAFA] placeholder:text-[#71717A]"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="catalog-sort" className="sr-only">
              Sort products
            </label>
            <select
              id="catalog-sort"
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  sortBy: e.target.value as CatalogFilters['sortBy'],
                }))
              }
              className="px-3.5 py-2.5 text-sm bg-[#121215] border border-white/[0.1] rounded-lg text-[#FAFAFA]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="newest">Sort: Newest</option>
            </select>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2.5 text-sm bg-[#121215] border border-white/[0.1] rounded-lg text-[#FAFAFA]"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#D4AF37]" />
              <span>Filters</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Layout */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-24 pr-4 border-r border-white/[0.06]">
          {filterPanelContent}
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9 space-y-6">
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-white/[0.06]">
              <span className="text-xs text-[#71717A] mr-1">Active filters:</span>
              {filters.category !== 'all' && (
                <button
                  type="button"
                  onClick={() => setCategory('all')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md bg-[#D4AF37]/12 border border-[#D4AF37]/30 text-[#D4AF37] hover:bg-[#D4AF37]/20 transition-colors"
                >
                  <span>{filters.category}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {filters.brand !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, brand: 'all' }))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md bg-white/[0.05] border border-white/[0.12] text-[#FAFAFA] hover:border-[#D4AF37] transition-colors"
                >
                  <span>{filters.brand}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {filters.movement !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, movement: 'all' }))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md bg-white/[0.05] border border-white/[0.12] text-[#FAFAFA] hover:border-[#D4AF37] transition-colors"
                >
                  <span>{filters.movement}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {filters.material !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, material: 'all' }))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md bg-white/[0.05] border border-white/[0.12] text-[#FAFAFA] hover:border-[#D4AF37] transition-colors"
                >
                  <span>{filters.material}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {filters.gender !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, gender: 'all' }))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md bg-white/[0.05] border border-white/[0.12] text-[#FAFAFA] hover:border-[#D4AF37] transition-colors"
                >
                  <span>{filters.gender}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {(filters.minPrice !== null || filters.maxPrice !== null) && (
                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, minPrice: null, maxPrice: null }))
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md bg-white/[0.05] border border-white/[0.12] text-[#FAFAFA] hover:border-[#D4AF37] transition-colors tabular-nums"
                >
                  <span>
                    {filters.minPrice ? formatNpr(filters.minPrice) : 'Rs. 0'} –{' '}
                    {filters.maxPrice ? formatNpr(filters.maxPrice) : 'Any'}
                  </span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {filters.search.trim() && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, search: '' }))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md bg-white/[0.05] border border-white/[0.12] text-[#FAFAFA] hover:border-[#D4AF37] transition-colors"
                >
                  <span>&ldquo;{filters.search.trim()}&rdquo;</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-[#A1A1AA] hover:text-[#D4AF37] ml-auto transition-colors"
              >
                Clear all
              </button>
            </div>
          )}

          {filteredProducts.length === 0 ? (
            <div className="py-20 text-center bg-[#121215] border border-white/[0.08] rounded-2xl p-8 space-y-4">
              <p className="font-display text-2xl text-[#FAFAFA]">
                No timepieces match these filters
              </p>
              <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
                Adjust your movement, material, or NPR budget range (currently{' '}
                {filters.minPrice ? formatNpr(filters.minPrice) : 'Rs. 0'} to{' '}
                {filters.maxPrice ? formatNpr(filters.maxPrice) : 'No limit'}) to see available
                pieces.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#D4AF37] text-[#09090B] rounded-lg hover:bg-[#E2C258] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            </div>
          ) : (
            <div
              data-testid="catalog-grid"
              className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6"
            >
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter catalog"
        >
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-80 max-w-[85vw] bg-[#0E0E11] border-r border-white/[0.1] h-full overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-white/[0.08]">
              <h2 className="font-display text-2xl font-semibold text-[#FAFAFA]">Filter</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-white/[0.1] text-[#A1A1AA]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {filterPanelContent}
          </div>
        </div>
      )}
    </main>
  );
}
