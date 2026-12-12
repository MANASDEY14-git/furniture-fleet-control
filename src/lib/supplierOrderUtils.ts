export type SupplierOrderStatus =
  | 'draft'
  | 'ordered'
  | 'partially_received'
  | 'received'
  | 'cancelled';

export interface SupplierOrderProgress {
  ordered: number;
  received: number;
  outstanding: number;
  status: 'ordered' | 'partially_received' | 'received';
}

export function getSupplierOrderProgress(
  quantityOrdered: number,
  quantityReceived: number,
): SupplierOrderProgress {
  const ordered = Math.max(0, Number(quantityOrdered) || 0);
  const received = Math.min(ordered, Math.max(0, Number(quantityReceived) || 0));

  return {
    ordered,
    received,
    outstanding: Math.max(0, ordered - received),
    status: received === 0 ? 'ordered' : received >= ordered ? 'received' : 'partially_received',
  };
}

export function isSupplierOrderOverdue(
  expectedDate: string | null | undefined,
  status: SupplierOrderStatus,
  today = new Date().toISOString().slice(0, 10),
): boolean {
  return Boolean(
    expectedDate && expectedDate < today &&
    (status === 'ordered' || status === 'partially_received'),
  );
}
