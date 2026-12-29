/**
 * OrderService.gs — Server-verified order creation (LockService + idempotency + price snapshot),
 * session-scoped order tracking, and staff order transitions.
 */
function createOrder_(body) {
  var validationError = validateOrderPayload_(body);
  if (validationError) throw new Error('BAD_REQUEST: ' + validationError);

  var lock = LockService.getScriptLock();
  lock.waitLock(APP_CONFIG.LOCK_TIMEOUT_MS);
  try {
    var cache = CacheService.getScriptCache();
    var idemKey = 'idem_' + String(body.idempotency_key).slice(0, 64);
    var existingOrderId = cache.get(idemKey);
    if (existingOrderId) {
      var orders = readSheetObjects_(APP_CONFIG.SHEETS.ORDERS);
      var dup = orders.filter(function (o) { return String(o.order_id) === existingOrderId; })[0];
      if (dup) {
        dup.items = readSheetObjects_(APP_CONFIG.SHEETS.ORDER_ITEMS)
          .filter(function (i) { return String(i.order_id) === existingOrderId; });
        return dup;
      }
    }

    var table = findTableByToken_(body.table_token);
    if (!table || String(table.current_session_id) !== String(body.session_id)) {
      throw new Error('FORBIDDEN: Table session is invalid or expired.');
    }

    var settings = getSettings_();
    var menuItems = getMenuItems_();
    var menuById = {};
    menuItems.forEach(function (m) { menuById[m.product_id] = m; });

    var subtotal = 0;
    var preparedItems = [];
    for (var i = 0; i < body.items.length; i++) {
      var line = body.items[i];
      var product = menuById[String(line.product_id)];
      if (!product) throw new Error('BAD_REQUEST: Menu item not found: ' + line.product_id);
      if (!product.available) throw new Error('CONFLICT: "' + product.name + '" is currently unavailable.');

      var qty = Number(line.quantity);
      var unitPrice = roundMoney_(product.price);
      var lineTotal = roundMoney_(unitPrice * qty);
      subtotal = roundMoney_(subtotal + lineTotal);

      preparedItems.push({
        item_id: 'OI-' + Date.now().toString(36) + '-' + i,
        product_id: product.product_id,
        product_name: product.name,
        quantity: qty,
        unit_price: unitPrice,
        customization: sanitizeText_(line.spice_preference ? 'Spice: ' + line.spice_preference : '', 120),
        special_instruction: sanitizeText_(line.special_instruction || '', 200),
        line_total: lineTotal
      });
    }

    var serviceCharge = roundMoney_((subtotal * settings.service_charge_percentage) / 100);
    var tax = roundMoney_(((subtotal + serviceCharge) * settings.tax_percentage) / 100);
    var total = roundMoney_(subtotal + serviceCharge + tax);

    var existingOrders = readSheetObjects_(APP_CONFIG.SHEETS.ORDERS);
    var orderId = generateOrderId_(existingOrders);
    var timestamp = new Date().toISOString();

    var orderRow = {
      order_id: orderId,
      restaurant_id: settings.restaurant_id,
      table_id: String(table.table_id),
      session_id: String(table.current_session_id),
      order_timestamp: timestamp,
      subtotal: subtotal,
      tax: tax,
      service_charge: serviceCharge,
      total: total,
      payment_method: 'pay_at_counter',
      payment_status: 'unpaid',
      order_status: 'pending',
      customer_note: sanitizeText_(body.customer_note || '', 300)
    };

    appendSheetObject_(APP_CONFIG.SHEETS.ORDERS, orderRow);

    // Batch-append all order items in a single write
    var itemsSheet = getSheet_(APP_CONFIG.SHEETS.ORDER_ITEMS);
    var itemRows = preparedItems.map(function (pi) {
      pi.order_id = orderId;
      return [
        pi.item_id, pi.order_id, pi.product_id, pi.product_name,
        pi.quantity, pi.unit_price, pi.customization, pi.special_instruction, pi.line_total
      ];
    });
    if (itemRows.length > 0) {
      itemsSheet.getRange(itemsSheet.getLastRow() + 1, 1, itemRows.length, 9).setValues(itemRows);
    }

    cache.put(idemKey, orderId, 3600);
    orderRow.table_number = String(table.table_number);
    orderRow.items = preparedItems;
    return orderRow;
  } finally {
    lock.releaseLock();
  }
}

function getSessionOrders_(tableToken, sessionId) {
  var table = findTableByToken_(tableToken);
  if (!table || String(table.current_session_id) !== String(sessionId)) return [];
  var allItems = readSheetObjects_(APP_CONFIG.SHEETS.ORDER_ITEMS);
  return readSheetObjects_(APP_CONFIG.SHEETS.ORDERS)
    .filter(function (o) {
      return String(o.table_id) === String(table.table_id) && String(o.session_id) === String(sessionId);
    })
    .map(function (o) {
      o.table_number = String(table.table_number);
      o.items = allItems.filter(function (i) { return String(i.order_id) === String(o.order_id); });
      return o;
    })
    .reverse();
}

function getAllStaffOrders_() {
  var tables = readSheetObjects_(APP_CONFIG.SHEETS.TABLES);
  var tableNumById = {};
  tables.forEach(function (t) { tableNumById[String(t.table_id)] = String(t.table_number); });
  var allItems = readSheetObjects_(APP_CONFIG.SHEETS.ORDER_ITEMS);
  return readSheetObjects_(APP_CONFIG.SHEETS.ORDERS)
    .map(function (o) {
      o.table_number = tableNumById[String(o.table_id)] || String(o.table_id);
      o.items = allItems.filter(function (i) { return String(i.order_id) === String(o.order_id); });
      return o;
    })
    .reverse();
}

function updateOrderStatus_(orderId, updates, staffRole) {
  var lock = LockService.getScriptLock();
  lock.waitLock(APP_CONFIG.LOCK_TIMEOUT_MS);
  try {
    var orders = readSheetObjects_(APP_CONFIG.SHEETS.ORDERS);
    var order = orders.filter(function (o) { return String(o.order_id) === String(orderId); })[0];
    if (!order) throw new Error('NOT_FOUND: Order not found.');

    var patch = {};
    if (updates.order_status) {
      if (!canTransitionOrder_(String(order.order_status), String(updates.order_status))) {
        throw new Error('CONFLICT: Invalid order status transition.');
      }
      patch.order_status = String(updates.order_status);
    }
    if (updates.payment_status) {
      if ((ROLE_PERMS[staffRole] || []).indexOf('payments') === -1) {
        throw new Error('FORBIDDEN: Insufficient permissions to update payment status.');
      }
      patch.payment_status = String(updates.payment_status);
    }
    updateSheetRow_(APP_CONFIG.SHEETS.ORDERS, order._rowIndex, patch);
    return Object.assign({}, order, patch);
  } finally {
    lock.releaseLock();
  }
}
