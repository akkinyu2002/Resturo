import type {
  AnalyticsSummary,
  OrderItemRecord,
  OrderRecord,
  ServiceRequestRecord,
} from '../types/domain.ts';
import { roundMoney } from './pricing.ts';

export function computeAnalytics(
  orders: OrderRecord[],
  orderItems: OrderItemRecord[],
  serviceRequests: ServiceRequestRecord[],
  now = new Date(),
): AnalyticsSummary {
  const validOrders = orders.filter((o) => o.order_status !== 'cancelled');
  const cancelledOrders = orders.filter((o) => o.order_status === 'cancelled');

  const total_revenue = roundMoney(validOrders.reduce((sum, o) => sum + o.total, 0));
  const completed_orders = validOrders.filter((o) => o.order_status === 'served').length;
  const average_order_value =
    validOrders.length > 0 ? roundMoney(total_revenue / validOrders.length) : 0;

  // Daily revenue buckets for last 7 days
  const dailyMap = new Map<string, { revenue: number; orders: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dailyMap.set(key, { revenue: 0, orders: 0 });
  }

  const weekAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const monthAgoMs = now.getTime() - 30 * 24 * 60 * 60 * 1000;
  let weekly_revenue = 0;
  let monthly_revenue = 0;

  for (const order of validOrders) {
    const ms = new Date(order.order_timestamp).getTime();
    if (ms >= weekAgoMs) weekly_revenue = roundMoney(weekly_revenue + order.total);
    if (ms >= monthAgoMs) monthly_revenue = roundMoney(monthly_revenue + order.total);

    const key = order.order_timestamp.slice(0, 10);
    const bucket = dailyMap.get(key);
    if (bucket) {
      bucket.revenue = roundMoney(bucket.revenue + order.total);
      bucket.orders += 1;
    }
  }

  const daily_revenue = Array.from(dailyMap.entries()).map(([date, stats]) => ({
    date,
    revenue: stats.revenue,
    orders: stats.orders,
  }));

  // Popular products from non-cancelled orders
  const validOrderIds = new Set(validOrders.map((o) => o.order_id));
  const productMap = new Map<string, { product_id: string; name: string; quantity: number; revenue: number }>();
  for (const item of orderItems) {
    if (!validOrderIds.has(item.order_id)) continue;
    const existing = productMap.get(item.product_id) ?? {
      product_id: item.product_id,
      name: item.product_name,
      quantity: 0,
      revenue: 0,
    };
    existing.quantity += item.quantity;
    existing.revenue = roundMoney(existing.revenue + item.line_total);
    productMap.set(item.product_id, existing);
  }
  const popular_products = Array.from(productMap.values())
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, 6);

  // Payment breakdown
  const paymentMap = new Map<string, { method: string; count: number; amount: number }>();
  for (const order of validOrders) {
    const existing = paymentMap.get(order.payment_method) ?? {
      method: order.payment_method,
      count: 0,
      amount: 0,
    };
    existing.count += 1;
    existing.amount = roundMoney(existing.amount + order.total);
    paymentMap.set(order.payment_method, existing);
  }
  const payment_breakdown = Array.from(paymentMap.values());

  // Service request stats
  const reqMap = new Map<string, { type: string; count: number; completed: number }>();
  for (const req of serviceRequests) {
    const existing = reqMap.get(req.request_type) ?? {
      type: req.request_type,
      count: 0,
      completed: 0,
    };
    existing.count += 1;
    if (req.status === 'completed') existing.completed += 1;
    reqMap.set(req.request_type, existing);
  }
  const service_request_stats = Array.from(reqMap.values()).sort((a, b) => b.count - a.count);

  return {
    total_orders: orders.length,
    completed_orders,
    cancelled_orders: cancelledOrders.length,
    total_revenue,
    daily_revenue,
    weekly_revenue,
    monthly_revenue,
    popular_products,
    payment_breakdown,
    service_request_stats,
    average_order_value,
  };
}
