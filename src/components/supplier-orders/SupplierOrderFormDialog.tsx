import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import SupplierSelector from '@/components/SupplierSelector';
import { useStoreContext } from '@/contexts/StoreContext';
import { useItems } from '@/hooks/useItems';
import { useMaterials } from '@/hooks/useMaterials';
import { useItemVariants } from '@/hooks/useItemVariants';
import {
  useCreateSupplierOrder,
  useSetSupplierOrderStatus,
  type SupplierOrderLineType,
} from '@/hooks/useSupplierOrders';
import { formatCurrency } from '@/utils/currencyUtils';
import { useToast } from '@/hooks/use-toast';

interface DraftLine {
  key: string;
  line_type: SupplierOrderLineType;
  item_id: string;
  material_id: string;
  variant_id: string;
  quantity_ordered: string;
  unit_cost: string;
}

interface SupplierOrderFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultSupplierId?: string;
}

const createEmptyLine = (): DraftLine => ({
  key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  line_type: 'finished_item',
  item_id: '',
  material_id: '',
  variant_id: '',
  quantity_ordered: '1',
  unit_cost: '0',
});

function VariantSelect({
  itemId,
  value,
  onChange,
}: {
  itemId: string;
  value: string;
  onChange: (variantId: string, defaultCost?: number) => void;
}) {
  const { data: variants = [], isLoading } = useItemVariants(itemId || undefined);

  if (!itemId) {
    return (
      <span className="text-xs text-muted-foreground">Select item first</span>
    );
  }

  if (isLoading) {
    return <span className="text-xs text-muted-foreground">Loading...</span>;
  }

  if (variants.length === 0) {
    return <span className="text-xs text-muted-foreground">Standard (no variants)</span>;
  }

  return (
    <Select
      value={value || '__none__'}
      onValueChange={(val) => {
        if (val === '__none__') {
          onChange('');
          return;
        }
        const selected = variants.find((v) => v.id === val);
        onChange(val, selected?.cost_price);
      }}
    >
      <SelectTrigger className="h-11 md:h-9">
        <SelectValue placeholder="Select variant" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="__none__">Base item (no variant)</SelectItem>
        {variants.map((variant) => (
          <SelectItem key={variant.id} value={variant.id}>
            {variant.variant_name}
            {variant.sku ? ` (${variant.sku})` : ''}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function SupplierOrderFormDialog({
  open,
  onOpenChange,
  defaultSupplierId = '',
}: SupplierOrderFormDialogProps) {
  const { toast } = useToast();
  const { activeStoreId, accessibleStores } = useStoreContext();
  const defaultStoreId =
    activeStoreId !== 'all' ? activeStoreId : accessibleStores[0]?.id || '';

  const [storeId, setStoreId] = useState(defaultStoreId);
  const [supplierId, setSupplierId] = useState(defaultSupplierId);
  const [orderDate, setOrderDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expectedDate, setExpectedDate] = useState('');
  const [supplierReference, setSupplierReference] = useState('');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([createEmptyLine()]);

  const { data: items = [] } = useItems(storeId || undefined);
  const { data: allMaterials = [] } = useMaterials();
  const createOrder = useCreateSupplierOrder();
  const setStatus = useSetSupplierOrderStatus();

  useEffect(() => {
    if (open) {
      setStoreId(activeStoreId !== 'all' ? activeStoreId : accessibleStores[0]?.id || '');
      setSupplierId(defaultSupplierId);
      setOrderDate(new Date().toISOString().slice(0, 10));
      setExpectedDate('');
      setSupplierReference('');
      setNotes('');
      setLines([createEmptyLine()]);
    }
  }, [open, activeStoreId, accessibleStores, defaultSupplierId]);

  const storeMaterials = useMemo(() => {
    if (!storeId) return allMaterials;
    return allMaterials.filter((m) => !m.store_id || m.store_id === storeId);
  }, [allMaterials, storeId]);

  const updateLine = (key: string, patch: Partial<DraftLine>) => {
    setLines((prev) =>
      prev.map((line) => (line.key === key ? { ...line, ...patch } : line)),
    );
  };

  const handleAddLine = () => {
    setLines((prev) => [...prev, createEmptyLine()]);
  };

  const handleRemoveLine = (key: string) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((l) => l.key !== key) : prev));
  };

  const totalAmount = useMemo(() => {
    return lines.reduce((sum, line) => {
      const qty = Number(line.quantity_ordered) || 0;
      const cost = Number(line.unit_cost) || 0;
      return sum + qty * cost;
    }, 0);
  }, [lines]);

  const isSubmitting = createOrder.isPending || setStatus.isPending;

  const handleSubmit = async (markOrdered: boolean) => {
    if (!storeId) {
      toast({
        title: 'Store required',
        description: 'Select a store for this supplier order.',
        variant: 'destructive',
      });
      return;
    }
    if (!supplierId) {
      toast({
        title: 'Supplier required',
        description: 'Select a supplier for this order.',
        variant: 'destructive',
      });
      return;
    }

    const parsedLines = lines.map((line) => ({
      line_type: line.line_type,
      item_id: line.line_type === 'finished_item' ? line.item_id || null : null,
      material_id: line.line_type === 'material' ? line.material_id || null : null,
      variant_id: line.line_type === 'finished_item' ? line.variant_id || null : null,
      quantity_ordered: Number(line.quantity_ordered),
      unit_cost: Number(line.unit_cost) || 0,
    }));

    const hasInvalidLine = parsedLines.some(
      (l) =>
        !Number.isFinite(l.quantity_ordered) ||
        l.quantity_ordered <= 0 ||
        !Number.isFinite(l.unit_cost) ||
        l.unit_cost < 0 ||
        (l.line_type === 'finished_item' && !l.item_id) ||
        (l.line_type === 'material' && !l.material_id),
    );

    if (hasInvalidLine) {
      toast({
        title: 'Invalid order lines',
        description: 'Each line must have a valid item or material, quantity > 0, and unit cost >= 0.',
        variant: 'destructive',
      });
      return;
    }

    const created = await createOrder.mutateAsync({
      store_id: storeId,
      supplier_id: supplierId,
      order_date: orderDate,
      expected_date: expectedDate || null,
      supplier_reference: supplierReference || null,
      notes: notes || null,
      lines: parsedLines,
    });

    if (markOrdered && created?.id) {
      await setStatus.mutateAsync({ orderId: created.id, status: 'ordered' });
    }

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Supplier Order</DialogTitle>
          <DialogDescription>
            Create a purchase commitment for finished items or raw materials. Stock and supplier
            ledger update only when purchase bills are recorded against this order.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label>Store *</Label>
              <Select
                value={storeId}
                onValueChange={(val) => {
                  setStoreId(val);
                  setLines([createEmptyLine()]);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select store" />
                </SelectTrigger>
                <SelectContent>
                  {accessibleStores.map((store) => (
                    <SelectItem key={store.id} value={store.id}>
                      {store.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Supplier *</Label>
              <SupplierSelector
                value={supplierId}
                onValueChange={setSupplierId}
                storeId={storeId || undefined}
                placeholder="Select supplier"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Order Date *</Label>
              <Input
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Expected Delivery</Label>
              <Input
                type="date"
                value={expectedDate}
                onChange={(e) => setExpectedDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Supplier Reference / Quote #</Label>
              <Input
                placeholder="Optional supplier quotation or ref"
                value={supplierReference}
                onChange={(e) => setSupplierReference(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Notes / Delivery Instructions</Label>
              <Textarea
                rows={1}
                placeholder="Optional notes for the supplier order sheet"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">Order Lines</Label>
              <Button type="button" variant="outline" size="sm" onClick={handleAddLine}>
                <Plus className="h-4 w-4 mr-1" />
                Add Line
              </Button>
            </div>

            <div className="space-y-3">
              {lines.map((line, index) => {
                const lineTotal =
                  (Number(line.quantity_ordered) || 0) * (Number(line.unit_cost) || 0);

                return (
                  <div
                    key={line.key}
                    className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end rounded-lg border p-3 bg-card"
                  >
                    <div className="md:col-span-2 space-y-1">
                      <Label className="text-xs text-muted-foreground">
                        #{index + 1} Type
                      </Label>
                      <Select
                        value={line.line_type}
                        onValueChange={(val: SupplierOrderLineType) =>
                          updateLine(line.key, {
                            line_type: val,
                            item_id: '',
                            material_id: '',
                            variant_id: '',
                            unit_cost: '0',
                          })
                        }
                      >
                        <SelectTrigger className="h-11 md:h-9">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="finished_item">Finished Item</SelectItem>
                          <SelectItem value="material">Material</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="md:col-span-3 space-y-1">
                      <Label className="text-xs text-muted-foreground">
                        {line.line_type === 'finished_item' ? 'Item' : 'Material'}
                      </Label>
                      {line.line_type === 'finished_item' ? (
                        <Select
                          value={line.item_id}
                          onValueChange={(val) => {
                            const selected = items.find((i) => i.id === val);
                            updateLine(line.key, {
                              item_id: val,
                              variant_id: '',
                              unit_cost: String(selected?.cost_price ?? 0),
                            });
                          }}
                        >
                          <SelectTrigger className="h-11 md:h-9">
                            <SelectValue placeholder="Select item" />
                          </SelectTrigger>
                          <SelectContent>
                            {items.map((item) => (
                              <SelectItem key={item.id} value={item.id}>
                                {item.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Select
                          value={line.material_id}
                          onValueChange={(val) => {
                            const selected = storeMaterials.find((m) => m.id === val);
                            updateLine(line.key, {
                              material_id: val,
                              unit_cost: String(selected?.cost_price ?? 0),
                            });
                          }}
                        >
                          <SelectTrigger className="h-11 md:h-9">
                            <SelectValue placeholder="Select material" />
                          </SelectTrigger>
                          <SelectContent>
                            {storeMaterials.map((mat) => (
                              <SelectItem key={mat.id} value={mat.id}>
                                {mat.name}
                                {mat.unit ? ` (${mat.unit})` : ''}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>

                    <div className="md:col-span-2 space-y-1">
                      <Label className="text-xs text-muted-foreground">Variant</Label>
                      {line.line_type === 'finished_item' ? (
                        <VariantSelect
                          itemId={line.item_id}
                          value={line.variant_id}
                          onChange={(variantId, defaultCost) =>
                            updateLine(line.key, {
                              variant_id: variantId,
                              ...(defaultCost !== undefined
                                ? { unit_cost: String(defaultCost) }
                                : {}),
                            })
                          }
                        />
                      ) : (
                        <span className="block text-xs text-muted-foreground py-2">—</span>
                      )}
                    </div>

                    <div className="md:col-span-2 space-y-1">
                      <Label className="text-xs text-muted-foreground">Qty Ordered</Label>
                      <Input
                        type="number"
                        min="0.01"
                        step="any"
                        className="h-11 md:h-9"
                        value={line.quantity_ordered}
                        onChange={(e) =>
                          updateLine(line.key, { quantity_ordered: e.target.value })
                        }
                      />
                    </div>

                    <div className="md:col-span-2 space-y-1">
                      <Label className="text-xs text-muted-foreground">Unit Cost (₹)</Label>
                      <Input
                        type="number"
                        min="0"
                        step="any"
                        className="h-11 md:h-9"
                        value={line.unit_cost}
                        onChange={(e) => updateLine(line.key, { unit_cost: e.target.value })}
                      />
                    </div>

                    <div className="md:col-span-1 flex items-center justify-between md:justify-end gap-2">
                      <span className="text-xs font-medium md:hidden">
                        {formatCurrency(lineTotal)}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 text-destructive"
                        disabled={lines.length === 1}
                        onClick={() => handleRemoveLine(line.key)}
                        aria-label="Remove line"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end border-t pt-3">
              <div className="text-right">
                <span className="text-xs text-muted-foreground block">
                  Estimated Commitment Total
                </span>
                <span className="text-lg font-bold">{formatCurrency(totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => handleSubmit(false)}
            disabled={isSubmitting}
          >
            Save as Draft
          </Button>
          <Button
            type="button"
            onClick={() => handleSubmit(true)}
            disabled={isSubmitting}
          >
            Save & Mark Ordered
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
