/**
 * TableService.gs — Table token validation, session lifecycle, and QR token regeneration.
 */
function findTableByToken_(token) {
  var tables = readSheetObjects_(APP_CONFIG.SHEETS.TABLES);
  for (var i = 0; i < tables.length; i++) {
    if (String(tables[i].unique_token) === String(token) && parseBool_(tables[i].active)) {
      return tables[i];
    }
  }
  return null;
}

function validateTableToken_(token) {
  if (!token || String(token).length < 12) {
    throw new Error('NOT_FOUND: Invalid table QR token.');
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(APP_CONFIG.LOCK_TIMEOUT_MS);
  try {
    var table = findTableByToken_(token);
    if (!table) {
      throw new Error('NOT_FOUND: Table QR code is inactive or replaced.');
    }
    var sessionId = String(table.current_session_id || '').trim();
    if (!sessionId) {
      sessionId = 'SESS-' + Date.now().toString(36).toUpperCase() + '-' + Utilities.getUuid().slice(0, 6);
      updateSheetRow_(APP_CONFIG.SHEETS.TABLES, table._rowIndex, { current_session_id: sessionId });
    }
    return {
      restaurant: getSettings_(),
      table: {
        table_id: String(table.table_id),
        table_number: String(table.table_number)
      },
      session_id: sessionId
    };
  } finally {
    lock.releaseLock();
  }
}

function getPublicDirectory_() {
  var tables = readSheetObjects_(APP_CONFIG.SHEETS.TABLES)
    .filter(function (t) { return parseBool_(t.active); })
    .map(function (t) {
      return {
        table_id: String(t.table_id),
        table_number: String(t.table_number),
        unique_token: String(t.unique_token),
        zone: 'Dining Room',
        seats: 4,
        state: t.current_session_id ? 'occupied' : 'available'
      };
    });
  return { settings: getSettings_(), tables: tables };
}

function getStaffTables_() {
  var tables = readSheetObjects_(APP_CONFIG.SHEETS.TABLES);
  var orders = readSheetObjects_(APP_CONFIG.SHEETS.ORDERS);
  var requests = readSheetObjects_(APP_CONFIG.SHEETS.SERVICE_REQUESTS);

  return tables.map(function (t) {
    var sessionId = String(t.current_session_id || '').trim();
    var state = 'available';
    var activeCount = 0;
    var activeTotal = 0;
    var openReqCount = 0;
    var billReq = false;

    if (sessionId) {
      state = 'occupied';
      orders.forEach(function (o) {
        if (String(o.table_id) === String(t.table_id) && String(o.session_id) === sessionId) {
          if (o.order_status !== 'cancelled') activeTotal += Number(o.total || 0);
          if (o.order_status !== 'served' && o.order_status !== 'cancelled') activeCount++;
        }
      });
      requests.forEach(function (r) {
        if (
          String(r.table_id) === String(t.table_id) &&
          String(r.session_id) === sessionId &&
          (r.status === 'new' || r.status === 'acknowledged')
        ) {
          openReqCount++;
          if (r.request_type === 'bill') billReq = true;
        }
      });
      if (billReq) state = 'bill_requested';
      else if (openReqCount > 0) state = 'needs_assistance';
      else if (activeCount > 0) state = 'active_order';
    }

    return {
      table_id: String(t.table_id),
      table_number: String(t.table_number),
      unique_token: String(t.unique_token),
      active: parseBool_(t.active),
      current_session_id: sessionId || null,
      seats: 4,
      zone: 'Dining Room',
      state: state,
      active_order_count: activeCount,
      active_order_total: roundMoney_(activeTotal),
      open_request_count: openReqCount,
      bill_requested: billReq
    };
  });
}

function resetTableSession_(tableId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(APP_CONFIG.LOCK_TIMEOUT_MS);
  try {
    var tables = readSheetObjects_(APP_CONFIG.SHEETS.TABLES);
    var table = tables.filter(function (t) { return String(t.table_id) === String(tableId); })[0];
    if (!table) throw new Error('NOT_FOUND: Table not found.');
    updateSheetRow_(APP_CONFIG.SHEETS.TABLES, table._rowIndex, { current_session_id: '' });
    return { table_id: table.table_id, table_number: table.table_number, current_session_id: null };
  } finally {
    lock.releaseLock();
  }
}

function regenerateTableToken_(tableId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(APP_CONFIG.LOCK_TIMEOUT_MS);
  try {
    var tables = readSheetObjects_(APP_CONFIG.SHEETS.TABLES);
    var table = tables.filter(function (t) { return String(t.table_id) === String(tableId); })[0];
    if (!table) throw new Error('NOT_FOUND: Table not found.');
    var newToken = generateToken_('ph_t' + table.table_number + '_');
    updateSheetRow_(APP_CONFIG.SHEETS.TABLES, table._rowIndex, {
      unique_token: newToken,
      current_session_id: ''
    });
    return { table_id: table.table_id, table_number: table.table_number, unique_token: newToken };
  } finally {
    lock.releaseLock();
  }
}
