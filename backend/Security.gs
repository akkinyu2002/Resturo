/**
 * Security.gs — Staff authentication (salted SHA-256 hashes stored in Script Properties,
 * NEVER plaintext in Google Sheets), session token verification, and role-based access control.
 */
var ROLE_PERMS = {
  owner: ['orders', 'kitchen', 'requests', 'tables', 'qr', 'analytics', 'payments'],
  manager: ['orders', 'kitchen', 'requests', 'tables', 'qr', 'analytics', 'payments'],
  kitchen: ['orders', 'kitchen', 'requests_read'],
  service: ['orders', 'requests', 'tables', 'payments']
};

function sha256Hex_(input) {
  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, input, Utilities.Charset.UTF_8);
  return raw.map(function (b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
}

function verifyPasswordHash_(password, storedSaltAndHash) {
  var parts = String(storedSaltAndHash || '').split(':');
  if (parts.length !== 2) return false;
  var salt = parts[0];
  var expected = parts[1];
  var actual = sha256Hex_(salt + ':' + password);
  if (actual.length !== expected.length) return false;
  var diff = 0;
  for (var i = 0; i < actual.length; i++) {
    diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Helper you can run once in the Apps Script Editor to store a salted hash for a staff account:
 * setStaffCredential_('owner@patanhearth.np', 'YourStrongPassword123!');
 */
function setStaffCredential_(email, plaintextPassword) {
  var props = PropertiesService.getScriptProperties();
  var map = JSON.parse(props.getProperty('STAFF_AUTH_HASHES') || '{}');
  var salt = Utilities.getUuid().replace(/-/g, '').slice(0, 16);
  map[String(email).trim().toLowerCase()] = salt + ':' + sha256Hex_(salt + ':' + plaintextPassword);
  props.setProperty('STAFF_AUTH_HASHES', JSON.stringify(map));
}

function issueSessionToken_(staffObj) {
  var token = generateToken_('st_');
  var cache = CacheService.getScriptCache();
  cache.put('sess_' + token, JSON.stringify(staffObj), APP_CONFIG.SESSION_TTL_SECONDS);
  return {
    token: token,
    staff: staffObj,
    expires_at: new Date(Date.now() + APP_CONFIG.SESSION_TTL_SECONDS * 1000).toISOString()
  };
}

function requireStaffAuth_(token, requiredPerm) {
  if (!token) throw new Error('UNAUTHORIZED: Authentication required.');
  var cache = CacheService.getScriptCache();
  var raw = cache.get('sess_' + token);
  if (!raw) throw new Error('UNAUTHORIZED: Session expired or invalid.');
  var staff = JSON.parse(raw);
  if (requiredPerm) {
    var perms = ROLE_PERMS[staff.role] || [];
    if (perms.indexOf(requiredPerm) === -1) {
      throw new Error('FORBIDDEN: Insufficient role permissions.');
    }
  }
  return staff;
}

function revokeSessionToken_(token) {
  if (!token) return;
  CacheService.getScriptCache().remove('sess_' + token);
}
