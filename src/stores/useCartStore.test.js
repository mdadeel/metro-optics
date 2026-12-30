import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), info: vi.fn(), error: vi.fn() } }));

const { useCartStore } = await import('./useCartStore');

const frame = { id: 'p1', name: 'Aviator', price: 40, colors: ['Gold'], sizes: ['M'] };
const lens = { id: 'p2', name: 'Blue Cut', price: 25 };

describe('useCartStore totals', () => {
  beforeEach(() => {
    localStorage.clear();
    useCartStore.getState().clearCart();
  });

  it('merges the same product/options into one line', () => {
    const { addToCart } = useCartStore.getState();
    addToCart(frame, 1);
    addToCart(frame, 2);
    const { items, getTotalItems } = useCartStore.getState();
    expect(items).toHaveLength(1);
    expect(items[0].cartItemId).toBe('p1-Gold-M');
    expect(getTotalItems()).toBe(3);
  });

  it('charges 9.99 shipping below 99 and 8.25% tax', () => {
    useCartStore.getState().addToCart(lens, 2); // 50
    const s = useCartStore.getState();
    expect(s.getSubtotal()).toBe(50);
    expect(s.getShipping()).toBe(9.99);
    expect(s.getTax()).toBeCloseTo(4.125);
    expect(s.getTotal()).toBeCloseTo(64.115);
  });

  it('ships free from 99 and charges nothing for an empty cart', () => {
    expect(useCartStore.getState().getShipping()).toBe(0);
    useCartStore.getState().addToCart(frame, 3); // 120
    expect(useCartStore.getState().getShipping()).toBe(0);
  });

  it('removes a line when quantity drops to 0 and persists to localStorage', () => {
    const { addToCart } = useCartStore.getState();
    addToCart(frame, 1);
    addToCart(lens, 1);
    useCartStore.getState().updateQuantity('p1-Gold-M', 0);
    const items = useCartStore.getState().items;
    expect(items.map((i) => i.id)).toEqual(['p2']);
    expect(JSON.parse(localStorage.getItem('metro_cart'))).toHaveLength(1);
  });
});
