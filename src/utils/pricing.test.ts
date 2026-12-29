import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOrderTotals,
  calculateCartSubtotal,
  findUnavailableCartItems,
  formatNpr,
  buildCartKey,
} from './pricing';
import {
  canTransitionOrderStatus,
  canCustomerCancelRequest,
  deriveTableState,
  generateOrderId,
  isSafeUrl,
} from './workflow';
import { computeAnalytics } from './analytics';
import type { CartSelection, MenuItemRecord, OrderRecord, ServiceRequestRecord, TableRecord } from '../types/domain';

test('calculateOrderTotals applies Nepali service charge then VAT accurately', () => {
  const totals = calculateOrderTotals(1000, 13, 10);
  assert.equal(totals.subtotal, 1000);
  assert.equal(totals.service_charge, 100);
  assert.equal(totals.tax, 143); // 13% of 1100
  assert.equal(totals.total, 1243);
});

test('calculateOrderTotals handles zero tax and service charge safely', () => {
  const totals = calculateOrderTotals(450, 0, 0);
  assert.equal(totals.total, 450);
  assert.equal(totals.tax, 0);
  assert.equal(totals.service_charge, 0);
});

test('formatNpr formats amounts cleanly', () => {
  assert.equal(formatNpr(350), 'NPR 350');
  assert.equal(formatNpr(1243.5), 'NPR 1,243.50');
});

test('calculateCartSubtotal includes size and add-on price deltas', () => {
  const items: CartSelection[] = [
    {
      cart_key: buildCartKey('p1', 'large', ['cheese']),
      product_id: 'p1',
      name: 'Wood-Fired Pizza',
      unit_base_price: 550,
      selected_size: { id: 'large', label: 'Large', price_delta: 150 },
      selected_addons: [{ id: 'cheese', label: 'Extra Cheese', price_delta: 80 }],
      quantity: 2,
      special_instruction: '',
      image_url: '',
      category: 'Pizza',
      dietary_type: 'veg',
    },
  ];
  assert.equal(calculateCartSubtotal(items), 1560);
});

test('findUnavailableCartItems catches sold-out and removed items', () => {
  const menu: MenuItemRecord[] = [
    {
      product_id: 'm1',
      name: 'Steamed Momo',
      description: '',
      category: 'Momo',
      price: 260,
      image_url: '',
      available: true,
      featured: true,
      preparation_time: 12,
      dietary_type: 'veg',
      sort_order: 1,
    },
    {
      product_id: 'm2',
      name: 'Truffle Fries',
      description: '',
      category: 'Snacks',
      price: 320,
      image_url: '',
      available: false,
      featured: false,
      preparation_time: 10,
      dietary_type: 'veg',
      sort_order: 2,
    },
  ];
  const cart: CartSelection[] = [
    {
      cart_key: '1',
      product_id: 'm1',
      name: 'Steamed Momo',
      unit_base_price: 260,
      selected_addons: [],
      quantity: 1,
      special_instruction: '',
      image_url: '',
      category: 'Momo',
      dietary_type: 'veg',
    },
    {
      cart_key: '2',
      product_id: 'm2',
      name: 'Truffle Fries',
      unit_base_price: 320,
      selected_addons: [],
      quantity: 1,
      special_instruction: '',
      image_url: '',
      category: 'Snacks',
      dietary_type: 'veg',
    },
  ];
  const bad = findUnavailableCartItems(cart, menu);
  assert.equal(bad.length, 1);
  assert.equal(bad[0].product_id, 'm2');
});

test('order status transitions prevent reverting served or cancelled orders', () => {
  assert.equal(canTransitionOrderStatus('pending', 'accepted'), true);
  assert.equal(canTransitionOrderStatus('preparing', 'ready'), true);
  assert.equal(canTransitionOrderStatus('ready', 'served'), true);
  assert.equal(canTransitionOrderStatus('served', 'preparing'), false);
  assert.equal(canTransitionOrderStatus('cancelled', 'accepted'), false);
});

test('customers can only cancel unacknowledged service requests', () => {
  assert.equal(canCustomerCancelRequest('new'), true);
  assert.equal(canCustomerCancelRequest('acknowledged'), false);
  assert.equal(canCustomerCancelRequest('completed'), false);
  assert.equal(canCustomerCancelRequest('cancelled'), false);
});

