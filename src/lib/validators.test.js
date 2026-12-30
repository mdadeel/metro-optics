import { describe, expect, it } from 'vitest';
import { checkoutSchema, loginSchema, registerSchema } from './validators';

const validCheckout = {
  firstName: 'Karim',
  lastName: 'Ahmed',
  email: 'karim@example.com',
  phone: '01700000000',
  address: '12 Sheikh Mujib Rd',
  city: 'Chattogram',
  state: 'Chattogram',
  zipCode: '4000',
  paymentMethod: 'cash-on-delivery',
};

describe('checkoutSchema', () => {
  it('accepts a complete cash-on-delivery order', () => {
    expect(checkoutSchema.safeParse(validCheckout).success).toBe(true);
  });

  it.each(['credit-card', 'paypal', 'apple-pay'])('rejects %s until a payment provider exists', (method) => {
    const result = checkoutSchema.safeParse({ ...validCheckout, paymentMethod: method });
    expect(result.success).toBe(false);
    expect(result.error.issues[0].path).toEqual(['paymentMethod']);
  });

  it('requires a valid email and phone', () => {
    const result = checkoutSchema.safeParse({ ...validCheckout, email: 'nope', phone: '123' });
    expect(result.success).toBe(false);
    const paths = result.error.issues.map((issue) => issue.path[0]);
    expect(paths).toEqual(expect.arrayContaining(['email', 'phone']));
  });
});

describe('auth schemas', () => {
  it('enforces a 6 character minimum password', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: '12345' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'a@b.co', password: '123456' }).success).toBe(true);
  });

  it('requires a display name on registration', () => {
    expect(registerSchema.safeParse({ displayName: 'A', email: 'a@b.co', password: '123456' }).success).toBe(false);
  });
});
