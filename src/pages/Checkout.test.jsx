import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';

vi.mock('../config/firebase', () => ({ auth: {}, db: {}, hasFirebaseConfig: true }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

const { useAuthStore } = await import('../stores/useAuthStore');
const { useCartStore } = await import('../stores/useCartStore');
const { default: Checkout } = await import('./Checkout');

function renderCheckout() {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={['/checkout']}>
        <Checkout />
      </MemoryRouter>
    </HelmetProvider>
  );
}

describe('Checkout (Firebase mode)', () => {
  beforeEach(() => {
    useCartStore.setState({
      items: [{ id: 'p1', cartItemId: 'p1-Std-Std', name: 'Aviator', price: 40, quantity: 1 }],
    });
  });

  afterEach(cleanup);

  it('asks guests to sign in and disables placing the order', () => {
    useAuthStore.setState({ user: null, loading: false });
    renderCheckout();
    expect(screen.getByRole('alert').textContent).toMatch(/sign in to place your order/i);
    expect(screen.getByRole('button', { name: /place order/i }).disabled).toBe(true);
  });

  it('does not treat a user as a guest while auth is still loading', () => {
    useAuthStore.setState({ user: null, loading: true });
    renderCheckout();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: /place order/i }).disabled).toBe(true);
  });

  it('lets a signed-in user order with cash on delivery only', () => {
    useAuthStore.setState({ user: { uid: 'u1', email: 'u1@example.com', displayName: 'Karim Ahmed' }, loading: false });
    renderCheckout();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: /place order/i }).disabled).toBe(false);

    const radios = screen.getAllByRole('radio');
    const byValue = Object.fromEntries(radios.map((r) => [r.value, r]));
    expect(byValue['cash-on-delivery'].checked).toBe(true);
    expect(byValue['cash-on-delivery'].disabled).toBe(false);
    expect(byValue['credit-card'].disabled).toBe(true);
    expect(byValue.paypal.disabled).toBe(true);
  });
});
