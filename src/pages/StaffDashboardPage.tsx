import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  BarChart3,
  BellRing,
  ChefHat,
  ClipboardList,
  FileSpreadsheet,
  LayoutGrid,
  LogOut,
  QrCode,
  RefreshCw,
} from 'lucide-react';
import { ROLE_LABELS, ROLE_PERMISSIONS } from '../constants/domain';
import { useStaffAuth } from '../context/StaffAuthContext';
import { useVisibilityPolling } from '../hooks/useVisibilityPolling';
import { restaurantApi } from '../services/api/client';
import type {
  AnalyticsSummary,
  OrderRecord,
  RestaurantSettings,
  ServiceRequestRecord,
  StaffTableOverview,
} from '../types/domain';
import { OrdersPanel } from '../components/staff/OrdersPanel';
import { KitchenPanel } from '../components/staff/KitchenPanel';
import { ServiceRequestsPanel } from '../components/staff/ServiceRequestsPanel';
import { TablesPanel } from '../components/staff/TablesPanel';
import { QrManagerPanel } from '../components/staff/QrManagerPanel';
import { AnalyticsPanel } from '../components/staff/AnalyticsPanel';
import { SheetsGuidePanel } from '../components/staff/SheetsGuidePanel';
import { TableRowsSkeleton } from '../components/common/LoadingSkeleton';

type StaffTab = 'orders' | 'kitchen' | 'requests' | 'tables' | 'qr' | 'analytics' | 'sheets';

const TAB_TITLES: Record<StaffTab, string> = {
  orders: 'Orders queue',
  kitchen: 'Kitchen display',
  requests: 'Service requests',
  tables: 'Tables & sessions',
  qr: 'QR code manager',
  analytics: 'Sales analytics',
  sheets: 'Google Sheets setup',
};

