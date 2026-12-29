/**
 * Utilities.gs — Batch sheet helpers, JSON response formatter, caching, and ID generation.
 */
function jsonResponse_(success, data, message) {
  var payload = {
    success: Boolean(success),
    data: data === undefined ? null : data,
    message: message || (success ? 'Operation completed' : 'Operation failed')
  };
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function readSheetObjects_(sheetName) {
  var sheet = getSheet_(sheetName);
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0].map(function (h) { return String(h).trim(); });
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (row.every(function (c) { return c === '' || c === null; })) continue;
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      obj[headers[j]] = row[j];
    }
    obj._rowIndex = i + 1;
    rows.push(obj);
  }
  return rows;
}

function appendSheetObject_(sheetName, obj) {
  var sheet = getSheet_(sheetName);
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var row = headers.map(function (h) {
    var key = String(h).trim();
    return obj[key] === undefined || obj[key] === null ? '' : obj[key];
  });
  sheet.appendRow(row);
}

function updateSheetRow_(sheetName, rowIndex, updates) {
  var sheet = getSheet_(sheetName);
  var lastCol = sheet.getLastColumn();
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var range = sheet.getRange(rowIndex, 1, 1, lastCol);
  var rowValues = range.getValues()[0];
  for (var j = 0; j < headers.length; j++) {
    var key = String(headers[j]).trim();
    if (Object.prototype.hasOwnProperty.call(updates, key)) {
      rowValues[j] = updates[key];
    }
  }
  range.setValues([rowValues]);
}

function parseBool_(val) {
  if (typeof val === 'boolean') return val;
  var s = String(val || '').trim().toLowerCase();
  return s === 'true' || s === 'yes' || s === '1';
}

function roundMoney_(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

function generateOrderId_(existingOrders) {
  var now = new Date();
  var tz = Session.getScriptTimeZone() || 'Asia/Kathmandu';
  var datePart = Utilities.formatDate(now, tz, 'yyyyMMdd');
  var prefix = 'ORD-' + datePart + '-';
  var maxSeq = 0;
  for (var i = 0; i < existingOrders.length; i++) {
    var id = String(existingOrders[i].order_id || '');
    if (id.indexOf(prefix) === 0) {
      var seq = parseInt(id.slice(prefix.length), 10);
      if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
    }
  }
  return prefix + String(maxSeq + 1).padStart(3, '0');
}

function generateToken_(prefix) {
  var raw = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  return (prefix || 'tk_') + raw.slice(0, 20);
}

function invalidateCache_(keys) {
  var cache = CacheService.getScriptCache();
  cache.removeAll(keys);
}

function sanitizeText_(str, maxLen) {
  var cleaned = String(str || '').replace(/[<>]/g, '').trim();
  // Prevent spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(cleaned)) {
    cleaned = "'" + cleaned;
  }
  return maxLen ? cleaned.slice(0, maxLen) : cleaned;
}

function logEvent_(level, action, detail) {
  Logger.log('[' + level + '] ' + action + ' :: ' + JSON.stringify(detail || {}));
}
