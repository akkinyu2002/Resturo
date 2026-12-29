/**
 * MenuService.gs — Cached settings, categories, and menu reads from Google Sheets.
 */
function getSettings_() {
  var cache = CacheService.getScriptCache();
  var cached = cache.get('settings_json');
  if (cached) return JSON.parse(cached);

  var rows = readSheetObjects_(APP_CONFIG.SHEETS.SETTINGS);
  var map = {};
  rows.forEach(function (r) {
    map[String(r.setting_key || '').trim()] = r.setting_value;
  });

  var settings = {
    restaurant_id: map.restaurant_id || APP_CONFIG.RESTAURANT_ID,
    restaurant_name: map.restaurant_name || 'Patan Hearth',
    tagline: map.tagline || '',
    logo_url: map.logo_url || '',
    address: map.address || '',
    contact_number: map.contact_number || '',
    currency: map.currency || 'NPR',
    tax_percentage: Number(map.tax_percentage || 13),
    service_charge_percentage: Number(map.service_charge_percentage || 10),
    opening_hours: map.opening_hours || '',
    restaurant_status: map.restaurant_status || 'open',
    payment_methods: String(map.payment_methods || 'pay_at_counter').split(',').map(function (s) { return s.trim(); })
  };

  cache.put('settings_json', JSON.stringify(settings), APP_CONFIG.CACHE_TTL.SETTINGS_SECONDS);
  return settings;
}

function getCategories_() {
  var cache = CacheService.getScriptCache();
  var cached = cache.get('categories_json');
  if (cached) return JSON.parse(cached);

  var rows = readSheetObjects_(APP_CONFIG.SHEETS.CATEGORIES)
    .filter(function (c) { return parseBool_(c.active); })
    .map(function (c) {
      return {
        category_id: String(c.category_id),
        category_name: String(c.category_name),
        image_url: String(c.image_url || ''),
        active: true,
        sort_order: Number(c.sort_order || 99)
      };
    })
    .sort(function (a, b) { return a.sort_order - b.sort_order; });

  cache.put('categories_json', JSON.stringify(rows), APP_CONFIG.CACHE_TTL.CATEGORIES_SECONDS);
  return rows;
}

function getMenuItems_() {
  var cache = CacheService.getScriptCache();
  var cached = cache.get('menu_json');
  if (cached) return JSON.parse(cached);

  var rows = readSheetObjects_(APP_CONFIG.SHEETS.MENU)
    .map(function (m) {
      return {
        product_id: String(m.product_id),
        name: String(m.name),
        description: String(m.description || ''),
        category: String(m.category || 'Other'),
        price: Number(m.price || 0),
        image_url: String(m.image_url || ''),
        available: parseBool_(m.available),
        featured: parseBool_(m.featured),
        preparation_time: Number(m.preparation_time || 10),
        dietary_type: String(m.dietary_type || 'veg'),
        spice_level: String(m.spice_level || 'none'),
        sort_order: Number(m.sort_order || 99)
      };
    })
    .sort(function (a, b) { return a.sort_order - b.sort_order; });

  cache.put('menu_json', JSON.stringify(rows), APP_CONFIG.CACHE_TTL.MENU_SECONDS);
  return rows;
}

function invalidateMenuCache_() {
  invalidateCache_(['settings_json', 'categories_json', 'menu_json']);
}
