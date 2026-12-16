import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  PackageCheck,
  Plus,
  Search,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import SupplierSelector from '@/components/SupplierSelector';
import { SupplierOrderFormDialog } from '@/components/supplier-orders/SupplierOrderFormDialog';
import { SupplierOrderSheetDocument } from '@/components/supplier-orders/SupplierOrderSheetDocument';
import { ReceiveSupplierOrderDialog } from '@/components/supplier-orders/ReceiveSupplierOrderDialog';
import {
  useSetSupplierOrderStatus,
  useSupplierOrders,
  type SupplierOrderView,
} from '@/hooks/useSupplierOrders';
import { useStoreContext } from '@/contexts/StoreContext';
import { useYearGuard } from '@/contexts/FinancialYearContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { formatCurrency } from '@/utils/currencyUtils';
import { exportToCSV } from '@/utils/exportUtils';
import type { SupplierOrderStatus } from '@/lib/supplierOrderUtils';

type StatusFilter = 'all' | SupplierOrderStatus | 'overdue';

const STATUS_BADGE_MAP: Record<
  SupplierOrderStatus,
  { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }
> = {
  draft: { label: 'Draft', variant: 'secondary' },
  ordered: { label: 'Ordered', variant: 'default' },
  partially_received: { label: 'Partial', variant: 'outline' },
  received: { label: 'Received', variant: 'outline' },
  cancelled: { label: 'Cancelled', variant: 'destructive' },
};

