import { supabase } from '@/integrations/supabase/client';
import { getSupplierOrderProgress } from '@/lib/supplierOrderUtils';

export type SupplierOrderLineKind = 'finished_item' | 'material';

export interface SupplierOrderMatchRequest {
  storeId?: string | null;
  supplierId?: string | null;
  lineType: SupplierOrderLineKind;
  itemId?: string | null;
  materialId?: string | null;
  variantId?: string | null;
  quantity: number;
  reservedQuantities?: Map<string, number>;
}

interface MatchCandidate {
  id: string;
  quantity_ordered: number;
  unit_cost: number;
  supplier_orders: {
    id: string;
    order_number: string;
    expected_date: string | null;
    supplier_id: string;
    store_id: string;
    status: string;
  };
}

export async function resolveSupplierOrderLineMatch(
  request: SupplierOrderMatchRequest,
): Promise<string | null> {
  const { storeId, supplierId, lineType, quantity, reservedQuantities } = request;
  if (!storeId || !supplierId || quantity <= 0) return null;
  if (lineType === 'finished_item' && !request.itemId) return null;
  if (lineType === 'material' && !request.materialId) return null;

  let query = supabase
    .from('supplier_order_lines')
    .select(`
      id, quantity_ordered, unit_cost,
      supplier_orders!inner(id, order_number, expected_date, supplier_id, store_id, status)
    `)
    .eq('store_id', storeId)
    .eq('line_type', lineType)
    .eq('supplier_orders.store_id', storeId)
    .eq('supplier_orders.supplier_id', supplierId)
    .in('supplier_orders.status', ['ordered', 'partially_received']);

  if (lineType === 'finished_item') {
    query = query.eq('item_id', request.itemId!);
    query = request.variantId
      ? query.eq('variant_id', request.variantId)
      : query.is('variant_id', null);
  } else {
    query = query.eq('material_id', request.materialId!);
  }

  const { data, error } = await query;
  if (error) throw error;
  const lines = (data || []) as unknown as MatchCandidate[];
  if (lines.length === 0) return null;

  const lineIds = lines.map((line) => line.id);
  const [itemReceipts, materialReceipts] = await Promise.all([
    supabase
      .from('purchases')
      .select('supplier_order_line_id, quantity, status')
      .in('supplier_order_line_id', lineIds),
    supabase
      .from('material_purchases')
      .select('supplier_order_line_id, quantity')
      .in('supplier_order_line_id', lineIds),
  ]);
  if (itemReceipts.error) throw itemReceipts.error;
  if (materialReceipts.error) throw materialReceipts.error;

  const receivedByLine = new Map<string, number>();
  for (const receipt of itemReceipts.data || []) {
    if (!receipt.supplier_order_line_id || receipt.status === 'cancelled') continue;
    receivedByLine.set(
      receipt.supplier_order_line_id,
      (receivedByLine.get(receipt.supplier_order_line_id) || 0) + Number(receipt.quantity || 0),
    );
  }
  for (const receipt of materialReceipts.data || []) {
    if (!receipt.supplier_order_line_id) continue;
    receivedByLine.set(
      receipt.supplier_order_line_id,
      (receivedByLine.get(receipt.supplier_order_line_id) || 0) + Number(receipt.quantity || 0),
    );
  }

  const candidates = lines.filter((line) => {
    const alreadyReceived = receivedByLine.get(line.id) || 0;
    const reserved = reservedQuantities?.get(line.id) || 0;
    return getSupplierOrderProgress(line.quantity_ordered, alreadyReceived + reserved).outstanding >= quantity;
  });
  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0].id;

  const choices = candidates.map((line, index) => {
    const received = receivedByLine.get(line.id) || 0;
    const reserved = reservedQuantities?.get(line.id) || 0;
    const progress = getSupplierOrderProgress(line.quantity_ordered, received + reserved);
    const expected = line.supplier_orders.expected_date
      ? ` · expected ${line.supplier_orders.expected_date}`
      : '';
    return `${index + 1}. ${line.supplier_orders.order_number} · ${progress.outstanding} still due${expected}`;
  });
  const selection = window.prompt(
    `This bill line matches several open supplier orders. Enter the order number to link it, or 0 to leave it unlinked:\n\n${choices.join('\n')}`,
    '1',
  );
  const selectedIndex = Number.parseInt(selection || '', 10) - 1;
  return Number.isInteger(selectedIndex) && selectedIndex >= 0 && selectedIndex < candidates.length
    ? candidates[selectedIndex].id
    : null;
}
