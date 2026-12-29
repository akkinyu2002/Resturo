/**
 * Router.gs — Google Apps Script Web App entry points (doGet / doPost).
 *
 * Important CORS Note:
 * Apps Script Web Apps do not reliably respond to browser OPTIONS preflights.
 * Frontend sends POST bodies as Content-Type: text/plain;charset=utf-8 containing JSON:
 * { "action": "...", "token": "optional-staff-bearer", "payload": { ... } }
 */
function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var action = String(params.action || 'health');

    switch (action) {
      case 'health':
        return jsonResponse_(true, { status: 'ok', service: 'patan-hearth-gas' }, 'Service active');
      case 'settings':
        return jsonResponse_(true, getSettings_(), 'Settings loaded');
      case 'directory':
        return jsonResponse_(true, getPublicDirectory_(), 'Directory loaded');
      case 'menu':
        return jsonResponse_(true, { categories: getCategories_(), items: getMenuItems_() }, 'Menu loaded');
      case 'session_orders':
        return jsonResponse_(true, getSessionOrders_(params.table_token, params.session_id), 'Orders loaded');
      case 'session_requests':
        return jsonResponse_(true, getSessionRequests_(params.table_token, params.session_id), 'Requests loaded');
      case 'staff_bootstrap':
        return jsonResponse_(true, getStaffBootstrapStatus_(), 'Bootstrap status loaded');
      default:
        return jsonResponse_(false, null, 'Unknown GET action: ' + action);
    }
  } catch (err) {
    logEvent_('ERROR', 'doGet', { message: String(err) });
    return jsonResponse_(false, null, cleanError_(err));
  }
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var action = String(body.action || '');
    var payload = body.payload || {};
    var staffToken = body.token || '';

    switch (action) {
      // Public Customer Endpoints
      case 'validate_table':
        return jsonResponse_(true, validateTableToken_(payload.table_token), 'Table verified');
      case 'create_order':
        return jsonResponse_(true, createOrder_(payload), 'Order created');
      case 'create_request':
        return jsonResponse_(true, createServiceRequest_(payload), 'Service request sent');
      case 'cancel_request':
        return jsonResponse_(true, cancelCustomerRequest_(payload.request_id, payload.table_token, payload.session_id), 'Request cancelled');

      // Staff Auth Endpoints
      case 'staff_login':
        return jsonResponse_(true, staffLogin_(payload.email, payload.password), 'Signed in');
      case 'staff_logout':
        revokeSessionToken_(staffToken);
        return jsonResponse_(true, null, 'Signed out');
      case 'staff_me': {
        var me = requireStaffAuth_(staffToken, null);
        return jsonResponse_(true, me, 'Authenticated');
      }

      // Protected Staff Operations
      case 'staff_orders':
        requireStaffAuth_(staffToken, 'orders');
        return jsonResponse_(true, getAllStaffOrders_(), 'Orders loaded');
      case 'staff_update_order': {
        var staff = requireStaffAuth_(staffToken, 'orders');
        return jsonResponse_(true, updateOrderStatus_(payload.order_id, payload, staff.role), 'Order updated');
      }
      case 'staff_requests': {
        var reqStaff = requireStaffAuth_(staffToken, null);
        if (['owner', 'manager', 'service', 'kitchen'].indexOf(reqStaff.role) === -1) {
          throw new Error('FORBIDDEN: Not allowed.');
        }
        return jsonResponse_(true, getAllStaffRequests_(), 'Service requests loaded');
      }
      case 'staff_update_request':
        requireStaffAuth_(staffToken, 'requests');
        return jsonResponse_(true, updateStaffRequestStatus_(payload.request_id, payload.status, payload.staff_note), 'Request updated');
      case 'staff_tables':
        requireStaffAuth_(staffToken, null);
        return jsonResponse_(true, getStaffTables_(), 'Tables loaded');
      case 'staff_reset_table':
        requireStaffAuth_(staffToken, 'tables');
        return jsonResponse_(true, resetTableSession_(payload.table_id), 'Table reset');
      case 'staff_regenerate_token':
        requireStaffAuth_(staffToken, 'qr');
        return jsonResponse_(true, regenerateTableToken_(payload.table_id), 'QR token regenerated');
      case 'staff_analytics':
        requireStaffAuth_(staffToken, 'analytics');
        return jsonResponse_(true, computeAnalytics_(), 'Analytics computed');
      case 'staff_invalidate_cache':
        requireStaffAuth_(staffToken, 'analytics');
        invalidateMenuCache_();
        return jsonResponse_(true, null, 'Menu cache cleared');

      default:
        return jsonResponse_(false, null, 'Unknown POST action: ' + action);
    }
  } catch (err) {
    logEvent_('ERROR', 'doPost', { message: String(err) });
    return jsonResponse_(false, null, cleanError_(err));
  }
}

function cleanError_(err) {
  var msg = String((err && err.message) || err || 'Unexpected server error');
  return msg.replace(/^(BAD_REQUEST|UNAUTHORIZED|FORBIDDEN|NOT_FOUND|CONFLICT):\s*/, '');
}