export function StaffDashboardPage() {
  const { isAuthenticated, staff, token, logout } = useStaffAuth();

  const [activeTab, setActiveTab] = useState<StaffTab>('orders');
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [requests, setRequests] = useState<ServiceRequestRecord[]>([]);
  const [tables, setTables] = useState<StaffTableOverview[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAll = useCallback(async () => {
    if (!token || !staff) return;
    setRefreshing(true);
    const perms = ROLE_PERMISSIONS[staff.role];
    try {
      const [settingsRes, ordersRes, requestsRes, tablesRes] = await Promise.all([
        restaurantApi.getSettings(),
        restaurantApi.getStaffOrders(token),
        restaurantApi.getStaffRequests(token),
        restaurantApi.getStaffTables(token),
      ]);
      setSettings(settingsRes);
      setOrders(ordersRes);
      setRequests(requestsRes);
      setTables(tablesRes);

      if (perms.canViewAnalytics) {
        const analyticsRes = await restaurantApi.getAnalytics(token);
        setAnalytics(analyticsRes);
      }
    } catch {
      // Transient drop tolerated during polls
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, staff]);

  useEffect(() => {
    if (isAuthenticated && staff?.role === 'kitchen') {
      setActiveTab('kitchen');
    }
  }, [isAuthenticated, staff?.role]);

  useEffect(() => {
    if (isAuthenticated) void loadAll();
  }, [isAuthenticated, loadAll]);

  useVisibilityPolling(loadAll, 15000, isAuthenticated);

  if (!isAuthenticated || !staff || !token) {
    return <Navigate to="/staff/login" replace />;
  }

  const perms = ROLE_PERMISSIONS[staff.role];
  const pendingOrdersCount = orders.filter((o) => o.order_status === 'pending').length;
  const openRequestsCount = requests.filter(
    (r) => r.status === 'new' || r.status === 'acknowledged',
  ).length;
  const currency = settings?.currency || 'NPR';
  const brandName = settings?.restaurant_name || 'Patan Hearth';

  const navItems: Array<{ id: StaffTab; label: string; Icon: typeof ClipboardList; visible: boolean; count?: number }> = [
    { id: 'orders', label: 'Orders', Icon: ClipboardList, visible: perms.canViewOrders, count: pendingOrdersCount },
    { id: 'kitchen', label: 'Kitchen view', Icon: ChefHat, visible: perms.canViewKitchen },
    { id: 'requests', label: 'Requests', Icon: BellRing, visible: perms.canViewRequests, count: openRequestsCount },
    { id: 'tables', label: 'Tables', Icon: LayoutGrid, visible: true },
    { id: 'qr', label: 'QR codes', Icon: QrCode, visible: perms.canManageQr },
    { id: 'analytics', label: 'Analytics', Icon: BarChart3, visible: perms.canViewAnalytics },
    { id: 'sheets', label: 'Sheets setup', Icon: FileSpreadsheet, visible: perms.canViewSheetsGuide },
  ];

  const visibleNav = navItems.filter((n) => n.visible);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5] text-[#1F1F1D] lg:flex-row">
      {/* Sidebar */}
      <aside className="print-hide flex w-full shrink-0 flex-col border-b border-[#E4DFD5] bg-white lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center justify-between border-b border-[#F0ECE4] px-5">
          <Link to="/" className="font-display text-lg font-semibold text-[#1F1F1D]">
            {brandName}
          </Link>
          <span className="text-xs text-[#5E5B55]">{ROLE_LABELS[staff.role]}</span>
        </div>

        <nav
          aria-label="Staff dashboard navigation"
          className="no-scrollbar flex gap-1 overflow-x-auto p-3 lg:flex-1 lg:flex-col lg:space-y-1"
        >
          {visibleNav.map(({ id, label, Icon, count }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex min-h-[40px] shrink-0 items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors lg:w-full ${
                  active
                    ? 'bg-[#2F4F3E] text-white'
                    : 'text-[#5E5B55] hover:bg-[#F2EFE9] hover:text-[#1F1F1D]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 stroke-[1.7]" aria-hidden="true" />
                  {label}
                </span>
                {typeof count === 'number' && count > 0 && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'text-white/90' : 'text-[#B45309] font-semibold'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden border-t border-[#F0ECE4] p-4 lg:block">
          <p className="truncate text-sm font-medium text-[#1F1F1D]">{staff.name}</p>
          <p className="truncate text-xs text-[#5E5B55]">{staff.email}</p>
          <button
            type="button"
            onClick={() => void logout()}
            className="mt-3 inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#E4DFD5] bg-[#FAF8F5] text-xs font-medium text-[#1F1F1D] hover:bg-[#F2EFE9]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        <header className="print-hide flex h-16 items-center justify-between gap-4 border-b border-[#E4DFD5] bg-[#FAF8F5] px-5 sm:px-8">
          <div className="flex items-baseline gap-2.5">
            <h1 className="font-display text-2xl font-semibold text-[#1F1F1D]">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={refreshing}
              onClick={() => void loadAll()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E4DFD5] bg-white px-3.5 text-xs font-medium text-[#1F1F1D] hover:bg-[#F2EFE9] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E4DFD5] bg-white px-3 text-xs font-medium text-[#1F1F1D] hover:bg-[#F2EFE9] lg:hidden"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8">
          {loading ? (
            <TableRowsSkeleton rows={5} />
          ) : (
            <>
              {activeTab === 'orders' && (
                <OrdersPanel
                  orders={orders}
                  token={token}
                  role={staff.role}
                  currency={currency}
                  onRefresh={loadAll}
                />
              )}
              {activeTab === 'kitchen' && (
                <KitchenPanel orders={orders} token={token} onRefresh={loadAll} />
              )}
              {activeTab === 'requests' && (
                <ServiceRequestsPanel
                  requests={requests}
                  token={token}
                  role={staff.role}
                  onRefresh={loadAll}
                />
              )}
              {activeTab === 'tables' && (
                <TablesPanel
                  tables={tables}
                  token={token}
                  role={staff.role}
                  currency={currency}
                  onRefresh={loadAll}
                />
              )}
              {activeTab === 'qr' && perms.canManageQr && (
                <QrManagerPanel
                  tables={tables}
                  token={token}
                  restaurantName={brandName}
                  onRefresh={loadAll}
                />
              )}
              {activeTab === 'analytics' && perms.canViewAnalytics && (
                <AnalyticsPanel analytics={analytics} currency={currency} />
              )}
              {activeTab === 'sheets' && perms.canViewSheetsGuide && <SheetsGuidePanel />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
