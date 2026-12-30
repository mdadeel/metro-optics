import { z } from 'zod';

export const ENABLED_PAYMENT_METHODS = ['cash-on-delivery'];

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z.object({
  displayName: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const checkoutSchema = z.object({
  firstName: z.string().min(2, 'First name is required'),
  lastName: z.string().min(2, 'Last name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(10, 'Valid phone number is required'),
  address: z.string().min(5, 'Street address is required'),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State / Province is required'),
  zipCode: z.string().min(4, 'Postal code is required'),
  // Only cash on delivery is accepted until a payment provider is integrated.
  // Card / PayPal are shown as "Coming soon" in Checkout.jsx but not selectable.
  paymentMethod: z.enum(ENABLED_PAYMENT_METHODS, {
    message: 'Cash on delivery is currently the only available payment method',
  }),
});

export const contactSchema = z.object({
  name: z.string().min(2, 'Your name is required'),
  email: z.string().email('Valid email address is required'),
  subject: z.string().min(3, 'Subject is required'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
});
