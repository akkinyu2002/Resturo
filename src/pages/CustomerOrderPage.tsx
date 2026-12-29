import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  BellRing,
  ReceiptText,
  Search,
  ShoppingBag,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { restaurantApi } from '../services/api/client';
import { useCart } from '../context/CartContext';
import { useVisibilityPolling } from '../hooks/useVisibilityPolling';
import type {
  CategoryRecord,
  CustomizationOption,
  MenuItemRecord,
  OrderRecord,
  RestaurantSettings,
  ServiceRequestRecord,
  SpiceLevel,
} from '../types/domain';
import { formatNpr } from '../utils/pricing';
import { MenuCard } from '../components/menu/MenuCard';
import { ItemCustomizeModal } from '../components/menu/ItemCustomizeModal';
import { CartDrawer } from '../components/cart/CartDrawer';
import { OrderTracker } from '../components/orders/OrderTracker';
import { ServiceRequestPanel } from '../components/service/ServiceRequestPanel';
import { MenuGridSkeleton } from '../components/common/LoadingSkeleton';

type CustomerTab = 'menu' | 'orders' | 'assistance';

export function CustomerOrderPage() {
  const { token = '' } = useParams<{ token: string }>();
  const { itemCount, subtotal, addItem, setActiveTableId } = useCart();

  const [validating, setValidating] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [restaurant, setRestaurant] = useState<RestaurantSettings | null>(null);
  const [table, setTable] = useState<{ table_id: string; table_number: string; zone?: string } | null>(null);
  const [sessionId, setSessionId] = useState<string>('');

  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [menu, setMenu] = useState<MenuItemRecord[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [requests, setRequests] = useState<ServiceRequestRecord[]>([]);
  const [refreshingOrders, setRefreshingOrders] = useState(false);

  const [activeTab, setActiveTab] = useState<CustomerTab>('menu');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  const [customizingItem, setCustomizingItem] = useState<MenuItemRecord | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  // Debounce search query for smooth mobile performance
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchInput.trim().toLowerCase()), 180);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Step 1: Validate QR table token with backend
  useEffect(() => {
    let active = true;
    setValidating(true);
    setValidationError(null);

    restaurantApi
      .validateTable(token)
      .then((res) => {
        if (!active) return;
        setRestaurant(res.restaurant);
        setTable(res.table);
        setSessionId(res.session_id);
        setActiveTableId(res.table.table_id);
      })
      .catch((err) => {
        if (!active) return;
        setValidationError(err instanceof Error ? err.message : 'Unable to verify table QR code.');
      })
      .finally(() => {
        if (active) setValidating(false);
      });

    return () => {
      active = false;
    };
  }, [token, setActiveTableId]);

  // Step 2: Load menu once table is validated
  useEffect(() => {
    if (!table) return;
    let active = true;
    setMenuLoading(true);
    restaurantApi
      .getMenu()
      .then((res) => {
        if (!active) return;
        setCategories(res.categories);
        setMenu(res.items);
      })
      .catch((err) => {
        if (!active) return;
        toast.error(err instanceof Error ? err.message : 'Could not load menu.');
      })
      .finally(() => {
        if (active) setMenuLoading(false);
      });
    return () => {
      active = false;
    };
  }, [table]);

  // Step 3: Load session orders & service requests
  const fetchSessionActivity = useCallback(async () => {
    if (!token || !sessionId) return;
    setRefreshingOrders(true);
    try {
      const [ordData, reqData] = await Promise.all([
        restaurantApi.getSessionOrders(token, sessionId),
        restaurantApi.getSessionRequests(token, sessionId),
      ]);
      setOrders(ordData);
      setRequests(reqData);
    } catch {
      // Quietly tolerate transient mobile network drops during background polls
    } finally {
      setRefreshingOrders(false);
    }
  }, [token, sessionId]);

  useEffect(() => {
    if (sessionId) void fetchSessionActivity();
  }, [sessionId, fetchSessionActivity]);

  // Lightweight visibility-aware polling (pauses when tab is hidden)
  useVisibilityPolling(fetchSessionActivity, 12000, Boolean(sessionId));

  const featuredItems = useMemo(
    () => menu.filter((item) => item.featured && item.available),
    [menu],
  );

  const filteredMenu = useMemo(() => {
    return menu.filter((item) => {
      if (selectedCategory === 'Featured' && !item.featured) return false;
      if (
        selectedCategory !== 'All' &&
        selectedCategory !== 'Featured' &&
        item.category !== selectedCategory
      ) {
        return false;
      }
      if (vegOnly && item.dietary_type === 'non_veg') return false;
      if (debouncedSearch) {
        const hay = `${item.name} ${item.description} ${item.category}`.toLowerCase();
        if (!hay.includes(debouncedSearch)) return false;
      }
      return true;
    });
  }, [menu, selectedCategory, vegOnly, debouncedSearch]);

  const handleQuickAdd = (item: MenuItemRecord) => {
    if (!item.available) return;
    addItem({
      item,
      quantity: 1,
      selectedAddons: [],
      spicePreference: item.spice_level,
      specialInstruction: '',
    });
    toast.success(`Added ${item.name} to order`);
  };

  const handleCustomizedAdd = (payload: {
    item: MenuItemRecord;
    quantity: number;
    selectedSize?: CustomizationOption;
    selectedAddons: CustomizationOption[];
    spicePreference?: SpiceLevel;
    specialInstruction: string;
  }) => {
    addItem(payload);
    toast.success(`Added ${payload.quantity}× ${payload.item.name}`);
  };

  const handleOrderPlaced = (newOrder: OrderRecord) => {
    setOrders((prev) => [newOrder, ...prev]);
    setActiveTab('orders');
  };

  const activeOrderCount = orders.filter(
    (o) => o.order_status !== 'served' && o.order_status !== 'cancelled',
  ).length;
  const openRequestCount = requests.filter(
    (r) => r.status === 'new' || r.status === 'acknowledged',
  ).length;

  // Loading state while validating QR token
  if (validating) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F5] px-6 text-center">
        <p className="font-display text-2xl font-semibold text-[#1F1F1D]">Checking table QR…</p>
        <p className="mt-2 text-sm text-[#5E5B55]">Confirming your dining session with the kitchen.</p>
      </div>
    );
  }

  // Invalid / deactivated QR token state
  if (validationError || !restaurant || !table) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F5] px-6 text-center">
        <div className="max-w-md rounded-2xl border border-[#E4DFD5] bg-white p-8">
          <AlertCircle className="mx-auto h-10 w-10 text-[#B91C1C]" aria-hidden="true" />
          <h1 className="mt-4 font-display text-2xl font-semibold text-[#1F1F1D]">
            Table QR not recognized
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#5E5B55]">
            {validationError || 'This table code is inactive or has been replaced.'}
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              to="/"
              className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[#2F4F3E] px-5 text-sm font-medium text-white hover:bg-[#233C2E]"
            >
              Return to table directory
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currency = restaurant.currency || 'NPR';

  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-24 text-[#1F1F1D]">
      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E4DFD5] bg-[#FAF8F5]/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              to="/"
              className="whitespace-nowrap font-display text-lg font-semibold text-[#1F1F1D]"
            >
              {restaurant.restaurant_name}
            </Link>
            <span aria-hidden="true" className="hidden text-[#CBC4B6] sm:inline">·</span>
            <span className="hidden whitespace-nowrap font-mono text-xs font-medium text-[#2F4F3E] sm:inline">
              Table {table.table_number}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="whitespace-nowrap font-mono text-xs font-medium text-[#2F4F3E] sm:hidden">
              T-{table.table_number}
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('assistance')}
              className="hidden min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#E4DFD5] bg-white px-3 text-xs font-medium text-[#1F1F1D] hover:bg-[#F2EFE9] sm:inline-flex"
              aria-label="Open table assistance requests"
            >
              <BellRing className="h-3.5 w-3.5 text-[#2F4F3E]" aria-hidden="true" />
              <span>Assistance</span>
              {openRequestCount > 0 && (
                <span className="font-mono text-[11px] font-semibold text-[#B45309]">
                  {openRequestCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#2F4F3E] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#233C2E]"
              aria-label={`Open cart with ${itemCount} items`}
            >
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cart</span>
              <span className="font-mono text-[11px] tabular-nums">({itemCount})</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {/* Sub-Navigation Tabs */}
        <nav
          aria-label="Ordering sections"
          className="flex items-center gap-1 rounded-xl border border-[#E4DFD5] bg-[#F2EFE9] p-1"
        >
          <button
            type="button"
            onClick={() => setActiveTab('menu')}
            className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors sm:text-sm ${
              activeTab === 'menu'
                ? 'bg-white text-[#1F1F1D] shadow-xs'
                : 'text-[#5E5B55] hover:text-[#1F1F1D]'
            }`}
          >
            <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" />
            Menu
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors sm:text-sm ${
              activeTab === 'orders'
                ? 'bg-white text-[#1F1F1D] shadow-xs'
                : 'text-[#5E5B55] hover:text-[#1F1F1D]'
            }`}
          >
            <ReceiptText className="h-3.5 w-3.5" aria-hidden="true" />
            Orders{activeOrderCount > 0 ? ` (${activeOrderCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('assistance')}
            className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors sm:text-sm ${
              activeTab === 'assistance'
                ? 'bg-white text-[#1F1F1D] shadow-xs'
                : 'text-[#5E5B55] hover:text-[#1F1F1D]'
            }`}
          >
            <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
            Service{openRequestCount > 0 ? ` (${openRequestCount})` : ''}
          </button>
        </nav>

        {/* Tab Content */}
        <div className="mt-6">
          {activeTab === 'menu' && (
            <div className="space-y-6">
              {/* Quiet Table Greeting & Metadata */}
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[#1F1F1D]">
                    {restaurant.restaurant_name} menu
                  </h1>
                  <p className="mt-1 text-xs text-[#5E5B55]">
                    Table {table.table_number}
                    {table.zone ? ` (${table.zone})` : ''} · {restaurant.opening_hours} · Prices in {currency}
                  </p>
                </div>
                <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-lg border border-[#E4DFD5] bg-white px-3 text-xs font-medium text-[#1F1F1D]">
                  <input
                    type="checkbox"
                    checked={vegOnly}
                    onChange={(e) => setVegOnly(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#2F4F3E]"
                  />
                  Veg &amp; drinks only
                </label>
              </div>

              {/* Search & Category Strip */}
              <div className="space-y-3">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E897F]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search momo, pizza, coffee…"
                    aria-label="Search menu items"
                    className="min-h-[44px] w-full rounded-xl border border-[#E4DFD5] bg-white pl-10 pr-10 text-sm text-[#1F1F1D] placeholder:text-[#8E897F] focus:border-[#2F4F3E] focus:outline-none"
                  />
                  {searchInput && (
                    <button
                      type="button"
                      onClick={() => setSearchInput('')}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E897F] hover:text-[#1F1F1D]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div
                  className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
                  role="tablist"
                  aria-label="Menu categories"
                >
                  {['All', 'Featured', ...categories.map((c) => c.category_name)].map((cat) => {
                    const active = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedCategory(cat)}
                        className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-lg border px-3.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[#2F4F3E] bg-[#2F4F3E] text-white'
                            : 'border-[#E4DFD5] bg-white text-[#5E5B55] hover:border-[#CBC4B6] hover:text-[#1F1F1D]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Featured Row when browsing All with empty search */}
              {selectedCategory === 'All' && !debouncedSearch && featuredItems.length > 0 && !menuLoading && (
                <section aria-labelledby="featured-heading" className="space-y-3">
                  <h2 id="featured-heading" className="font-display text-xl font-semibold text-[#1F1F1D]">
                    House favorites
                  </h2>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {featuredItems.slice(0, 3).map((item) => (
                      <MenuCard
                        key={`feat-${item.product_id}`}
                        item={item}
                        currency={currency}
                        onSelect={setCustomizingItem}
                        onQuickAdd={handleQuickAdd}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Full Menu Grid */}
              <section aria-labelledby="full-menu-heading" className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <h2 id="full-menu-heading" className="font-display text-xl font-semibold text-[#1F1F1D]">
                    {selectedCategory === 'All' ? 'All dishes & drinks' : selectedCategory}
                  </h2>
                  <span className="font-mono text-xs tabular-nums text-[#5E5B55]">
                    {filteredMenu.length} items
                  </span>
                </div>

                {menuLoading ? (
                  <MenuGridSkeleton />
                ) : filteredMenu.length === 0 ? (
                  <div className="rounded-xl border border-[#E4DFD5] bg-white px-6 py-12 text-center">
                    <p className="font-display text-lg font-medium text-[#1F1F1D]">No matching dishes found</p>
                    <p className="mt-1 text-sm text-[#5E5B55]">
                      Try clearing your search or choosing another category.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput('');
                        setSelectedCategory('All');
                        setVegOnly(false);
                      }}
                      className="mt-4 inline-flex min-h-[38px] items-center rounded-lg border border-[#E4DFD5] bg-[#FAF8F5] px-4 text-xs font-medium text-[#1F1F1D] hover:bg-[#F2EFE9]"
                    >
                      Reset filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredMenu.map((item) => (
                      <MenuCard
                        key={item.product_id}
                        item={item}
                        currency={currency}
                        onSelect={setCustomizingItem}
                        onQuickAdd={handleQuickAdd}
                      />
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {activeTab === 'orders' && (
            <OrderTracker
              orders={orders}
              currency={currency}
              onRefresh={() => void fetchSessionActivity()}
              refreshing={refreshingOrders}
            />
          )}

          {activeTab === 'assistance' && (
            <ServiceRequestPanel
              tableToken={token}
              tableNumber={table.table_number}
              sessionId={sessionId}
              requests={requests}
              onRequestsChanged={() => void fetchSessionActivity()}
            />
          )}
        </div>
      </main>

      {/* Compact Mobile Sticky Cart Bar (only when items exist) */}
      {itemCount > 0 && activeTab === 'menu' && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E4DFD5] bg-white/95 px-4 py-2.5 backdrop-blur-xs sm:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex min-h-[46px] w-full items-center justify-between rounded-xl bg-[#2F4F3E] px-4 text-sm font-medium text-white shadow-sm"
          >
            <span>View order · {itemCount} {itemCount === 1 ? 'item' : 'items'}</span>
            <span className="font-mono tabular-nums">{formatNpr(subtotal, currency)}</span>
          </button>
        </div>
      )}

      <ItemCustomizeModal
        item={customizingItem}
        currency={currency}
        onClose={() => setCustomizingItem(null)}
        onAdd={handleCustomizedAdd}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        restaurant={restaurant}
        tableToken={token}
        tableNumber={table.table_number}
        sessionId={sessionId}
        menu={menu}
        onOrderPlaced={handleOrderPlaced}
      />
    </div>
  );
}
