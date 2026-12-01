import { z } from 'zod';

export const orderItemInputSchema = z.object({
  specimenId: z.string().min(1, 'Select a product'),
  species: z.enum(['Monstera', 'Philodendron', 'Anthurium', 'Alocasia']).default('Monstera'),
  quantity: z.number().int().min(1).max(100),
  nodeGrade: z.enum(['Single Node', 'Rooted Cut']),
  rootingMedium: z.literal('Water Culture').default('Water Culture'),
});

export const shippingAddressInputSchema = z.object({
  label: z.string().trim().min(1, 'Address label is required').max(40),
  recipientName: z
    .string()
    .trim()
    .min(2, 'Recipient name must be at least 2 characters')
    .max(80),
  line1: z.string().trim().min(4, 'Street address is required').max(120),
  line2: z.string().trim().max(80).optional(),
  city: z.string().trim().min(2, 'City is required').max(60),
  state: z.string().trim().min(2, 'State / region is required').max(40),
  postalCode: z.string().trim().min(3, 'Postal code is required').max(20),
  country: z.string().trim().min(2, 'Country is required').max(60),
});

export const createOrderSchema = z.object({
  items: z
    .array(orderItemInputSchema)
    .min(1, 'Add at least one product to your order'),
  thermalProtection: z.enum([
    'auto_weather_guard',
    'heat_pack_72h',
    'cold_gel_pack',
    'none',
  ]),
  frostHoldEnabled: z.boolean(),
  deliveryWindow: z.enum([
    'Standard Thermal (2-Day)',
    'Overnight Priority',
    'Weekend Hold',
  ]),
  shippingAddress: shippingAddressInputSchema,
  notes: z.string().trim().max(400).optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
