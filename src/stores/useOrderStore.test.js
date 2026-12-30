import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../config/firebase', () => ({ db: {}, hasFirebaseConfig: true }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const SERVER_TIME = { __serverTimestamp: true };
vi.mock('firebase/firestore', () => ({
  collection: vi.fn((_db, name) => name),
  addDoc: vi.fn(async () => ({ id: 'order-123' })),
  query: vi.fn(),
  where: vi.fn(),
  orderBy: vi.fn(),
  onSnapshot: vi.fn(),
  serverTimestamp: vi.fn(() => SERVER_TIME),
}));

const { addDoc } = await import('firebase/firestore');
const { useOrderStore } = await import('./useOrderStore');

/** Field names from the hasOnly([...]) allow-list in isValidNewOrder(). */
function allowedOrderFieldsFromRules() {
  // Vitest runs from the repo root (where package.json and firestore.rules live).
  const rules = readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8');
  const fn = rules.slice(rules.indexOf('function isValidNewOrder'));
  const list = fn.match(/hasOnly\(\[([\s\S]*?)\]\)/)[1];
  return [...list.matchAll(/'([^']+)'/g)].map((m) => m[1]).sort();
}

// The payload Checkout.jsx passes to createOrder.
const checkoutPayload = {
  customer: { name: 'Karim Ahmed', email: 'k@example.com', phone: '0170', address: 'Ctg' },
  items: [{ id: 'p1', name: 'Aviator', price: 40, quantity: 1 }],
  subtotal: 40,
  shipping: 9.99,
  tax: 3.3,
  total: 53.29,
  paymentMethod: 'cash-on-delivery',
};

describe('useOrderStore.createOrder (Firebase mode)', () => {
  it('writes exactly the fields firestore.rules allows, as a pending order', async () => {
    const created = await useOrderStore
      .getState()
      .createOrder({ uid: 'u1', email: 'k@example.com' }, checkoutPayload);

    expect(created.id).toBe('order-123');
    const [, written] = addDoc.mock.calls[0];
    expect(Object.keys(written).sort()).toEqual(allowedOrderFieldsFromRules());
    expect(written).toMatchObject({
      userId: 'u1',
      userEmail: 'k@example.com',
      status: 'pending',
      paymentMethod: 'cash-on-delivery',
      createdAt: SERVER_TIME,
    });
  });

  it('refuses to create an order without a user', async () => {
    await expect(useOrderStore.getState().createOrder(null, checkoutPayload)).rejects.toThrow(/logged in/);
  });
});
