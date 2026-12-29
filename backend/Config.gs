/**
 * Config.gs — Central configuration for Google Sheets + Apps Script backend.
 * Store sensitive values (SPREADSHEET_ID, STAFF_AUTH_HASHES, SESSION_SECRET)
 * inside Apps Script Project Settings -> Script Properties.
 * Never commit real IDs or secrets into source files.
 */
var APP_CONFIG = {
  RESTAURANT_ID: 'patan-hearth',
  SHEETS: {
    SETTINGS: 'Settings',
    MENU: 'Menu',
    CATEGORIES: 'Categories',
    TABLES: 'Tables',
    ORDERS: 'Orders',
    ORDER_ITEMS: 'Order_Items',
    SERVICE_REQUESTS: 'Service_Requests',
    STAFF: 'Staff',
    ANALYTICS: 'Analytics'
  },
  CACHE_TTL: {
    SETTINGS_SECONDS: 300,
    MENU_SECONDS: 180,
    CATEGORIES_SECONDS: 300
  },
  LOCK_TIMEOUT_MS: 10000,
  SESSION_TTL_SECONDS: 43200, // 12 hours
  DUPLICATE_REQUEST_WINDOW_MS: 120000 // 2 minutes
};

function getSpreadsheet_() {
  var props = PropertiesService.getScriptProperties();
  var sheetId = props.getProperty('SPREADSHEET_ID');
  if (sheetId) {
    return SpreadsheetApp.openById(sheetId);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function getSheet_(name) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    throw new Error('Required worksheet missing: ' + name);
  }
  return sheet;
}
