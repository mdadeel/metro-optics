import { describe, expect, it } from 'vitest';
import {
  ORDER_STATUS,
  formatOrderDate,
  getOrderCustomer,
  getOrderStatusLabel,
  getOrderTime,
  getOrderTotal,
  normalizeOrderStatus,
  sortOrdersNewestFirst,
  toOrderDate,
} from './orders';

const timestamp = (ms) => ({ toDate: () => new Date(ms), seconds: Math.floor(ms / 1000) });

describe('normalizeOrderStatus', () => {
  it('lowercases capitalised admin values', () => {
    expect(normalizeOrderStatus('Pending')).toBe(ORDER_STATUS.PENDING);
    expect(normalizeOrderStatus('Delivered')).toBe(ORDER_STATUS.DELIVERED);
  });

  it("maps legacy 'confirmed' to pending and 'canceled' to cancelled", () => {
    expect(normalizeOrderStatus('confirmed')).toBe(ORDER_STATUS.PENDING);
    expect(normalizeOrderStatus('Canceled')).toBe(ORDER_STATUS.CANCELLED);
  });

  it('treats a missing status as pending', () => {
    expect(normalizeOrderStatus(undefined)).toBe(ORDER_STATUS.PENDING);
    expect(normalizeOrderStatus('')).toBe(ORDER_STATUS.PENDING);
  });

  it('returns labels for known and unknown statuses', () => {
    expect(getOrderStatusLabel('shipped')).toBe('Shipped');
    expect(getOrderStatusLabel('on-hold')).toBe('On-hold');
  });
});

describe('order dates', () => {
  it('reads Firestore Timestamps, ISO strings and epoch numbers', () => {
    const ms = Date.UTC(2026, 0, 15);
    expect(toOrderDate(timestamp(ms)).getTime()).toBe(ms);
    expect(toOrderDate(new Date(ms).toISOString()).getTime()).toBe(ms);
    expect(toOrderDate(ms).getTime()).toBe(ms);
    expect(toOrderDate({ seconds: ms / 1000 }).getTime()).toBe(ms);
  });

  it('returns null / 0 / fallback for missing or invalid dates', () => {
    expect(toOrderDate(null)).toBeNull();
    expect(toOrderDate('not a date')).toBeNull();
    expect(getOrderTime({})).toBe(0);
    expect(formatOrderDate({}, 'n/a')).toBe('n/a');
  });

  it('falls back to a legacy `date` field', () => {
    expect(getOrderTime({ date: '2026-01-02T00:00:00.000Z' })).toBe(Date.UTC(2026, 0, 2));
  });

  it('sorts mixed Timestamp and ISO orders newest first without mutating', () => {
    const orders = [
      { id: 'a', createdAt: '2026-01-01T00:00:00.000Z' },
      { id: 'b', createdAt: timestamp(Date.UTC(2026, 2, 1)) },
      { id: 'c' },
      { id: 'd', createdAt: timestamp(Date.UTC(2026, 1, 1)) },
    ];
    const sorted = sortOrdersNewestFirst(orders);
    expect(sorted.map((o) => o.id)).toEqual(['b', 'd', 'a', 'c']);
    expect(orders.map((o) => o.id)).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('getOrderCustomer / getOrderTotal', () => {
  it('prefers the nested customer object written by checkout', () => {
    const order = {
      customer: { name: 'Rahim Uddin', email: 'r@example.com', phone: '0170', address: 'Ctg' },
      customerName: 'Old Name',
    };
    expect(getOrderCustomer(order)).toEqual({
      name: 'Rahim Uddin',
      email: 'r@example.com',
      phone: '0170',
      address: 'Ctg',
    });
  });

  it('falls back to legacy top-level fields and never returns undefined', () => {
    expect(getOrderCustomer({ customerName: 'Legacy', phone: '1', userEmail: 'u@example.com' })).toEqual({
      name: 'Legacy',
      email: 'u@example.com',
      phone: '1',
      address: '',
    });
    expect(getOrderCustomer(undefined).name).toBe('');
  });

  it('coerces totals to numbers', () => {
    expect(getOrderTotal({ total: 12.5 })).toBe(12.5);
    expect(getOrderTotal({ total: '7' })).toBe(7);
    expect(getOrderTotal({})).toBe(0);
  });
});
