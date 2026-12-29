/**
 * Validation.gs — Input and state-transition validation rules.
 */
var ALLOWED_TRANSITIONS = {
  pending: ['accepted', 'preparing', 'cancelled'],
  accepted: ['preparing', 'ready', 'cancelled'],
  preparing: ['ready', 'served', 'cancelled'],
  ready: ['served', 'cancelled'],
  served: [],
  cancelled: []
};

var ALLOWED_REQUEST_TYPES = ['water', 'waiter', 'bill', 'tissues', 'cleaning', 'cutlery'];
var ALLOWED_REQUEST_STATUSES = ['new', 'acknowledged', 'completed', 'cancelled'];

function canTransitionOrder_(from, to) {
  if (from === to) return true;
  var allowed = ALLOWED_TRANSITIONS[from] || [];
  return allowed.indexOf(to) !== -1;
}

function canTransitionRequest_(from, to) {
  if (from === to) return true;
  if (from === 'completed' || from === 'cancelled') return false;
  if (from === 'new') return to === 'acknowledged' || to === 'completed' || to === 'cancelled';
  if (from === 'acknowledged') return to === 'completed' || to === 'cancelled';
  return false;
}

function validateOrderPayload_(body) {
  if (!body || !body.table_token || !body.session_id || !body.idempotency_key) {
    return 'Missing table token, session ID, or idempotency key.';
  }
  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
    return 'Order must contain between 1 and 50 line items.';
  }
  for (var i = 0; i < body.items.length; i++) {
    var item = body.items[i];
    var qty = Number(item.quantity);
    if (!item.product_id || !Number.isInteger(qty) || qty < 1 || qty > 30) {
      return 'Invalid item or quantity.';
    }
  }
  if (body.payment_method !== 'pay_at_counter') {
    return 'Online digital payment verification is not yet configured. Please choose Pay at Counter.';
  }
  return null;
}

function validateRequestPayload_(body) {
  if (!body || !body.table_token || !body.session_id) {
    return 'Missing table token or session ID.';
  }
  if (ALLOWED_REQUEST_TYPES.indexOf(body.request_type) === -1) {
    return 'Unsupported service request type.';
  }
  return null;
}