export default function SupplierOrders({
  hideHeader = false,
}: {
  hideHeader?: boolean;
}) {
  const isMobile = useIsMobile();
  const { readOnly } = useYearGuard();
  const { activeStoreId } = useStoreContext();
  const { data: orders = [], isLoading } = useSupplierOrders(activeStoreId);
  const setStatus = useSetSupplierOrderStatus();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSupplier, setSelectedSupplier] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [sheetOrder, setSheetOrder] = useState<SupplierOrderView | null>(null);
  const [receiveOrder, setReceiveOrder] = useState<SupplierOrderView | null>(null);

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((order) => {
      if (selectedSupplier !== 'all' && order.supplier_id !== selectedSupplier) {
        return false;
      }
      if (statusFilter === 'overdue') {
        if (!order.is_overdue) return false;
      } else if (statusFilter !== 'all' && order.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const matchesHeader =
        order.order_number.toLowerCase().includes(q) ||
        order.supplier_name.toLowerCase().includes(q) ||
        (order.supplier_reference || '').toLowerCase().includes(q);
      const matchesLine = order.lines.some((line) =>
        line.display_name.toLowerCase().includes(q),
      );
      return matchesHeader || matchesLine;
    });
  }, [orders, searchTerm, selectedSupplier, statusFilter]);

  const metrics = useMemo(() => {
    const openOrders = orders.filter(
      (o) =>
        o.status === 'draft' ||
        o.status === 'ordered' ||
        o.status === 'partially_received',
    );
    const overdueCount = orders.filter((o) => o.is_overdue).length;
    const pendingUnits = openOrders.reduce(
      (sum, o) => sum + o.total_outstanding_qty,
      0,
    );
    const openValue = openOrders.reduce((sum, o) => sum + o.total_amount, 0);
    return {
      openCount: openOrders.length,
      overdueCount,
      pendingUnits,
      openValue,
    };
  }, [orders]);

  const handleExportAllCsv = () => {
    const rows = filteredOrders.flatMap((order) =>
      order.lines.map((line) => ({
        'Order Number': order.order_number,
        Status: order.status,
        Overdue: order.is_overdue ? 'Yes' : 'No',
        'Order Date': order.order_date,
        'Expected Date': order.expected_date || '',
        Store: order.store_name,
        Supplier: order.supplier_name,
        'Supplier Ref': order.supplier_reference || '',
        Type: line.line_type === 'finished_item' ? 'Finished Item' : 'Material',
        'Item / Material': line.display_name,
        Variant: line.variant_name || '',
        'Qty Ordered': line.quantity_ordered,
        'Qty Received': line.quantity_received,
        'Qty Outstanding': line.quantity_outstanding,
        'Unit Cost': line.unit_cost,
        'Line Total': line.line_total,
      })),
    );
    exportToCSV(
      rows,
      `supplier-order-sheet-${new Date().toISOString().slice(0, 10)}`,
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-foreground">Loading supplier orders...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!hideHeader && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Supplier Order Sheet</h1>
            <p className="text-sm text-muted-foreground">
              Manage purchase commitments, track pending receipts, and print supplier PO sheets
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Open Commitments</p>
            <p className="text-2xl font-bold mt-1">{metrics.openCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Overdue Orders</p>
            <p className="text-2xl font-bold mt-1 text-destructive">
              {metrics.overdueCount}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Units Pending Receipt</p>
            <p className="text-2xl font-bold mt-1">{metrics.pendingUnits}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Open Commitment Value</p>
            <p className="text-2xl font-bold mt-1">
              {formatCurrency(metrics.openValue)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ClipboardList className="h-4 w-4" />
              Supplier Orders ({filteredOrders.length})
            </CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportAllCsv}
                disabled={filteredOrders.length === 0}
              >
                <Download className="h-4 w-4 mr-1.5" />
                Export CSV
              </Button>
              {!readOnly && (
                <Button size="sm" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4 mr-1.5" />
                  New Supplier Order
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search PO #, supplier, item..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <SupplierSelector
              value={selectedSupplier}
              onValueChange={setSelectedSupplier}
              includeAll
              storeId={activeStoreId !== 'all' ? activeStoreId : undefined}
              placeholder="All Suppliers"
            />

            <Select
              value={statusFilter}
              onValueChange={(val: StatusFilter) => setStatusFilter(val)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="ordered">Ordered</SelectItem>
                <SelectItem value="partially_received">Partially Received</SelectItem>
                <SelectItem value="received">Received</SelectItem>
                <SelectItem value="overdue">Overdue Only</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="text-center py-12 border rounded-lg text-muted-foreground">
              <p className="font-medium">No supplier orders found</p>
              <p className="text-xs mt-1">
                Create a supplier order to generate a printable PO sheet and track pending
                deliveries.
              </p>
            </div>
          ) : isMobile ? (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const badge = STATUS_BADGE_MAP[order.status];
                return (
                  <Card key={order.id} className="border">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold">{order.order_number}</p>
                          <p className="text-sm text-muted-foreground">
                            {order.supplier_name}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                          {order.is_overdue && (
                            <Badge variant="destructive" className="text-[10px]">
                              Overdue
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                        <div>Order: {order.order_date}</div>
                        <div>Expected: {order.expected_date || '—'}</div>
                        <div>
                          Progress: {order.total_received_qty}/{order.total_ordered_qty}
                        </div>
                        <div className="font-semibold text-foreground">
                          {formatCurrency(order.total_amount)}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSheetOrder(order)}
                        >
                          <FileText className="h-3.5 w-3.5 mr-1" />
                          Order Sheet
                        </Button>
                        {!readOnly && order.status === 'draft' && (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={setStatus.isPending}
                            onClick={() =>
                              setStatus.mutate({ orderId: order.id, status: 'ordered' })
                            }
                          >
                            Mark Ordered
                          </Button>
                        )}
                        {!readOnly &&
                          (order.status === 'ordered' ||
                            order.status === 'partially_received') &&
                          order.total_outstanding_qty > 0 && (
                            <Button
                              size="sm"
                              onClick={() => setReceiveOrder(order)}
                            >
                              <PackageCheck className="h-3.5 w-3.5 mr-1" />
                              Receive Bill
                            </Button>
                          )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order #</TableHead>
                    <TableHead>Supplier</TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead>Lines</TableHead>
                    <TableHead className="text-right">Progress</TableHead>
                    <TableHead className="text-right">Commitment</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order) => {
                    const badge = STATUS_BADGE_MAP[order.status];
                    const canCancel =
                      !readOnly &&
                      (order.status === 'draft' ||
                        order.status === 'ordered' ||
                        order.status === 'partially_received');

                    return (
                      <TableRow key={order.id}>
                        <TableCell>
                          <div className="font-semibold">{order.order_number}</div>
                          <div className="text-xs text-muted-foreground">
                            {order.store_name}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{order.supplier_name}</div>
                          {order.supplier_reference && (
                            <div className="text-xs text-muted-foreground">
                              Ref: {order.supplier_reference}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">
                          <div>Ordered: {order.order_date}</div>
                          <div className="text-muted-foreground flex items-center gap-1">
                            Due: {order.expected_date || '—'}
                            {order.is_overdue && (
                              <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs max-w-[220px]">
                          <div className="truncate font-medium">
                            {order.lines
                              .slice(0, 2)
                              .map((l) => l.display_name)
                              .join(', ')}
                            {order.lines.length > 2
                              ? ` +${order.lines.length - 2} more`
                              : ''}
                          </div>
                          <div className="text-muted-foreground">
                            {order.lines.length} line{order.lines.length === 1 ? '' : 's'}
                          </div>
                        </TableCell>
                        <TableCell className="text-right text-xs">
                          <div className="font-medium">
                            {order.total_received_qty} / {order.total_ordered_qty}
                          </div>
                          <div className="text-muted-foreground">
                            {order.total_outstanding_qty} due
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {formatCurrency(order.total_amount)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <Badge variant={badge.variant}>{badge.label}</Badge>
                            {order.is_overdue && (
                              <Badge variant="destructive">Overdue</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSheetOrder(order)}
                            >
                              <FileText className="h-3.5 w-3.5 mr-1" />
                              Sheet
                            </Button>
                            {!readOnly && order.status === 'draft' && (
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={setStatus.isPending}
                                onClick={() =>
                                  setStatus.mutate({
                                    orderId: order.id,
                                    status: 'ordered',
                                  })
                                }
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                                Order
                              </Button>
                            )}
                            {!readOnly &&
                              (order.status === 'ordered' ||
                                order.status === 'partially_received') &&
                              order.total_outstanding_qty > 0 && (
                                <Button
                                  size="sm"
                                  onClick={() => setReceiveOrder(order)}
                                >
                                  <PackageCheck className="h-3.5 w-3.5 mr-1" />
                                  Receive
                                </Button>
                              )}
                            {canCancel && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive"
                                title="Cancel order"
                                disabled={setStatus.isPending}
                                onClick={() =>
                                  setStatus.mutate({
                                    orderId: order.id,
                                    status: 'cancelled',
                                  })
                                }
                              >
                                <XCircle className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <SupplierOrderFormDialog open={createOpen} onOpenChange={setCreateOpen} />
      <SupplierOrderSheetDocument
        order={sheetOrder}
        open={!!sheetOrder}
        onOpenChange={(open) => {
          if (!open) setSheetOrder(null);
        }}
      />
      <ReceiveSupplierOrderDialog
        order={receiveOrder}
        open={!!receiveOrder}
        onOpenChange={(open) => {
          if (!open) setReceiveOrder(null);
        }}
      />
    </div>
  );
}
