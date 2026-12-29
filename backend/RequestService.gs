/**
 * RequestService.gs — One-click customer service requests with duplicate prevention.
 */
function createServiceRequest_(body) {
  var err = validateRequestPayload_(body);
  if (err) throw new Error('BAD_REQUEST: ' + err);

  var lock = LockService.getScriptLock();
  lock.waitLock(APP_CONFIG.LOCK_TIMEOUT_MS);
  try {
    var table = findTableByToken_(body.table_token);
    if (!table || String(table.current_session_id) !== String(body.session_id)) {
      throw new Error('FORBIDDEN: Table session invalid or ended.');
    }

    var existing = readSheetObjects_(APP_CONFIG.SHEETS.SERVICE_REQUESTS);
    var cutoff = Date.now() - APP_CONFIG.DUPLICATE_REQUEST_WINDOW_MS;
    var dup = existing.filter(function (r) {
      return String(r.table_id) === String(table.table_id) &&
        String(r.session_id) === String(table.current_session_id) &&
        String(r.request_type) === String(body.request_type) &&
        (r.status === 'new' || r.status === 'acknowledged') &&
        new Date(r.timestamp).getTime() > cutoff;
    })[0];

    if (dup) throw new Error('CONFLICT: A matching request is already active for this table.');

    var record = {
      request_id: 'REQ-' + Date.now().toString(36).toUpperCase(),
      restaurant_id: getSettings_().restaurant_id,
      table_id: String(table.table_id),
      session_id: String(table.current_session_id),
      request_type: String(body.request_type),
      timestamp: new Date().toISOString(),
      status: 'new',
      staff_note: sanitizeText_(body.staff_note || '', 200)
    };

    appendSheetObject_(APP_CONFIG.SHEETS.SERVICE_REQUESTS, record);
    record.table_number = String(table.table_number);
    return record;
  } finally {
    lock.releaseLock();
  }
}

function getSessionRequests_(tableToken, sessionId) {
  var table = findTableByToken_(tableToken);
  if (!table || String(table.current_session_id) !== String(sessionId)) return [];
  return readSheetObjects_(APP_CONFIG.SHEETS.SERVICE_REQUESTS)
    .filter(function (r) {
      return String(r.table_id) === String(table.table_id) && String(r.session_id) === String(sessionId);
    })
    .reverse();
}

function cancelCustomerRequest_(requestId, tableToken, sessionId) {
  var lock = LockService.getScriptLock();
  lock.waitLock(APP_CONFIG.LOCK_TIMEOUT_MS);
  try {
    var table = findTableByToken_(tableToken);
    if (!table || String(table.current_session_id) !== String(sessionId)) {
      throw new Error('FORBIDDEN: Invalid table session.');
    }
    var reqs = readSheetObjects_(APP_CONFIG.SHEETS.SERVICE_REQUESTS);
    var target = reqs.filter(function (r) {
      return String(r.request_id) === String(requestId) &&
        String(r.table_id) === String(table.table_id) &&
        String(r.session_id) === String(sessionId);
    })[0];
    if (!target) throw new Error('NOT_FOUND: Request not found.');
    if (String(target.status) !== 'new') {
      throw new Error('CONFLICT: Cannot cancel after staff acknowledgement.');
    }
    updateSheetRow_(APP_CONFIG.SHEETS.SERVICE_REQUESTS, target._rowIndex, { status: 'cancelled' });
    target.status = 'cancelled';
    return target;
  } finally {
    lock.releaseLock();
  }
}

function getAllStaffRequests_() {
  var tables = readSheetObjects_(APP_CONFIG.SHEETS.TABLES);
  var numById = {};
  tables.forEach(function (t) { numById[String(t.table_id)] = String(t.table_number); });
  return readSheetObjects_(APP_CONFIG.SHEETS.SERVICE_REQUESTS)
    .map(function (r) {
      r.table_number = numById[String(r.table_id)] || String(r.table_id);
      return r;
    })
    .reverse();
}

function updateStaffRequestStatus_(requestId, status, staffNote) {
  var lock = LockService.getScriptLock();
  lock.waitLock(APP_CONFIG.LOCK_TIMEOUT_MS);
  try {
    var reqs = readSheetObjects_(APP_CONFIG.SHEETS.SERVICE_REQUESTS);
    var target = reqs.filter(function (r) { return String(r.request_id) === String(requestId); })[0];
    if (!target) throw new Error('NOT_FOUND: Service request not found.');
    if (!canTransitionRequest_(String(target.status), String(status))) {
      throw new Error('CONFLICT: Invalid request status transition.');
    }
    var patch = { status: String(status) };
    if (typeof staffNote === 'string') patch.staff_note = sanitizeText_(staffNote, 200);
    updateSheetRow_(APP_CONFIG.SHEETS.SERVICE_REQUESTS, target._rowIndex, patch);
    return Object.assign({}, target, patch);
  } finally {
    lock.releaseLock();
  }
}
