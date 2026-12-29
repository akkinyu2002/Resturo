export type DietaryType = 'veg' | 'non_veg' | 'vegan' | 'beverage';
export type SpiceLevel = 'none' | 'mild' | 'medium' | 'hot';

export type OrderStatus =
  | 'pending'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'cancelled';

export type PaymentMethod = 'pay_at_counter' | 'esewa' | 'khalti';
export type PaymentStatus = 'unpaid' | 'pending_verification' | 'paid' | 'refunded';

export type ServiceRequestType =
  | 'water'
  | 'waiter'
  | 'bill'
  | 'tissues'
  | 'cleaning'
  | 'cutlery';

export type ServiceRequestStatus =
  | 'new'
  | 'acknowledged'
  | 'completed'
  | 'cancelled';

export type TableDerivedState =
  | 'available'
  | 'occupied'
  | 'active_order'
  | 'bill_requested'
  | 'needs_assistance';

export type StaffRole = 'owner' | 'manager' | 'kitchen' | 'service';

export interface RestaurantSettings {
  restaurant_id: string;
  restaurant_name: string;
  tagline: string;
  logo_url: string;
  address: string;
  contact_number: string;
  currency: string;
  tax_percentage: number;
  service_charge_percentage: number;
  opening_hours: string;
  restaurant_status: 'open' | 'closed' | 'paused';
  payment_methods: PaymentMethod[];
}

export interface CategoryRecord {
  category_id: string;
  category_name: string;
  image_url: string;
  active: boolean;
  sort_order: number;
}

export interface CustomizationOption {
  id: string;
  label: string;
  price_delta: number;
}

export interface MenuItemRecord {
  product_id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  image_url: string;
  available: boolean;
  featured: boolean;
  preparation_time: number;
  dietary_type: DietaryType;
  spice_level?: SpiceLevel;
  sort_order: number;
  sizes?: CustomizationOption[];
  addons?: CustomizationOption[];
}

export interface TableRecord {
  table_id: string;
  table_number: string;
  unique_token: string;
  active: boolean;
  current_session_id: string | null;
  seats?: number;
  zone?: string;
}

export interface OrderItemRecord {
  item_id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  customization: string;
  special_instruction: string;
  line_total: number;
}

export interface OrderRecord {
  order_id: string;
  restaurant_id: string;
  table_id: string;
  table_number?: string;
  session_id: string;
  order_timestamp: string;
  subtotal: number;
  tax: number;
  service_charge: number;
  total: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  customer_note: string;
  items?: OrderItemRecord[];
}

export interface ServiceRequestRecord {
  request_id: string;
  restaurant_id: string;
  table_id: string;
  table_number?: string;
  session_id: string;
  request_type: ServiceRequestType;
  timestamp: string;
  status: ServiceRequestStatus;
  staff_note: string;
}

export interface StaffMember {
  staff_id: string;
  name: string;
  email: string;
  role: StaffRole;
  active: boolean;
}

export interface AnalyticsSummary {
  total_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  total_revenue: number;
  daily_revenue: Array<{ date: string; revenue: number; orders: number }>;
  weekly_revenue: number;
  monthly_revenue: number;
  popular_products: Array<{ product_id: string; name: string; quantity: number; revenue: number }>;
  payment_breakdown: Array<{ method: string; count: number; amount: number }>;
  service_request_stats: Array<{ type: string; count: number; completed: number }>;
  average_order_value: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

export interface TableValidationPayload {
  restaurant: RestaurantSettings;
  table: {
    table_id: string;
    table_number: string;
    zone?: string;
    seats?: number;
  };
  session_id: string;
}

export interface CartSelection {
  cart_key: string;
  product_id: string;
  name: string;
  unit_base_price: number;
  selected_size?: CustomizationOption;
  selected_addons: CustomizationOption[];
  spice_preference?: SpiceLevel;
  quantity: number;
  special_instruction: string;
  image_url: string;
  category: string;
  dietary_type: DietaryType;
}

export interface CreateOrderInput {
  table_token: string;
  session_id: string;
  idempotency_key: string;
  payment_method: PaymentMethod;
  customer_note?: string;
  items: Array<{
    product_id: string;
    quantity: number;
    selected_size_id?: string;
    selected_addon_ids?: string[];
    spice_preference?: SpiceLevel;
    special_instruction?: string;
  }>;
}

export interface CreateServiceRequestInput {
  table_token: string;
  session_id: string;
  request_type: ServiceRequestType;
  staff_note?: string;
}

export interface StaffTableOverview {
  table_id: string;
  table_number: string;
  unique_token: string;
  active: boolean;
  current_session_id: string | null;
  seats: number;
  zone: string;
  state: TableDerivedState;
  active_order_count: number;
  active_order_total: number;
  open_request_count: number;
  bill_requested: boolean;
}

export interface StaffAuthState {
  token: string;
  staff: StaffMember;
  expires_at: string;
}

export interface StaffBootstrapStatus {
  needs_setup: boolean;
  mode: 'express' | 'apps_script';
  configured_via_env: boolean;
  staff_directory: Array<{ staff_id: string; name: string; email: string; role: StaffRole }>;
}

export interface PublicDirectoryTable {
  table_id: string;
  table_number: string;
  unique_token: string;
  zone: string;
  seats: number;
  state: TableDerivedState;
}
