import type {
  OrderStatus,
  PaymentMethod,
  ServiceRequestStatus,
  ServiceRequestType,
  StaffRole,
  TableDerivedState,
} from '../types/domain.ts';

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'pending',
  'accepted',
  'preparing',
  'ready',
  'served',
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready: 'Ready',
  served: 'Served',
  cancelled: 'Cancelled',
};

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['accepted', 'preparing', 'cancelled'],
  accepted: ['preparing', 'ready', 'cancelled'],
  preparing: ['ready', 'served', 'cancelled'],
  ready: ['served', 'cancelled'],
  served: [],
  cancelled: [],
};

export const SERVICE_REQUEST_META: Record<
  ServiceRequestType,
  { label: string; shortLabel: string; description: string }
> = {
  water: {
    label: 'Water requested',
    shortLabel: 'Water',
    description: 'Fresh drinking water for your table',
  },
  waiter: {
    label: 'Waiter assistance',
    shortLabel: 'Call waiter',
    description: 'Ask a team member to stop by',
  },
  bill: {
    label: 'Bill requested',
    shortLabel: 'Request bill',
    description: 'Prepare the check for this table',
  },
  tissues: {
    label: 'Tissues requested',
    shortLabel: 'Tissues',
    description: 'Extra napkins for your table',
  },
  cleaning: {
    label: 'Table cleaning',
    shortLabel: 'Clean table',
    description: 'Clear plates or wipe the surface',
  },
  cutlery: {
    label: 'Extra plates / cutlery',
    shortLabel: 'Plates & cutlery',
    description: 'Additional bowls, spoons, or forks',
  },
};

export const SERVICE_REQUEST_TYPES: ServiceRequestType[] = [
  'water',
  'waiter',
  'bill',
  'tissues',
  'cleaning',
  'cutlery',
];

export const SERVICE_STATUS_LABELS: Record<ServiceRequestStatus, string> = {
  new: 'New',
  acknowledged: 'Acknowledged',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const TABLE_STATE_LABELS: Record<TableDerivedState, string> = {
  available: 'Available',
  occupied: 'Occupied',
  active_order: 'Active order',
  bill_requested: 'Bill requested',
  needs_assistance: 'Needs assistance',
};

export const PAYMENT_METHOD_META: Record<
  PaymentMethod,
  { label: string; description: string; active: boolean }
> = {
  pay_at_counter: {
    label: 'Pay at counter',
    description: 'Settle in cash, card, or Fonepay QR at the register before leaving.',
    active: true,
  },
  esewa: {
    label: 'eSewa (Integration-ready)',
    description: 'Requires merchant credentials and server-side verification callback.',
    active: false,
  },
  khalti: {
    label: 'Khalti (Integration-ready)',
    description: 'Requires merchant secret key and server-side lookup verification.',
    active: false,
  },
};

export const ROLE_LABELS: Record<StaffRole, string> = {
  owner: 'Owner',
  manager: 'Manager',
  kitchen: 'Kitchen Staff',
  service: 'Service Staff',
};

export const ROLE_PERMISSIONS: Record<
  StaffRole,
  {
    canViewOrders: boolean;
    canUpdateOrders: boolean;
    canViewKitchen: boolean;
    canViewRequests: boolean;
    canUpdateRequests: boolean;
    canManageTables: boolean;
    canManageQr: boolean;
    canViewAnalytics: boolean;
    canMarkPaid: boolean;
    canViewSheetsGuide: boolean;
  }
> = {
  owner: {
    canViewOrders: true,
    canUpdateOrders: true,
    canViewKitchen: true,
    canViewRequests: true,
    canUpdateRequests: true,
    canManageTables: true,
    canManageQr: true,
    canViewAnalytics: true,
    canMarkPaid: true,
    canViewSheetsGuide: true,
  },
  manager: {
    canViewOrders: true,
    canUpdateOrders: true,
    canViewKitchen: true,
    canViewRequests: true,
    canUpdateRequests: true,
    canManageTables: true,
    canManageQr: true,
    canViewAnalytics: true,
    canMarkPaid: true,
    canViewSheetsGuide: true,
  },
  kitchen: {
    canViewOrders: true,
    canUpdateOrders: true,
    canViewKitchen: true,
    canViewRequests: true,
    canUpdateRequests: false,
    canManageTables: false,
    canManageQr: false,
    canViewAnalytics: false,
    canMarkPaid: false,
    canViewSheetsGuide: false,
  },
  service: {
    canViewOrders: true,
    canUpdateOrders: true,
    canViewKitchen: false,
    canViewRequests: true,
    canUpdateRequests: true,
    canManageTables: true,
    canManageQr: false,
    canViewAnalytics: false,
    canMarkPaid: true,
    canViewSheetsGuide: false,
  },
};

export const SPICE_LABELS: Record<string, string> = {
  none: 'No spice',
  mild: 'Mild',
  medium: 'Medium',
  hot: 'Spicy',
};

export const SHEET_SCHEMA_SPEC = [
  {
    name: 'Settings',
    columns: ['setting_key', 'setting_value'],
    purpose: 'Restaurant identity, address, contact, NPR currency, tax %, service charge %, hours, status, payment methods.',
  },
  {
    name: 'Menu',
    columns: ['product_id', 'name', 'description', 'category', 'price', 'image_url', 'available', 'featured', 'preparation_time', 'dietary_type', 'sort_order'],
    purpose: 'All dishes and drinks synced dynamically with the customer ordering menu.',
  },
  {
    name: 'Categories',
    columns: ['category_id', 'category_name', 'image_url', 'active', 'sort_order'],
    purpose: 'Menu tabs and ordering sequence.',
  },
  {
    name: 'Tables',
    columns: ['table_id', 'table_number', 'unique_token', 'active', 'current_session_id'],
    purpose: 'Unique QR tokens and active dining sessions.',
  },
  {
    name: 'Orders',
    columns: ['order_id', 'restaurant_id', 'table_id', 'session_id', 'order_timestamp', 'subtotal', 'tax', 'service_charge', 'total', 'payment_method', 'payment_status', 'order_status', 'customer_note'],
    purpose: 'Order headers with server-calculated totals and payment state.',
  },
  {
    name: 'Order_Items',
    columns: ['item_id', 'order_id', 'product_id', 'product_name', 'quantity', 'unit_price', 'customization', 'special_instruction', 'line_total'],
    purpose: 'Line-item price snapshots preserving historical accuracy.',
  },
  {
    name: 'Service_Requests',
    columns: ['request_id', 'restaurant_id', 'table_id', 'session_id', 'request_type', 'timestamp', 'status', 'staff_note'],
    purpose: 'Water, waiter, bill, tissues, cleaning, and extra plate requests.',
  },
  {
    name: 'Staff',
    columns: ['staff_id', 'name', 'email', 'role', 'active'],
    purpose: 'Staff directory and role assignments (no plaintext passwords stored here).',
  },
  {
    name: 'Analytics',
    columns: ['metric_key', 'metric_value', 'updated_at'],
    purpose: 'Aggregated orders, daily/weekly/monthly revenue, popular items, cancellations, and service stats.',
  },
];
