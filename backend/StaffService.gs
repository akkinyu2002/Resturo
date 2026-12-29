/**
 * StaffService.gs — Staff authentication backed by Script Properties (no plaintext in Sheets).
 */
function staffLogin_(email, password) {
  var normEmail = String(email || '').trim().toLowerCase();
  if (!normEmail || !password) {
    throw new Error('BAD_REQUEST: Email and password are required.');
  }

  var staffRows = readSheetObjects_(APP_CONFIG.SHEETS.STAFF);
  var member = staffRows.filter(function (s) {
    return String(s.email || '').trim().toLowerCase() === normEmail && parseBool_(s.active);
  })[0];

  if (!member) {
    throw new Error('UNAUTHORIZED: Invalid email or password.');
  }

  var props = PropertiesService.getScriptProperties();
  var hashMap = JSON.parse(props.getProperty('STAFF_AUTH_HASHES') || '{}');
  var storedHash = hashMap[normEmail];
  if (!storedHash || !verifyPasswordHash_(password, storedHash)) {
    throw new Error('UNAUTHORIZED: Invalid email or password.');
  }

  var safeStaff = {
    staff_id: String(member.staff_id),
    name: String(member.name),
    email: String(member.email),
    role: String(member.role),
    active: true
  };
  return issueSessionToken_(safeStaff);
}

function getStaffBootstrapStatus_() {
  var props = PropertiesService.getScriptProperties();
  var hashMap = JSON.parse(props.getProperty('STAFF_AUTH_HASHES') || '{}');
  var directory = readSheetObjects_(APP_CONFIG.SHEETS.STAFF)
    .filter(function (s) { return parseBool_(s.active); })
    .map(function (s) {
      return {
        staff_id: String(s.staff_id),
        name: String(s.name),
        email: String(s.email),
        role: String(s.role)
      };
    });
  return {
    needs_setup: Object.keys(hashMap).length === 0,
    mode: 'apps_script',
    configured_via_env: Object.keys(hashMap).length > 0,
    staff_directory: directory
  };
}
