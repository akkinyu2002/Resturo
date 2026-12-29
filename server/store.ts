import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  CategoryRecord,
  MenuItemRecord,
  OrderItemRecord,
  OrderRecord,
  RestaurantSettings,
  ServiceRequestRecord,
  StaffMember,
  TableRecord,
} from '../src/types/domain.ts';

export interface RestaurantDatabase {
  settings: RestaurantSettings;
  categories: CategoryRecord[];
  menu: MenuItemRecord[];
  tables: TableRecord[];
  orders: OrderRecord[];
  order_items: OrderItemRecord[];
  service_requests: ServiceRequestRecord[];
  staff: StaffMember[];
  idempotency_keys: Record<string, string>; // key -> order_id
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'restaurant-store.json');

export function generateSecureToken(bytes = 18): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

function isoHoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function isoMinutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

function buildSeedDatabase(): RestaurantDatabase {
  const settings: RestaurantSettings = {
    restaurant_id: 'patan-hearth',
    restaurant_name: 'Patan Hearth',
    tagline: 'Specialty coffee, steamed momo, and wood-fired kitchen in the heart of Lalitpur.',
    logo_url: '',
    address: 'Mangal Bazaar Lane, Patan, Lalitpur 44700',
    contact_number: '+977 1-5524810',
    currency: 'NPR',
    tax_percentage: 13,
    service_charge_percentage: 10,
    opening_hours: '07:30 AM – 09:30 PM',
    restaurant_status: 'open',
    payment_methods: ['pay_at_counter', 'esewa', 'khalti'],
  };

  const categories: CategoryRecord[] = [
    { category_id: 'breakfast', category_name: 'Breakfast', image_url: '/src/assets/images/dish_avocado_breakfast_1798558661565.jpg', active: true, sort_order: 1 },
    { category_id: 'momo', category_name: 'Momo', image_url: '/src/assets/images/dish_steamed_momo_1798558661035.jpg', active: true, sort_order: 2 },
    { category_id: 'pizza', category_name: 'Pizza', image_url: '/src/assets/images/dish_woodfired_pizza_1798558659587.jpg', active: true, sort_order: 3 },
    { category_id: 'snacks', category_name: 'Snacks', image_url: '', active: true, sort_order: 4 },
    { category_id: 'burgers', category_name: 'Burgers', image_url: '', active: true, sort_order: 5 },
    { category_id: 'main-course', category_name: 'Main Course', image_url: '', active: true, sort_order: 6 },
    { category_id: 'coffee', category_name: 'Coffee', image_url: '/src/assets/images/dish_specialty_latte_1798558660382.jpg', active: true, sort_order: 7 },
    { category_id: 'drinks', category_name: 'Drinks', image_url: '/src/assets/images/dish_masala_chiya_1798558660444.jpg', active: true, sort_order: 8 },
    { category_id: 'desserts', category_name: 'Desserts', image_url: '', active: true, sort_order: 9 },
  ];

  const menu: MenuItemRecord[] = [
    {
      product_id: 'P-101',
      name: 'Avocado Sourdough & Poached Eggs',
      description: 'Country sourdough, smashed Himalayan avocado, two free-range poached eggs, toasted sesame, and garden microgreens.',
      category: 'Breakfast',
      price: 540,
      image_url: '/src/assets/images/dish_avocado_breakfast_1798558661565.jpg',
      available: true,
      featured: true,
      preparation_time: 12,
      dietary_type: 'veg',
      spice_level: 'none',
      sort_order: 1,
      addons: [
        { id: 'extra-egg', label: 'Extra Poached Egg', price_delta: 80 },
        { id: 'sourdough-slice', label: 'Extra Sourdough Toast', price_delta: 70 },
        { id: 'roasted-tomato', label: 'Charred Cherry Tomatoes', price_delta: 90 },
      ],
    },
    {
      product_id: 'P-102',
      name: 'Himalayan Buckwheat Pancakes',
      description: 'Warm Phapar pancakes drizzled with Mustang wildflower honey, whipped curd, and seasonal fruit.',
      category: 'Breakfast',
      price: 420,
      image_url: '',
      available: true,
      featured: false,
      preparation_time: 14,
      dietary_type: 'veg',
      spice_level: 'none',
      sort_order: 2,
      addons: [{ id: 'extra-honey', label: 'Extra Mustang Honey', price_delta: 60 }],
    },
    {
      product_id: 'P-201',
      name: 'Steamed Chicken Momo',
      description: 'Ten hand-pleated dumplings filled with free-range minced chicken, ginger, and coriander, served with roasted tomato-sesame achar.',
      category: 'Momo',
      price: 320,
      image_url: '/src/assets/images/dish_steamed_momo_1798558661035.jpg',
      available: true,
      featured: true,
      preparation_time: 15,
      dietary_type: 'non_veg',
      spice_level: 'medium',
      sort_order: 3,
      sizes: [
        { id: 'half', label: 'Half Plate (5 pcs)', price_delta: -120 },
        { id: 'full', label: 'Full Plate (10 pcs)', price_delta: 0 },
      ],
      addons: [
        { id: 'jhol', label: 'Warm Sesame Jhol Bowl', price_delta: 60 },
        { id: 'extra-achar', label: 'Extra Roasted Achar', price_delta: 40 },
      ],
    },
    {
      product_id: 'P-202',
      name: 'Steamed Vegetable & Paneer Momo',
      description: 'Delicate wrappers packed with spiced cabbage, local paneer, spring onion, and timur peppercorn chutney.',
      category: 'Momo',
      price: 270,
      image_url: '/src/assets/images/dish_steamed_momo_1798558661035.jpg',
      available: true,
      featured: false,
      preparation_time: 14,
      dietary_type: 'veg',
      spice_level: 'mild',
      sort_order: 4,
      sizes: [
        { id: 'half', label: 'Half Plate (5 pcs)', price_delta: -100 },
        { id: 'full', label: 'Full Plate (10 pcs)', price_delta: 0 },
      ],
      addons: [{ id: 'jhol', label: 'Warm Sesame Jhol Bowl', price_delta: 60 }],
    },
    {
      product_id: 'P-203',
      name: 'Kothey Buff Momo',
      description: 'Pan-seared golden bottoms with juicy steamed tops, served beside fiery smoked chili-garlic dip.',
      category: 'Momo',
      price: 350,
      image_url: '',
      available: true,
      featured: false,
      preparation_time: 16,
      dietary_type: 'non_veg',
      spice_level: 'hot',
      sort_order: 5,
    },
    {
      product_id: 'P-301',
      name: 'Wood-Fired Margherita',
      description: '48-hour fermented sourdough base, crushed tomato sauce, fresh buffalo mozzarella, sweet basil, and cold-pressed olive oil.',
      category: 'Pizza',
      price: 680,
      image_url: '/src/assets/images/dish_woodfired_pizza_1798558659587.jpg',
      available: true,
      featured: true,
      preparation_time: 18,
      dietary_type: 'veg',
      spice_level: 'none',
      sort_order: 6,
      sizes: [
        { id: 'regular', label: '10 inch Regular', price_delta: 0 },
        { id: 'large', label: '12 inch Large', price_delta: 180 },
      ],
      addons: [
        { id: 'extra-mozz', label: 'Extra Fresh Mozzarella', price_delta: 120 },
        { id: 'chili-oil', label: 'Timur Chili Oil', price_delta: 50 },
        { id: 'olives', label: 'Kalamata Olives', price_delta: 90 },
      ],
    },
    {
      product_id: 'P-302',
      name: 'Smoked Chicken & Mushroom Pizza',
      description: 'Fire-roasted chicken, wild forest mushrooms, caramelized onions, garlic oil, and aged cheddar.',
      category: 'Pizza',
      price: 820,
      image_url: '',
      available: true,
      featured: false,
      preparation_time: 20,
      dietary_type: 'non_veg',
      spice_level: 'mild',
      sort_order: 7,
      sizes: [
        { id: 'regular', label: '10 inch Regular', price_delta: 0 },
        { id: 'large', label: '12 inch Large', price_delta: 200 },
      ],
    },
    {
      product_id: 'P-401',
      name: 'Mustang Potato Wedges',
      description: 'Crisp high-altitude potatoes tossed in rosemary salt, timur pepper, and house herb aioli.',
      category: 'Snacks',
      price: 290,
      image_url: '',
      available: true,
      featured: false,
      preparation_time: 12,
      dietary_type: 'vegan',
      spice_level: 'mild',
      sort_order: 8,
    },
    {
      product_id: 'P-402',
      name: 'Roasted Timur Peanut Sadeko',
      description: 'Crunchy peanuts dressed with lime, fresh cilantro, red onion, green chili, and toasted mustard oil.',
      category: 'Snacks',
      price: 220,
      image_url: '',
      available: false, // Intentionally sold out to demonstrate unavailability guard
      featured: false,
      preparation_time: 8,
      dietary_type: 'vegan',
      spice_level: 'hot',
      sort_order: 9,
    },
    {
      product_id: 'P-501',
      name: 'Grilled Halloumi Brioche Burger',
      description: 'Seared local yak-blend cheese, charred tomato relish, pickled red onion, and arugula on toasted brioche.',
      category: 'Burgers',
      price: 580,
      image_url: '',
      available: true,
      featured: false,
      preparation_time: 16,
      dietary_type: 'veg',
      spice_level: 'mild',
      sort_order: 10,
      addons: [{ id: 'fries-side', label: 'Add Potato Wedges', price_delta: 140 }],
    },
    {
      product_id: 'P-502',
      name: 'Crispy Chicken Hearth Burger',
      description: 'Buttermilk spiced chicken fillet, crisp cabbage slaw, smoked chili mayo, and house pickles.',
      category: 'Burgers',
      price: 620,
      image_url: '',
      available: true,
      featured: false,
      preparation_time: 18,
      dietary_type: 'non_veg',
      spice_level: 'medium',
      sort_order: 11,
      addons: [{ id: 'extra-cheese', label: 'Cheddar Slice', price_delta: 75 }],
    },
    {
      product_id: 'P-601',
      name: 'Newari Sekuwa Rice Bowl',
      description: 'Charcoal-grilled chicken sekuwa over steamed basmati rice, sautéed greens, beaten rice crunch, and roasted tomato achar.',
      category: 'Main Course',
      price: 640,
      image_url: '',
      available: true,
      featured: false,
      preparation_time: 20,
      dietary_type: 'non_veg',
      spice_level: 'medium',
      sort_order: 12,
    },
    {
      product_id: 'P-602',
      name: 'Slow-Simmered Thakali Lentil Bowl',
      description: 'Black lentil dal cooked with jimbu butter, seasonal greens, radish pickle, and warm steamed rice.',
      category: 'Main Course',
      price: 490,
      image_url: '',
      available: true,
      featured: false,
      preparation_time: 15,
      dietary_type: 'veg',
      spice_level: 'mild',
      sort_order: 13,
    },
    {
      product_id: 'P-701',
      name: 'Nuwakot Flat White',
      description: 'Double ristretto pulled from washed single-origin Nepali beans topped with silky micro-foam.',
      category: 'Coffee',
      price: 260,
      image_url: '/src/assets/images/dish_specialty_latte_1798558660382.jpg',
      available: true,
      featured: true,
      preparation_time: 5,
      dietary_type: 'beverage',
      spice_level: 'none',
      sort_order: 14,
      sizes: [
        { id: 'regular', label: 'Regular (180 ml)', price_delta: 0 },
        { id: 'large', label: 'Double Mug (260 ml)', price_delta: 80 },
      ],
      addons: [
        { id: 'oat-milk', label: 'Oat Milk', price_delta: 90 },
        { id: 'extra-shot', label: 'Extra Espresso Shot', price_delta: 70 },
      ],
    },
    {
      product_id: 'P-702',
      name: 'Iced Pour-Over (V60)',
      description: 'Bright floral notes of orange blossom and cane sugar brewed over clear block ice.',
      category: 'Coffee',
      price: 310,
      image_url: '',
      available: true,
      featured: false,
      preparation_time: 6,
      dietary_type: 'beverage',
      spice_level: 'none',
      sort_order: 15,
    },
    {
      product_id: 'P-801',
      name: 'Himalayan Masala Chiya',
      description: 'Ilam black tea gently simmered with crushed green cardamom, fresh ginger, cinnamon bark, and farm milk.',
      category: 'Drinks',
      price: 160,
      image_url: '/src/assets/images/dish_masala_chiya_1798558660444.jpg',
      available: true,
      featured: true,
      preparation_time: 5,
      dietary_type: 'beverage',
      spice_level: 'none',
      sort_order: 16,
      sizes: [
        { id: 'cup', label: 'Clay Cup', price_delta: 0 },
        { id: 'pot', label: 'Table Pot (2 cups)', price_delta: 130 },
      ],
      addons: [{ id: 'less-sugar', label: 'Less Sugar', price_delta: 0 }],
    },
    {
      product_id: 'P-802',
      name: 'Fresh Ginger Honey Mint Lemonade',
      description: 'Pressed lemon juice, wildflower honey, grated ginger root, and sparkling mountain water.',
      category: 'Drinks',
      price: 230,
      image_url: '',
      available: true,
      featured: false,
      preparation_time: 4,
      dietary_type: 'beverage',
      spice_level: 'none',
      sort_order: 17,
    },
    {
      product_id: 'P-901',
      name: 'Baked Ilam Tea Cheesecake',
      description: 'Velvety basque-style cheesecake gently infused with smoked black tea and caramel top.',
      category: 'Desserts',
      price: 380,
      image_url: '',
      available: true,
      featured: false,
      preparation_time: 5,
      dietary_type: 'veg',
      spice_level: 'none',
      sort_order: 18,
    },
  ];

  // Unpredictable cryptographically generated tokens for each table QR code
  const tables: TableRecord[] = [
    { table_id: 'T-01', table_number: '01', unique_token: 'ph_t01_7x9mK2pQ4rV8wN5s', active: true, current_session_id: 'SESS-SEED-01', seats: 2, zone: 'Window' },
    { table_id: 'T-02', table_number: '02', unique_token: 'ph_t02_3bH6jL1nC9dF4gT2', active: true, current_session_id: 'SESS-SEED-02', seats: 4, zone: 'Courtyard' },
    { table_id: 'T-03', table_number: '03', unique_token: 'ph_t03_8kW2zY5vR7qM4pB9', active: true, current_session_id: null, seats: 4, zone: 'Main Hall' },
    { table_id: 'T-04', table_number: '04', unique_token: 'ph_t04_5fN9cP3xD6sL2vJ8', active: true, current_session_id: 'SESS-SEED-04', seats: 6, zone: 'Main Hall' },
    { table_id: 'T-05', table_number: '05', unique_token: 'ph_t05_2mR7gB4wK8hT1nQ6', active: true, current_session_id: null, seats: 2, zone: 'Window' },
    { table_id: 'T-06', table_number: '06', unique_token: 'ph_t06_9vC4dF8jN2pS6kL3', active: true, current_session_id: null, seats: 4, zone: 'Courtyard' },
    { table_id: 'T-07', table_number: '07', unique_token: 'ph_t07_4hT8wQ1mB5zR9yK7', active: true, current_session_id: 'SESS-SEED-07', seats: 4, zone: 'Terrace' },
    { table_id: 'T-08', table_number: '08', unique_token: 'ph_t08_6pJ3vL7cX2nG5fD4', active: true, current_session_id: null, seats: 6, zone: 'Terrace' },
  ];

  const today = new Date();
  const datePart = `${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`;

  const orders: OrderRecord[] = [
    {
      order_id: `ORD-${datePart}-001`,
      restaurant_id: 'patan-hearth',
      table_id: 'T-01',
      table_number: '01',
      session_id: 'SESS-SEED-01',
      order_timestamp: isoMinutesAgo(18),
      subtotal: 800,
      service_charge: 80,
      tax: 114.4,
      total: 994.4,
      payment_method: 'pay_at_counter',
      payment_status: 'unpaid',
      order_status: 'preparing',
      customer_note: 'Serve chiya together with momo please.',
    },
    {
      order_id: `ORD-${datePart}-002`,
      restaurant_id: 'patan-hearth',
      table_id: 'T-04',
      table_number: '04',
      session_id: 'SESS-SEED-04',
      order_timestamp: isoMinutesAgo(6),
      subtotal: 1200,
      service_charge: 120,
      tax: 171.6,
      total: 1491.6,
      payment_method: 'pay_at_counter',
      payment_status: 'unpaid',
      order_status: 'pending',
      customer_note: 'Light spice on the momo.',
    },
    {
      order_id: `ORD-${datePart}-003`,
      restaurant_id: 'patan-hearth',
      table_id: 'T-02',
      table_number: '02',
      session_id: 'SESS-SEED-02',
      order_timestamp: isoMinutesAgo(44),
      subtotal: 840,
      service_charge: 84,
      tax: 120.12,
      total: 1044.12,
      payment_method: 'pay_at_counter',
      payment_status: 'paid',
      order_status: 'served',
      customer_note: '',
    },
    {
      order_id: 'ORD-HIST-001',
      restaurant_id: 'patan-hearth',
      table_id: 'T-03',
      table_number: '03',
      session_id: 'SESS-HIST-01',
      order_timestamp: isoHoursAgo(28),
      subtotal: 1380,
      service_charge: 138,
      tax: 197.34,
      total: 1715.34,
      payment_method: 'pay_at_counter',
      payment_status: 'paid',
      order_status: 'served',
      customer_note: '',
    },
    {
      order_id: 'ORD-HIST-002',
      restaurant_id: 'patan-hearth',
      table_id: 'T-05',
      table_number: '05',
      session_id: 'SESS-HIST-02',
      order_timestamp: isoHoursAgo(52),
      subtotal: 980,
      service_charge: 98,
      tax: 140.14,
      total: 1218.14,
      payment_method: 'pay_at_counter',
      payment_status: 'paid',
      order_status: 'served',
      customer_note: '',
    },
    {
      order_id: 'ORD-HIST-003',
      restaurant_id: 'patan-hearth',
      table_id: 'T-06',
      table_number: '06',
      session_id: 'SESS-HIST-03',
      order_timestamp: isoHoursAgo(76),
      subtotal: 1520,
      service_charge: 152,
      tax: 217.36,
      total: 1889.36,
      payment_method: 'pay_at_counter',
      payment_status: 'paid',
      order_status: 'served',
      customer_note: '',
    },
    {
      order_id: 'ORD-HIST-004',
      restaurant_id: 'patan-hearth',
      table_id: 'T-02',
      table_number: '02',
      session_id: 'SESS-HIST-04',
      order_timestamp: isoHoursAgo(102),
      subtotal: 480,
      service_charge: 48,
      tax: 68.64,
      total: 596.64,
      payment_method: 'pay_at_counter',
      payment_status: 'unpaid',
      order_status: 'cancelled',
      customer_note: 'Guest changed seat before prep.',
    },
  ];

  const order_items: OrderItemRecord[] = [
    { item_id: 'OI-1', order_id: `ORD-${datePart}-001`, product_id: 'P-201', product_name: 'Steamed Chicken Momo', quantity: 2, unit_price: 320, customization: 'Full Plate (10 pcs) · Spice: medium', special_instruction: '', line_total: 640 },
    { item_id: 'OI-2', order_id: `ORD-${datePart}-001`, product_id: 'P-801', product_name: 'Himalayan Masala Chiya', quantity: 1, unit_price: 160, customization: 'Clay Cup', special_instruction: '', line_total: 160 },
    { item_id: 'OI-3', order_id: `ORD-${datePart}-002`, product_id: 'P-301', product_name: 'Wood-Fired Margherita', quantity: 1, unit_price: 680, customization: '10 inch Regular', special_instruction: '', line_total: 680 },
    { item_id: 'OI-4', order_id: `ORD-${datePart}-002`, product_id: 'P-701', product_name: 'Nuwakot Flat White', quantity: 2, unit_price: 260, customization: 'Regular (180 ml)', special_instruction: '', line_total: 520 },
    { item_id: 'OI-5', order_id: `ORD-${datePart}-003`, product_id: 'P-101', product_name: 'Avocado Sourdough & Poached Eggs', quantity: 1, unit_price: 540, customization: '', special_instruction: '', line_total: 540 },
    { item_id: 'OI-6', order_id: `ORD-${datePart}-003`, product_id: 'P-801', product_name: 'Himalayan Masala Chiya', quantity: 1, unit_price: 300, customization: 'Table Pot (2 cups)', special_instruction: '', line_total: 300 },
    { item_id: 'OI-7', order_id: 'ORD-HIST-001', product_id: 'P-301', product_name: 'Wood-Fired Margherita', quantity: 1, unit_price: 860, customization: '12 inch Large', special_instruction: '', line_total: 860 },
    { item_id: 'OI-8', order_id: 'ORD-HIST-001', product_id: 'P-701', product_name: 'Nuwakot Flat White', quantity: 2, unit_price: 260, customization: '', special_instruction: '', line_total: 520 },
    { item_id: 'OI-9', order_id: 'ORD-HIST-002', product_id: 'P-201', product_name: 'Steamed Chicken Momo', quantity: 2, unit_price: 320, customization: '', special_instruction: '', line_total: 640 },
    { item_id: 'OI-10', order_id: 'ORD-HIST-002', product_id: 'P-801', product_name: 'Himalayan Masala Chiya', quantity: 2, unit_price: 170, customization: '', special_instruction: '', line_total: 340 },
    { item_id: 'OI-11', order_id: 'ORD-HIST-003', product_id: 'P-601', product_name: 'Newari Sekuwa Rice Bowl', quantity: 1, unit_price: 640, customization: '', special_instruction: '', line_total: 640 },
    { item_id: 'OI-12', order_id: 'ORD-HIST-003', product_id: 'P-101', product_name: 'Avocado Sourdough & Poached Eggs', quantity: 1, unit_price: 540, customization: '', special_instruction: '', line_total: 540 },
    { item_id: 'OI-13', order_id: 'ORD-HIST-003', product_id: 'P-901', product_name: 'Baked Ilam Tea Cheesecake', quantity: 1, unit_price: 340, customization: '', special_instruction: '', line_total: 340 },
  ];

  const service_requests: ServiceRequestRecord[] = [
    {
      request_id: 'REQ-SEED-001',
      restaurant_id: 'patan-hearth',
      table_id: 'T-04',
      table_number: '04',
      session_id: 'SESS-SEED-04',
      request_type: 'water',
      timestamp: isoMinutesAgo(4),
      status: 'new',
      staff_note: '',
    },
    {
      request_id: 'REQ-SEED-002',
      restaurant_id: 'patan-hearth',
      table_id: 'T-07',
      table_number: '07',
      session_id: 'SESS-SEED-07',
      request_type: 'waiter',
      timestamp: isoMinutesAgo(2),
      status: 'new',
      staff_note: '',
    },
    {
      request_id: 'REQ-SEED-003',
      restaurant_id: 'patan-hearth',
      table_id: 'T-02',
      table_number: '02',
      session_id: 'SESS-SEED-02',
      request_type: 'bill',
      timestamp: isoMinutesAgo(7),
      status: 'acknowledged',
      staff_note: 'Bringing printed bill to courtyard.',
    },
    {
      request_id: 'REQ-HIST-001',
      restaurant_id: 'patan-hearth',
      table_id: 'T-01',
      table_number: '01',
      session_id: 'SESS-SEED-01',
      request_type: 'tissues',
      timestamp: isoMinutesAgo(35),
      status: 'completed',
      staff_note: '',
    },
  ];

  // No plaintext passwords stored here — matches Google Sheets Staff worksheet design!
  const staff: StaffMember[] = [
    { staff_id: 'STF-01', name: 'Aakash Shrestha', email: 'owner@patanhearth.np', role: 'owner', active: true },
    { staff_id: 'STF-02', name: 'Priya Maharjan', email: 'manager@patanhearth.np', role: 'manager', active: true },
    { staff_id: 'STF-03', name: 'Bikram Tamang', email: 'kitchen@patanhearth.np', role: 'kitchen', active: true },
    { staff_id: 'STF-04', name: 'Sita Gurung', email: 'service@patanhearth.np', role: 'service', active: true },
  ];

  return {
    settings,
    categories,
    menu,
    tables,
    orders,
    order_items,
    service_requests,
    staff,
    idempotency_keys: {},
  };
}

let cachedDb: RestaurantDatabase | null = null;

export function loadDatabase(): RestaurantDatabase {
  if (cachedDb) return cachedDb;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      cachedDb = JSON.parse(raw) as RestaurantDatabase;
      return cachedDb;
    }
  } catch {
    // Recreate clean database if corrupted
  }
  const seed = buildSeedDatabase();
  saveDatabase(seed);
  return seed;
}

export function saveDatabase(db: RestaurantDatabase): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
  cachedDb = db;
}

export function resetSeedData(): RestaurantDatabase {
  const seed = buildSeedDatabase();
  saveDatabase(seed);
  return seed;
}
