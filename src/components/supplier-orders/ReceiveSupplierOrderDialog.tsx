import { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useCreatePurchaseOrder } from '@/hooks/usePurchaseOrders';
import { useCreateMultipleMaterialPurchases } from '@/hooks/useMaterialPurchases';
import type { SupplierOrderView } from '@/hooks/useSupplierOrders';
import { formatCurrency } from '@/utils/currencyUtils';
import { useToast } from '@/hooks/use-toast';

interface ReceiveLineState {
  lineId: string;
  quantity: string;
  unitCost: string;
}

interface ReceiveSupplierOrderDialogProps {
  order: SupplierOrderView | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ReceiveSupplierOrderDialog({
  order,
  open,
  onOpenChange,
}: ReceiveSupplierOrderDialogProps) {
  const { toast } = useToast();
  const createItemBill = useCreatePurchaseOrder();
  const createMaterialBill = useCreateMultipleMaterialPurchases();

  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [billDate, setBillDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [lineStates, setLineStates] = useState<Record<string, ReceiveLineState>>({});

  const outstandingLines = useMemo(
    () => (order?.lines || []).filter((l) => l.quantity_outstanding > 0),
    [order],
  );

  useEffect(() => {
    if (open && order) {
      setInvoiceNumber('');
      setBillDate(new Date().toISOString().slice(0, 10));
      const initial: Record<string, ReceiveLineState> = {};
      for (const line of order.lines) {
        if (line.quantity_outstanding > 0) {
          initial[line.id] = {
            lineId: line.id,
            quantity: String(line.quantity_outstanding),
            unitCost: String(line.unit_cost),
          };
        }
      }
      setLineStates(initial);
    }
  }, [open, order]);

  if (!order) return null;

  const updateLine = (lineId: string, patch: Partial<ReceiveLineState>) => {
    setLineStates((prev) => ({
      ...prev,
      [lineId]: { ...prev[lineId], ...patch },
    }));
  };

  const totalBillAmount = outstandingLines.reduce((sum, line) => {
    const state = lineStates[line.id];
    const qty = Number(state?.quantity) || 0;
    const cost = Number(state?.unitCost) || 0;
    return sum + (qty > 0 ? qty * cost : 0);
  }, 0);

  const isSubmitting = createItemBill.isPending || createMaterialBill.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedInvoice = invoiceNumber.trim();
    if (!trimmedInvoice) {
      toast({
        title: 'Invoice number required',
        description: 'Enter the supplier bill or invoice number for this receipt.',
        variant: 'destructive',
      });
      return;
    }

    const selectedLines = outstandingLines
      .map((line) => {
        const state = lineStates[line.id];
        const qty = Number(state?.quantity) || 0;
        const unitCost = Number(state?.unitCost) || 0;
        return { line, qty, unitCost };
      })
      .filter((entry) => entry.qty > 0);

    if (selectedLines.length === 0) {
      toast({
        title: 'No quantities entered',
        description: 'Enter a positive receiving quantity for at least one line.',
        variant: 'destructive',
      });
      return;
    }

    const overReceived = selectedLines.find(
      ({ line, qty }) => qty > line.quantity_outstanding,
    );
    if (overReceived) {
      toast({
        title: 'Quantity exceeds due amount',
        description: `${overReceived.line.display_name} only has ${overReceived.line.quantity_outstanding} outstanding.`,
        variant: 'destructive',
      });
      return;
    }

    const invalidCost = selectedLines.find(({ unitCost }) => unitCost <= 0);
    if (invalidCost) {
      toast({
        title: 'Valid unit cost required',
        description: `Enter a positive unit cost for ${invalidCost.line.display_name}.`,
        variant: 'destructive',
      });
      return;
    }

    const finishedLines = selectedLines.filter(
      ({ line }) => line.line_type === 'finished_item' && line.item_id,
    );
    const materialLines = selectedLines.filter(
      ({ line }) => line.line_type === 'material' && line.material_id,
    );

    if (finishedLines.length > 0) {
      await createItemBill.mutateAsync({
        order_number: trimmedInvoice,
        store_id: order.store_id,
        supplier_id: order.supplier_id,
        date: billDate,
        items: finishedLines.map(({ line, qty, unitCost }) => ({
          item_id: line.item_id!,
          item_name: line.display_name,
          variant_id: line.variant_id || undefined,
          quantity: qty,
          unit_price: unitCost,
          total_price: qty * unitCost,
          supplier_order_line_id: line.id,
        })),
      });
    }

    if (materialLines.length > 0) {
      await createMaterialBill.mutateAsync({
        invoiceNumber: trimmedInvoice,
        invoiceDate: billDate,
        supplierId: order.supplier_id,
        storeId: order.store_id,
        items: materialLines.map(({ line, qty, unitCost }) => ({
          material_id: line.material_id!,
          materialName: line.display_name,
          quantity: qty,
          unit_cost: unitCost,
          total_cost: qty * unitCost,
          supplier_order_line_id: line.id,
        })),
      });
    }

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Record Purchase Bill — {order.order_number}</DialogTitle>
          <DialogDescription>
            Receive items/materials from {order.supplier_name} into {order.store_name}. Stock
            and supplier ledger will be updated via the standard purchase pathway.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 py-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Supplier Invoice / Bill # *</Label>
              <Input
                placeholder="e.g. INV-2026-041"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Bill Date *</Label>
              <Input
                type="date"
                value={billDate}
                onChange={(e) => setBillDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-semibold">Outstanding Lines</Label>
            <div className="space-y-2">
              {outstandingLines.map((line) => {
                const state = lineStates[line.id] || {
                  lineId: line.id,
                  quantity: '0',
                  unitCost: String(line.unit_cost),
                };
                const qtyNum = Number(state.quantity) || 0;
                const costNum = Number(state.unitCost) || 0;

                return (
                  <div
                    key={line.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center rounded-lg border p-3 bg-card"
                  >
                    <div className="sm:col-span-5">
                      <div className="font-medium text-sm">{line.display_name}</div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                        <Badge variant="outline" className="text-[10px]">
                          {line.line_type === 'finished_item' ? 'Item' : 'Material'}
                        </Badge>
                        {line.variant_name && <span>{line.variant_name}</span>}
                        <span>Due: {line.quantity_outstanding}</span>
                      </div>
                    </div>

                    <div className="sm:col-span-3 space-y-1">
                      <Label className="text-xs text-muted-foreground">Receive Qty</Label>
                      <Input
                        type="number"
                        min="0"
                        max={line.quantity_outstanding}
                        step="any"
                        className="h-11 md:h-9"
                        value={state.quantity}
                        onChange={(e) =>
                          updateLine(line.id, { quantity: e.target.value })
                        }
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <Label className="text-xs text-muted-foreground">Unit Cost (₹)</Label>
                      <Input
                        type="number"
                        min="0"
                        step="any"
                        className="h-11 md:h-9"
                        value={state.unitCost}
                        onChange={(e) =>
                          updateLine(line.id, { unitCost: e.target.value })
                        }
                      />
                    </div>

                    <div className="sm:col-span-2 text-right">
                      <span className="text-[11px] text-muted-foreground block">
                        Bill Total
                      </span>
                      <span className="text-sm font-semibold">
                        {formatCurrency(qtyNum > 0 ? qtyNum * costNum : 0)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end border-t pt-3">
              <div className="text-right">
                <span className="text-xs text-muted-foreground block">
                  Total Purchase Bill
                </span>
                <span className="text-lg font-bold">{formatCurrency(totalBillAmount)}</span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Recording Bill...' : 'Record Purchase Bill'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
