import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { SupplierOrderView } from '@/hooks/useSupplierOrders';
import { formatCurrency } from '@/utils/currencyUtils';
import { exportToCSV } from '@/utils/exportUtils';

interface SupplierOrderSheetDocumentProps {
  order: SupplierOrderView | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const STATUS_LABELS: Record<SupplierOrderView['status'], string> = {
  draft: 'Draft',
  ordered: 'Ordered',
  partially_received: 'Partially Received',
  received: 'Received',
  cancelled: 'Cancelled',
};

export function SupplierOrderSheetDocument({
  order,
  open,
  onOpenChange,
}: SupplierOrderSheetDocumentProps) {
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleExportCsv = () => {
    const rows = order.lines.map((line, index) => ({
      '#': index + 1,
      'Order Number': order.order_number,
      'Order Date': order.order_date,
      'Expected Date': order.expected_date || '',
      Supplier: order.supplier_name,
      Store: order.store_name,
      Type: line.line_type === 'finished_item' ? 'Finished Item' : 'Material',
      'Item / Material': line.display_name,
      Variant: line.variant_name || '',
      SKU: line.sku || '',
      Unit: line.unit_label || '',
      'Qty Ordered': line.quantity_ordered,
      'Qty Received': line.quantity_received,
      'Qty Outstanding': line.quantity_outstanding,
      'Unit Cost': line.unit_cost,
      'Line Total': line.line_total,
    }));

    exportToCSV(rows, `supplier-order-${order.order_number}`);
  };

  const handleDownloadPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('SUPPLIER ORDER SHEET', 14, 18);

    doc.setFontSize(10);
    doc.text(`Order #: ${order.order_number}`, 14, 26);
    doc.text(`Status: ${STATUS_LABELS[order.status]}`, 14, 32);
    doc.text(`Order Date: ${order.order_date}`, 14, 38);
    if (order.expected_date) {
      doc.text(`Expected Delivery: ${order.expected_date}`, 14, 44);
    }
    if (order.supplier_reference) {
      doc.text(`Supplier Ref: ${order.supplier_reference}`, 14, 50);
    }

    doc.setFontSize(11);
    doc.text('Store / Buyer', 110, 26);
    doc.setFontSize(9.5);
    doc.text(order.store_name, 110, 32);
    if (order.store_location) doc.text(order.store_location.slice(0, 48), 110, 37);
    if (order.store_gstin) doc.text(`GSTIN: ${order.store_gstin}`, 110, 42);

    doc.setFontSize(11);
    doc.text('Supplier', 14, 62);
    doc.setFontSize(9.5);
    doc.text(order.supplier_name, 14, 68);
    if (order.supplier_phone) doc.text(`Phone: ${order.supplier_phone}`, 14, 73);
    if (order.supplier_address) doc.text(order.supplier_address.slice(0, 60), 14, 78);
    if (order.supplier_gstin) doc.text(`GSTIN: ${order.supplier_gstin}`, 14, 83);

    autoTable(doc, {
      startY: 90,
      head: [['#', 'Item / Material', 'Variant', 'Ordered', 'Received', 'Due', 'Unit Cost', 'Total']],
      body: order.lines.map((line, idx) => [
        String(idx + 1),
        line.display_name,
        line.variant_name || (line.line_type === 'material' ? line.unit_label || 'Material' : '—'),
        String(line.quantity_ordered),
        String(line.quantity_received),
        String(line.quantity_outstanding),
        `Rs. ${line.unit_cost.toLocaleString('en-IN')}`,
        `Rs. ${line.line_total.toLocaleString('en-IN')}`,
      ]),
      foot: [[
        '',
        'Total',
        '',
        String(order.total_ordered_qty),
        String(order.total_received_qty),
        String(order.total_outstanding_qty),
        '',
        `Rs. ${order.total_amount.toLocaleString('en-IN')}`,
      ]],
      styles: { fontSize: 9 },
      headStyles: { fillColor: [30, 41, 59] },
      footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    });

    const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 140;
    if (order.notes) {
      doc.setFontSize(9);
      doc.text(`Notes: ${order.notes}`, 14, finalY + 10);
    }

    doc.save(`supplier-order-${order.order_number}.pdf`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto print:static print:max-w-none print:translate-x-0 print:translate-y-0 print:border-0 print:shadow-none">
        <DialogHeader className="print:hidden flex flex-row items-center justify-between border-b pb-3">
          <DialogTitle>Supplier Order Sheet — {order.order_number}</DialogTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <FileSpreadsheet className="h-4 w-4 mr-1.5" />
              CSV
            </Button>
            <Button variant="outline" size="sm" onClick={handleDownloadPdf}>
              <Download className="h-4 w-4 mr-1.5" />
              PDF
            </Button>
            <Button size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-1.5" />
              Print
            </Button>
          </div>
        </DialogHeader>

        <section className="space-y-6 py-2 text-foreground" aria-label="Supplier order sheet">
          <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Supplier Order Sheet / Purchase Commitment
              </p>
              <h2 className="text-2xl font-bold mt-1">{order.order_number}</h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                {order.store_name}
                {order.store_location ? ` · ${order.store_location}` : ''}
              </p>
              {order.store_gstin && (
                <p className="text-xs text-muted-foreground">GSTIN: {order.store_gstin}</p>
              )}
            </div>

            <div className="sm:text-right space-y-1">
              <div className="flex sm:justify-end gap-2">
                <Badge variant={order.status === 'cancelled' ? 'destructive' : 'secondary'}>
                  {STATUS_LABELS[order.status]}
                </Badge>
                {order.is_overdue && <Badge variant="destructive">Overdue</Badge>}
              </div>
              <p className="text-xs text-muted-foreground">Order Date: {order.order_date}</p>
              <p className="text-xs text-muted-foreground">
                Expected Delivery: {order.expected_date || 'Not specified'}
              </p>
              {order.supplier_reference && (
                <p className="text-xs text-muted-foreground">
                  Supplier Ref: {order.supplier_reference}
                </p>
              )}
            </div>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border p-4 bg-muted/20 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase text-muted-foreground mb-1">
                Supplier
              </p>
              <p className="font-semibold">{order.supplier_name}</p>
              {order.supplier_phone && (
                <p className="text-xs text-muted-foreground">Phone: {order.supplier_phone}</p>
              )}
              {order.supplier_email && (
                <p className="text-xs text-muted-foreground">Email: {order.supplier_email}</p>
              )}
              {order.supplier_address && (
                <p className="text-xs text-muted-foreground">{order.supplier_address}</p>
              )}
              {order.supplier_gstin && (
                <p className="text-xs text-muted-foreground">GSTIN: {order.supplier_gstin}</p>
              )}
            </div>

            <div className="sm:text-right">
              <p className="text-xs font-semibold uppercase text-muted-foreground mb-1">
                Commitment Summary
              </p>
              <p className="text-xs text-muted-foreground">
                Lines: <span className="font-semibold text-foreground">{order.lines.length}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                Ordered / Received / Due:{' '}
                <span className="font-semibold text-foreground">
                  {order.total_ordered_qty} / {order.total_received_qty} / {order.total_outstanding_qty}
                </span>
              </p>
              <p className="text-base font-bold mt-1">
                Total: {formatCurrency(order.total_amount)}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-2">Item / Material</th>
                  <th className="py-2 pr-2">Variant / Unit</th>
                  <th className="py-2 px-2 text-right">Ordered</th>
                  <th className="py-2 px-2 text-right">Received</th>
                  <th className="py-2 px-2 text-right">Due</th>
                  <th className="py-2 px-2 text-right">Unit Cost</th>
                  <th className="py-2 pl-2 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody>
                {order.lines.map((line, index) => (
                  <tr key={line.id} className="border-b">
                    <td className="py-2.5 pr-2 text-muted-foreground">{index + 1}</td>
                    <td className="py-2.5 pr-2">
                      <div className="font-medium">{line.display_name}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {line.line_type === 'finished_item' ? 'Finished Item' : 'Raw Material'}
                        {line.sku ? ` · SKU: ${line.sku}` : ''}
                      </div>
                    </td>
                    <td className="py-2.5 pr-2 text-muted-foreground">
                      {line.variant_name || line.unit_label || '—'}
                    </td>
                    <td className="py-2.5 px-2 text-right">{line.quantity_ordered}</td>
                    <td className="py-2.5 px-2 text-right">{line.quantity_received}</td>
                    <td className="py-2.5 px-2 text-right font-medium">
                      {line.quantity_outstanding}
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      {formatCurrency(line.unit_cost)}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-semibold">
                      {formatCurrency(line.line_total)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-semibold bg-muted/30">
                  <td colSpan={3} className="py-3 pr-2">
                    Total
                  </td>
                  <td className="py-3 px-2 text-right">{order.total_ordered_qty}</td>
                  <td className="py-3 px-2 text-right">{order.total_received_qty}</td>
                  <td className="py-3 px-2 text-right">{order.total_outstanding_qty}</td>
                  <td />
                  <td className="py-3 pl-2 text-right">{formatCurrency(order.total_amount)}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {order.notes && (
            <div className="rounded-lg border p-3 text-xs bg-muted/10">
              <span className="font-semibold uppercase text-muted-foreground block mb-1">
                Notes
              </span>
              <p className="whitespace-pre-wrap">{order.notes}</p>
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            Commitment document only. Inventory stock and supplier-ledger payables are posted when
            linked purchase bills are recorded.
          </p>

          <div className="grid grid-cols-2 gap-12 pt-10 text-center text-xs text-muted-foreground">
            <div className="border-t pt-2">Prepared By</div>
            <div className="border-t pt-2">Authorized Signatory</div>
          </div>
        </section>
      </DialogContent>
    </Dialog>
  );
}
