/**
 * AnalyticsService.gs — Aggregates orders, revenue, popular products, payment split, and service requests.
 */
function computeAnalytics_() {
  var orders = readSheetObjects_(APP_CONFIG.SHEETS.ORDERS);
  var items = readSheetObjects_(APP_CONFIG.SHEETS.ORDER_ITEMS);
  var requests = readSheetObjects_(APP_CONFIG.SHEETS.SERVICE_REQUESTS);

  var validOrders = orders.filter(function (o) { return o.order_status !== 'cancelled'; });
  var cancelled = orders.filter(function (o) { return o.order_status === 'cancelled'; });
  var totalRevenue = 0;
  var completed = 0;
  var weeklyRev = 0;
  var monthlyRev = 0;
  var nowMs = Date.now();
  var weekMs = 7 * 86400000;
  var monthMs = 30 * 86400000;

  var dailyMap = {};
  for (var i = 6; i >= 0; i--) {
    var d = new Date(nowMs - i * 86400000).toISOString().slice(0, 10);
    dailyMap[d] = { date: d, revenue: 0, orders: 0 };
  }

  var validIds = {};
  var payMap = {};
  validOrders.forEach(function (o) {
    var amt = Number(o.total || 0);
    totalRevenue += amt;
    validIds[String(o.order_id)] = true;
    if (o.order_status === 'served') completed++;

    var ts = new Date(o.order_timestamp).getTime();
    if (nowMs - ts <= weekMs) weeklyRev += amt;
    if (nowMs - ts <= monthMs) monthlyRev += amt;

    var key = String(o.order_timestamp).slice(0, 10);
    if (dailyMap[key]) {
      dailyMap[key].revenue = roundMoney_(dailyMap[key].revenue + amt);
      dailyMap[key].orders += 1;
    }

    var pm = String(o.payment_method || 'pay_at_counter');
    if (!payMap[pm]) payMap[pm] = { method: pm, count: 0, amount: 0 };
    payMap[pm].count += 1;
    payMap[pm].amount = roundMoney_(payMap[pm].amount + amt);
  });

  var prodMap = {};
  items.forEach(function (it) {
    if (!validIds[String(it.order_id)]) return;
    var pid = String(it.product_id);
    if (!prodMap[pid]) prodMap[pid] = { product_id: pid, name: String(it.product_name), quantity: 0, revenue: 0 };
    prodMap[pid].quantity += Number(it.quantity || 0);
    prodMap[pid].revenue = roundMoney_(prodMap[pid].revenue + Number(it.line_total || 0));
  });

  var reqMap = {};
  requests.forEach(function (r) {
    var t = String(r.request_type);
    if (!reqMap[t]) reqMap[t] = { type: t, count: 0, completed: 0 };
    reqMap[t].count += 1;
    if (r.status === 'completed') reqMap[t].completed += 1;
  });

  return {
    total_orders: orders.length,
    completed_orders: completed,
    cancelled_orders: cancelled.length,
    total_revenue: roundMoney_(totalRevenue),
    daily_revenue: Object.keys(dailyMap).sort().map(function (k) { return dailyMap[k]; }),
    weekly_revenue: roundMoney_(weeklyRev),
    monthly_revenue: roundMoney_(monthlyRev),
    popular_products: Object.keys(prodMap).map(function (k) { return prodMap[k]; })
      .sort(function (a, b) { return b.quantity - a.quantity; }).slice(0, 6),
    payment_breakdown: Object.keys(payMap).map(function (k) { return payMap[k]; }),
    service_request_stats: Object.keys(reqMap).map(function (k) { return reqMap[k]; })
      .sort(function (a, b) { return b.count - a.count; }),
    average_order_value: validOrders.length > 0 ? roundMoney_(totalRevenue / validOrders.length) : 0
  };
}