test('deriveTableState keeps served session occupied until explicitly reset', () => {
  const table: TableRecord = {
    table_id: 't1',
    table_number: '01',
    unique_token: 'tok-1234567890123456',
    active: true,
    current_session_id: 'sess-1',
  };
  const servedOrders: OrderRecord[] = [
    {
      order_id: 'ORD-20261229-001',
      restaurant_id: 'patan-hearth',
      table_id: 't1',
      session_id: 'sess-1',
      order_timestamp: '2026-12-29T07:00:00.000Z',
      subtotal: 500,
      tax: 65,
      service_charge: 0,
      total: 565,
      payment_method: 'pay_at_counter',
      payment_status: 'unpaid',
      order_status: 'served',
      customer_note: '',
    },
  ];
  assert.equal(deriveTableState(table, servedOrders, []).state, 'occupied');

  const billReq: ServiceRequestRecord[] = [
    {
      request_id: 'REQ-1',
      restaurant_id: 'patan-hearth',
      table_id: 't1',
      session_id: 'sess-1',
      request_type: 'bill',
      timestamp: '2026-12-29T07:10:00.000Z',
      status: 'new',
      staff_note: '',
    },
  ];
  assert.equal(deriveTableState(table, servedOrders, billReq).state, 'bill_requested');

  const resetTable: TableRecord = { ...table, current_session_id: null };
  assert.equal(deriveTableState(resetTable, servedOrders, billReq).state, 'available');
});

test('generateOrderId increments sequence per calendar date', () => {
  const d = new Date('2026-12-29T10:00:00.000Z');
  assert.equal(generateOrderId([], d), 'ORD-20261229-001');
  assert.equal(generateOrderId(['ORD-20261229-001', 'ORD-20261229-009', 'ORD-20261228-020'], d), 'ORD-20261229-010');
});

test('isSafeUrl blocks javascript and data URIs', () => {
  assert.equal(isSafeUrl('https://example.com/img.jpg'), true);
  assert.equal(isSafeUrl('/src/assets/images/food.jpg'), true);
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeUrl('//evil.example/x'), false);
});

test('computeAnalytics excludes cancelled orders from revenue and popular products', () => {
  const orders: OrderRecord[] = [
    {
      order_id: 'ORD-1',
      restaurant_id: 'r1',
      table_id: 't1',
      session_id: 's1',
      order_timestamp: '2026-12-29T06:00:00.000Z',
      subtotal: 300,
      tax: 39,
      service_charge: 0,
      total: 339,
      payment_method: 'pay_at_counter',
      payment_status: 'paid',
      order_status: 'served',
      customer_note: '',
    },
    {
      order_id: 'ORD-2',
      restaurant_id: 'r1',
      table_id: 't2',
      session_id: 's2',
      order_timestamp: '2026-12-29T06:15:00.000Z',
      subtotal: 500,
      tax: 65,
      service_charge: 0,
      total: 565,
      payment_method: 'pay_at_counter',
      payment_status: 'unpaid',
      order_status: 'cancelled',
      customer_note: '',
    },
  ];
  const items = [
    {
      item_id: 'i1',
      order_id: 'ORD-1',
      product_id: 'm1',
      product_name: 'Masala Chiya',
      quantity: 3,
      unit_price: 100,
      customization: '',
      special_instruction: '',
      line_total: 300,
    },
    {
      item_id: 'i2',
      order_id: 'ORD-2',
      product_id: 'm2',
      product_name: 'Wood-Fired Pizza',
      quantity: 1,
      unit_price: 500,
      customization: '',
      special_instruction: '',
      line_total: 500,
    },
  ];
  const summary = computeAnalytics(orders, items, [], new Date('2026-12-29T08:00:00.000Z'));
  assert.equal(summary.total_orders, 2);
  assert.equal(summary.cancelled_orders, 1);
  assert.equal(summary.total_revenue, 339);
  assert.equal(summary.popular_products.length, 1);
  assert.equal(summary.popular_products[0].name, 'Masala Chiya');
});
