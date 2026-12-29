import { z } from 'zod';

export const paymentMethodSchema = z.enum(['pay_at_counter', 'esewa', 'khalti']);
export const spiceLevelSchema = z.enum(['none', 'mild', 'medium', 'hot']);
export const serviceRequestTypeSchema = z.enum([
  'water',
  'waiter',
  'bill',
  'tissues',
  'cleaning',
  'cutlery',
]);
export const orderStatusSchema = z.enum([
  'pending',
  'accepted',
  'preparing',
  'ready',
  'served',
  'cancelled',
]);
export const serviceRequestStatusSchema = z.enum([
  'new',
  'acknowledged',
  'completed',
  'cancelled',
]);

export const checkoutFormSchema = z.object({
  payment_method: paymentMethodSchema,
  customer_note: z.string().max(300, 'Please keep notes under 300 characters').optional(),
});

export const createOrderSchema = z.object({
  table_token: z.string().min(12).max(64),
  session_id: z.string().min(8).max(80),
  idempotency_key: z.string().min(8).max(80),
  payment_method: paymentMethodSchema,
  customer_note: z.string().max(300).optional(),
  items: z
    .array(
      z.object({
        product_id: z.string().min(1).max(64),
        quantity: z.number().int().min(1).max(30),
        selected_size_id: z.string().max(64).optional(),
        selected_addon_ids: z.array(z.string().max(64)).max(10).optional(),
        spice_preference: spiceLevelSchema.optional(),
        special_instruction: z.string().max(200).optional(),
      }),
    )
    .min(1, 'Cart cannot be empty')
    .max(50),
});

export const createServiceRequestSchema = z.object({
  table_token: z.string().min(12).max(64),
  session_id: z.string().min(8).max(80),
  request_type: serviceRequestTypeSchema,
  staff_note: z.string().max(200).optional(),
});

export const staffLoginSchema = z.object({
  email: z.string().email('Enter a valid staff email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(128),
});

export const staffOwnerSetupSchema = z
  .object({
    name: z.string().min(2, 'Enter your name').max(80),
    email: z.string().email('Enter a valid email address'),
    password: z.string().min(8, 'Use at least 8 characters').max(128),
    confirmPassword: z.string().min(8),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const updateOrderStatusSchema = z.object({
  order_status: orderStatusSchema.optional(),
  payment_status: z.enum(['unpaid', 'pending_verification', 'paid', 'refunded']).optional(),
});

export const updateRequestStatusSchema = z.object({
  status: serviceRequestStatusSchema,
  staff_note: z.string().max(200).optional(),
});
