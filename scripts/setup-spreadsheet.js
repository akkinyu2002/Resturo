/**
 * setup-spreadsheet.js — Paste this function into Google Apps Script Editor
 * and run `setupSpreadsheet()` once on a new blank Google Sheet to create
 * all 9 worksheets with validated headers and starter settings.
 */
function setupSpreadsheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var schema = {
    Settings: ['setting_key', 'setting_value'],
    Menu: [
      'product_id', 'name', 'description', 'category', 'price',
      'image_url', 'available', 'featured', 'preparation_time', 'dietary_type', 'sort_order',
    ],
    Categories: ['category_id', 'category_name', 'image_url', 'active', 'sort_order'],
    Tables: ['table_id', 'table_number', 'unique_token', 'active', 'current_session_id'],
    Orders: [
      'order_id', 'restaurant_id', 'table_id', 'session_id', 'order_timestamp',
      'subtotal', 'tax', 'service_charge', 'total', 'payment_method',
      'payment_status', 'order_status', 'customer_note',
    ],
    Order_Items: [
      'item_id', 'order_id', 'product_id', 'product_name', 'quantity',
      'unit_price', 'customization', 'special_instruction', 'line_total',
    ],
    Service_Requests: [
      'request_id', 'restaurant_id', 'table_id', 'session_id',
      'request_type', 'timestamp', 'status', 'staff_note',
    ],
    Staff: ['staff_id', 'name', 'email', 'role', 'active'],
    Analytics: ['metric_key', 'metric_value', 'updated_at'],
  };

  Object.keys(schema).forEach(function (name) {
    var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
    var headers = schema[name];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  });

  // Seed default Settings rows only if empty
  var settingsSheet = ss.getSheetByName('Settings');
  if (settingsSheet.getLastRow() < 2) {
    settingsSheet.getRange(2, 1, 10, 2).setValues([
      ['restaurant_id', 'patan-hearth'],
      ['restaurant_name', 'Patan Hearth'],
      ['address', 'Mangal Bazaar Lane, Patan, Lalitpur 44700'],
      ['contact_number', '+977 1-5524810'],
      ['currency', 'NPR'],
      ['tax_percentage', '13'],
      ['service_charge_percentage', '10'],
      ['opening_hours', '07:30 AM – 09:30 PM'],
      ['restaurant_status', 'open'],
      ['payment_methods', 'pay_at_counter'],
    ]);
  }

  // Seed initial Categories only if empty
  var catSheet = ss.getSheetByName('Categories');
  if (catSheet.getLastRow() < 2) {
    catSheet.getRange(2, 1, 9, 5).setValues([
      ['breakfast', 'Breakfast', '', true, 1],
      ['momo', 'Momo', '', true, 2],
      ['pizza', 'Pizza', '', true, 3],
      ['snacks', 'Snacks', '', true, 4],
      ['burgers', 'Burgers', '', true, 5],
      ['main-course', 'Main Course', '', true, 6],
      ['coffee', 'Coffee', '', true, 7],
      ['drinks', 'Drinks', '', true, 8],
      ['desserts', 'Desserts', '', true, 9],
    ]);
  }

  // Seed 4 initial tables with unpredictable tokens only if empty
  var tablesSheet = ss.getSheetByName('Tables');
  if (tablesSheet.getLastRow() < 2) {
    var rows = [];
    for (var i = 1; i <= 4; i++) {
      var num = String(i).padStart(2, '0');
      var tok = 'ph_t' + num + '_' + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
      rows.push(['T-' + num, num, tok, true, '']);
    }
    tablesSheet.getRange(2, 1, rows.length, 5).setValues(rows);
  }
}
