/**
 * Order shape helpers shared by checkout, the profile pages and the admin.
 *
 * Canonical order document (Firestore `orders/{id}`):
 *   userId, userEmail, customer { name, email, phone, address },
 *   items[], subtotal, shipping, tax, total, paymentMethod,
 *   status   – one of ORDER_STATUS (lowercase); new orders are always 'pending'
 *   createdAt – Firestore server Timestamp (ISO string in demo mode)
 *
 * Older documents may use capitalised statuses ('Pending'), 'confirmed',
 * `customerName`/`phone` at the top level or an ISO `createdAt`/`date`; the
 * helpers below read all of these so existing data keeps displaying.
 */

export const ORDER_STATUS = Object.freeze({
  PENDING: 'pending',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
});

/** Status a client may create an order with (enforced by firestore.rules). */
export const INITIAL_ORDER_STATUS = ORDER_STATUS.PENDING;

/** Statuses an admin can move an order to, in workflow order. */
export const ORDER_STATUS_FLOW = [
  ORDER_STATUS.PENDING,
  ORDER_STATUS.PROCESSING,
  ORDER_STATUS.SHIPPED,
  ORDER_STATUS.DELIVERED,
  ORDER_STATUS.CANCELLED,
];

export const ORDER_STATUS_LABELS = Object.freeze({
  [ORDER_STATUS.PENDING]: 'Pending',
  [ORDER_STATUS.PROCESSING]: 'Processing',
  [ORDER_STATUS.SHIPPED]: 'Shipped',
  [ORDER_STATUS.DELIVERED]: 'Delivered',
  [ORDER_STATUS.CANCELLED]: 'Cancelled',
});

// Checkout used to write 'confirmed' for brand-new orders that no one had
// handled yet, so it maps to 'pending' (the admin's to-do queue).
const LEGACY_STATUS_ALIASES = {
  confirmed: ORDER_STATUS.PENDING,
  canceled: ORDER_STATUS.CANCELLED,
};

/** Lowercases a status and maps legacy values onto ORDER_STATUS. */
export function normalizeOrderStatus(status) {
  const value = String(status ?? '').trim().toLowerCase();
  if (!value) return ORDER_STATUS.PENDING;
  return LEGACY_STATUS_ALIASES[value] ?? value;
}

export function getOrderStatusLabel(status) {
  const normalized = normalizeOrderStatus(status);
  return ORDER_STATUS_LABELS[normalized] ?? normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

/**
 * Converts a Firestore Timestamp, Date, ISO string or epoch number to a Date.
 * Returns null when the value is missing or unparseable.
 */
export function toOrderDate(value) {
  if (value == null || value === '') return null;
  if (typeof value?.toDate === 'function') return value.toDate();
  if (typeof value?.seconds === 'number') return new Date(value.seconds * 1000);
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Order creation time in epoch milliseconds (0 when unknown). */
export function getOrderTime(order) {
  return toOrderDate(order?.createdAt ?? order?.date)?.getTime() ?? 0;
}

export function formatOrderDate(order, fallback = '—') {
  return toOrderDate(order?.createdAt ?? order?.date)?.toLocaleDateString() ?? fallback;
}

/** Returns a new array sorted newest first. */
export function sortOrdersNewestFirst(orders) {
  return [...(orders ?? [])].sort((a, b) => getOrderTime(b) - getOrderTime(a));
}

/** Customer details from either the nested `customer` object or legacy fields. */
export function getOrderCustomer(order) {
  const customer = order?.customer ?? {};
  return {
    name: customer.name || order?.customerName || order?.name || '',
    email: customer.email || order?.userEmail || order?.email || '',
    phone: customer.phone || order?.phone || '',
    address: customer.address || order?.address || '',
  };
}

export function getOrderTotal(order) {
  const total = Number(order?.total);
  return Number.isFinite(total) ? total : 0;
}
