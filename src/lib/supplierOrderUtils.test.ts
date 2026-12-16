import { describe, expect, it } from 'vitest';
import { getSupplierOrderProgress, isSupplierOrderOverdue } from './supplierOrderUtils';

describe('supplierOrderUtils', () => {
  it('computes progress for ordered, partial, and fully received lines', () => {
    expect(getSupplierOrderProgress(10, 0)).toEqual({
      ordered: 10,
      received: 0,
      outstanding: 10,
      status: 'ordered',
    });

    expect(getSupplierOrderProgress(10, 4)).toEqual({
      ordered: 10,
      received: 4,
      outstanding: 6,
      status: 'partially_received',
    });

    expect(getSupplierOrderProgress(10, 12)).toEqual({
      ordered: 10,
      received: 10,
      outstanding: 0,
      status: 'received',
    });
  });

  it('detects overdue supplier orders only when open and past expected_date', () => {
    expect(isSupplierOrderOverdue('2026-12-10', 'ordered', '2026-12-16')).toBe(true);
    expect(isSupplierOrderOverdue('2026-12-10', 'partially_received', '2026-12-16')).toBe(true);
    expect(isSupplierOrderOverdue('2026-12-16', 'ordered', '2026-12-16')).toBe(false);
    expect(isSupplierOrderOverdue('2026-12-10', 'draft', '2026-12-16')).toBe(false);
    expect(isSupplierOrderOverdue('2026-12-10', 'received', '2026-12-16')).toBe(false);
    expect(isSupplierOrderOverdue('2026-12-10', 'cancelled', '2026-12-16')).toBe(false);
    expect(isSupplierOrderOverdue(null, 'ordered', '2026-12-16')).toBe(false);
  });
});
