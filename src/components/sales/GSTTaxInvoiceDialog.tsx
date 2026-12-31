import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Printer, FileText } from 'lucide-react';
import { numberToWordsINR, getStateByCode, calculateGST } from '@/utils/gstUtils';
import { useStores } from '@/hooks/useStores';
import { useBankAccounts } from '@/hooks/useBankAccounts';
import { supabase } from '@/integrations/supabase/client';

interface SalesOrderItem {
  id: string;
  item_name: string;
  hsn_code?: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  taxable_amount?: number;
  cgst_rate?: number;
  cgst_amount?: number;
  sgst_rate?: number;
  sgst_amount?: number;
  igst_rate?: number;
  igst_amount?: number;
  gst_rate?: number;
  is_removed?: boolean;
}

interface GSTTaxInvoiceDialogProps {
  order: any;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export default function GSTTaxInvoiceDialog({
  order,
  trigger,
  open,
  onOpenChange,
}: GSTTaxInvoiceDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [copyType, setCopyType] = useState<'Original For Recipient' | 'Duplicate For Transporter' | 'Duplicate For Sellers'>('Original For Recipient');
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;
  const handleOpenChange = (nextOpen: boolean) => {
    if (!isControlled) setInternalOpen(nextOpen);
    onOpenChange?.(nextOpen);
  };

  const orderId = order?.id || order?.sale_id;

  const { data: fetchedOrder } = useQuery({
    queryKey: ['gst-tax-invoice-order', orderId],
    enabled: isOpen && !!orderId,
    queryFn: async () => {
      const [{ data: orderRow, error: orderErr }, { data: itemRows, error: itemsErr }] = await Promise.all([
        supabase
          .from('sales_orders')
          .select('*, customers(gst_number, legal_name, name)')
          .eq('id', orderId)
          .single(),
        supabase
          .from('sales_order_items')
          .select('*')
          .eq('order_id', orderId)
          .eq('is_removed', false),
      ]);
      if (orderErr) throw orderErr;
      if (itemsErr) throw itemsErr;
      return {
        ...orderRow,
        customer_gst: (orderRow as any)?.customers?.gst_number || null,
        sales_order_items: itemRows || [],
      };
    },
  });

  const effectiveOrder = fetchedOrder ? { ...order, ...fetchedOrder } : order;

  const { data: stores = [] } = useStores();
  const { data: bankAccounts = [] } = useBankAccounts();

  const rawStore = stores.find((s: any) => s.id === effectiveOrder?.store_id);
  const isBijoyCharu = rawStore?.name?.toUpperCase().includes('CHARU') || !rawStore;

  const store = {
    name: rawStore?.legal_name || rawStore?.name || 'BIJOY & CHARU FURNISHERS',
    location:
      rawStore?.location ||
      (isBijoyCharu
        ? '662/1 BAGHAJATIN STATION ROAD, BAISNABGHATA PATULI KOLKATA-86'
        : '15, RAJA S.C. MULLICK ROAD, KOLKATA - 700086'),
    gstin: rawStore?.gstin || (isBijoyCharu ? '19AICPD9484F1Z2' : '19AAACB1234F1Z5'),
    state_code: rawStore?.state_code || '19',
    pan: rawStore?.pan || (isBijoyCharu ? 'AICPD9484F' : 'AAACB1234F'),
    phone: rawStore?.phone || (isBijoyCharu ? '9874258585 / 6291528057' : '+91 98300 00000'),
    email: rawStore?.email || (isBijoyCharu ? 'bijoycharufurnishers@gmail.com' : 'info@bijoyfurnishers.com'),
    cin: (rawStore as any)?.cin || '',
    estd: isBijoyCharu ? 'ESTD.- MAY- 2019' : '',
    shortCode: (rawStore?.invoice_prefix || (isBijoyCharu ? 'BC' : 'BF')).slice(0, 3).toUpperCase(),
  };

  const storeBanks = bankAccounts.filter(
    (b: any) => b.store_id === effectiveOrder?.store_id && b.is_active
  );
  const displayBanks = storeBanks.length > 0 ? storeBanks : bankAccounts.filter((b: any) => b.is_active).slice(0, 2);

  const supplierState = getStateByCode(store.state_code || '19');
  const posStateCode = effectiveOrder?.place_of_supply_state_code || store.state_code || '19';
  const posState = getStateByCode(posStateCode);
  const isIntraState = (store.state_code || '19') === posStateCode;

  const rawItems: SalesOrderItem[] = (effectiveOrder?.sales_order_items || effectiveOrder?.items || []).filter(
    (item: any) => !item.is_removed
  );

  // Calculate line items with tax breakdown if not already calculated
  const computedItems = rawItems.map((item) => {
    const gstRate = Number(item.gst_rate) || 18.0;
    const hsn = item.hsn_code || '9403';
    const total = Number(item.total_price) || 0;

    let taxable = Number(item.taxable_amount);
    let cgstAmt = Number(item.cgst_amount);
    let sgstAmt = Number(item.sgst_amount);
    let igstAmt = Number(item.igst_amount);

    if (!taxable || taxable === 0) {
      const tax = calculateGST({
        grossAmount: total,
        gstRate,
        isTaxInclusive: true,
        supplierStateCode: store.state_code || '19',
        placeOfSupplyStateCode: posStateCode,
      });
      taxable = tax.taxableAmount;
      cgstAmt = tax.cgstAmount;
      sgstAmt = tax.sgstAmount;
      igstAmt = tax.igstAmount;
    }

    return {
      ...item,
      hsn_code: hsn,
      gst_rate: gstRate,
      taxable_amount: taxable,
      cgst_rate: isIntraState ? gstRate / 2 : 0,
      cgst_amount: cgstAmt,
      sgst_rate: isIntraState ? gstRate / 2 : 0,
      sgst_amount: sgstAmt,
      igst_rate: isIntraState ? 0 : gstRate,
      igst_amount: igstAmt,
    };
  });

  const totalTaxable = computedItems.reduce((acc, i) => acc + (i.taxable_amount || 0), 0);
  const totalCGST = computedItems.reduce((acc, i) => acc + (i.cgst_amount || 0), 0);
  const totalSGST = computedItems.reduce((acc, i) => acc + (i.sgst_amount || 0), 0);
  const totalIGST = computedItems.reduce((acc, i) => acc + (i.igst_amount || 0), 0);
  const totalTax = totalCGST + totalSGST + totalIGST;
  const roundOff = Number(effectiveOrder?.round_off) || 0;
  const grandTotal = Number(effectiveOrder?.total_amount) || (totalTaxable + totalTax + roundOff);
  const advancePaid = Number(effectiveOrder?.total_paid ?? effectiveOrder?.advance_paid) || 0;
  const balanceDue = Math.max(0, grandTotal - advancePaid);

  // Group by HSN for statutory HSN tax summary table
  const hsnSummaryMap = new Map<string, {
    hsn: string;
    taxable: number;
    cgst: number;
    sgst: number;
    igst: number;
    totalTax: number;
  }>();

  computedItems.forEach((item) => {
    const hsn = item.hsn_code || '9403';
    const existing = hsnSummaryMap.get(hsn) || {
      hsn,
      taxable: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      totalTax: 0,
    };
    existing.taxable += item.taxable_amount || 0;
    existing.cgst += item.cgst_amount || 0;
    existing.sgst += item.sgst_amount || 0;
    existing.igst += item.igst_amount || 0;
    existing.totalTax += (item.cgst_amount || 0) + (item.sgst_amount || 0) + (item.igst_amount || 0);
    hsnSummaryMap.set(hsn, existing);
  });

  const hsnSummary = Array.from(hsnSummaryMap.values());

  const handlePrint = () => {
    const invoiceEl = document.getElementById('gst-tax-invoice');
    if (!invoiceEl) {
      window.print();
      return;
    }

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      window.print();
      return;
    }

    const headStyles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((el) => el.outerHTML)
      .join('\n');

    let printed = false;
    const triggerPrint = () => {
      if (printed) return;
      printed = true;
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => {
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe);
          }
        }, 1500);
      }
    };

    iframe.onload = () => {
      setTimeout(triggerPrint, 200);
    };

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Tax Invoice - ${invoiceNumber}</title>
          ${headStyles}
          <style>
            @page {
              size: A4;
              margin: 10mm;
            }
            html, body {
              margin: 0 !important;
              padding: 0 !important;
              height: auto !important;
              overflow: visible !important;
              background: #ffffff !important;
              color: #171717 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #gst-tax-invoice {
              width: 100% !important;
              max-width: none !important;
              margin: 0 !important;
              box-shadow: none !important;
              background: #ffffff !important;
              color: #171717 !important;
            }
          </style>
        </head>
        <body class="bg-white text-neutral-900">
          ${invoiceEl.outerHTML}
        </body>
      </html>
    `);
    doc.close();

    // Fallback in case onload does not fire for document.write in some browsers
    setTimeout(triggerPrint, 500);
  };

  if (!order) return null;

  const invoiceNumber = effectiveOrder.invoice_number || effectiveOrder.order_number || 'INV-DRAFT';
  const invoiceDate = effectiveOrder.invoice_date || effectiveOrder.date || new Date().toISOString().split('T')[0];

  const formattedInvoiceDate = (() => {
    const d = new Date(invoiceDate);
    if (Number.isNaN(d.getTime())) return String(invoiceDate);
    const day = String(d.getDate()).padStart(2, '0');
    const month = d.toLocaleString('en-US', { month: 'short' });
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  })();

  const totalQty = computedItems.reduce((acc, i) => acc + (Number(i.quantity) || 0), 0);

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto p-4 sm:p-6 bg-card text-card-foreground">
        <DialogHeader className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            <DialogTitle className="text-lg font-bold">GST Tax Invoice</DialogTitle>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={copyType}
              onChange={(e) => setCopyType(e.target.value as any)}
              className="h-11 sm:h-9 rounded-md border border-input bg-background px-2.5 text-xs font-medium"
              aria-label="Invoice Copy Type"
            >
              <option value="Original For Recipient">Original For Recipient</option>
              <option value="Duplicate For Transporter">Duplicate For Transporter</option>
              <option value="Duplicate For Sellers">Duplicate For Sellers</option>
            </select>
            <Button onClick={handlePrint} className="gap-2">
              <Printer className="w-4 h-4" /> Print / Save PDF
            </Button>
          </div>
        </DialogHeader>

        {/* Printable Statutory Invoice Document (Store Format) */}
        <div className="overflow-x-auto -mx-2 px-2">
        <div
          id="gst-tax-invoice"
          className="bg-white text-black p-4 sm:p-6 text-[11px] leading-snug font-sans select-text min-w-[680px]"
        >
          {/* Top Bar Above Border */}
          <div className="text-center mb-1">
            <span className="text-[13px] font-semibold underline tracking-wide uppercase">
              TAX INVOICE
            </span>
          </div>
          <div className="flex justify-between items-center text-[11px] mb-1 px-0.5">
            <span className="font-medium">
              GSTIN : <span className="font-mono">{store.gstin}</span>
            </span>
            <span>{copyType}</span>
          </div>

          {/* Main Outer Bordered Container */}
          <div className="border border-black">
            {/* 1. Store Header Row */}
            <div className="grid grid-cols-12 border-b border-black">
              {/* Left: ESTD & Store Emblem */}
              <div className="col-span-3 border-r border-black p-2 flex flex-col items-center justify-center text-center">
                {store.estd && (
                  <div className="text-[10px] font-semibold tracking-wide mb-1.5">
                    {store.estd}
                  </div>
                )}
                <div className="w-28 h-12 border border-neutral-400 bg-neutral-100 flex items-center justify-center relative overflow-hidden">
                  <div className="w-0 h-0 border-t-[24px] border-t-transparent border-b-[24px] border-b-transparent border-r-[36px] border-r-neutral-800/80" />
                  <span className="px-1.5 text-xl font-black tracking-tighter text-red-700 font-serif">
                    {store.shortCode}
                  </span>
                  <div className="w-0 h-0 border-t-[24px] border-t-transparent border-b-[24px] border-b-transparent border-l-[36px] border-l-neutral-800/80" />
                </div>
              </div>

              {/* Right: Store Name & Contact */}
              <div className="col-span-9 p-2.5 text-center flex flex-col justify-center">
                <h1 className="text-xl font-normal tracking-wide uppercase text-black leading-tight">
                  {store.name}
                </h1>
                <p className="text-[11px] uppercase mt-0.5 text-black">
                  {store.location}
                </p>
                <p className="text-[11px] mt-0.5 text-black">
                  Tel: {store.phone} &nbsp; Email: {store.email}
                </p>
                <p className="text-[11px] mt-0.5 text-black">
                  CIN: {store.cin}
                </p>
              </div>
            </div>

            {/* 2. Receiver (Billed To) & Invoice Meta Grid */}
            <div className="grid grid-cols-12 border-b border-black">
              {/* Left Top: Details of Receiver (Billed to) */}
              <div className="col-span-6 border-r border-black p-2 space-y-0.5 min-h-[105px]">
                <div className="text-[11px] text-black">Details of Receiver (Billed to)</div>
                <div className="font-semibold uppercase text-black">
                  {effectiveOrder.customer_name || 'WALK-IN CUSTOMER'}
                </div>
                <div className="uppercase text-black whitespace-pre-line">
                  {effectiveOrder.customer_address || '—'}
                </div>
                <div className="pt-2 flex gap-4 text-black">
                  <span>State: {(posState?.name || 'WEST BENGAL').toUpperCase()}</span>
                  <span>Code: {posStateCode}</span>
                </div>
                <div className="text-black">
                  Phone: {effectiveOrder.customer_phone || '—'}
                  {effectiveOrder.customer_phone_2 ? ` / ${effectiveOrder.customer_phone_2}` : ''}
                </div>
                <div className="text-black">
                  GSTIN : <span className="font-mono">{effectiveOrder.customer_gst || effectiveOrder.gst_number || ''}</span>
                </div>
              </div>

              {/* Right Top: 2x3 Invoice Meta Sub-grid */}
              <div className="col-span-6 grid grid-cols-2 grid-rows-3 text-[11px]">
                <div className="border-r border-b border-black p-1.5">
                  <div className="text-black">Invoice No.</div>
                  <div className="font-medium font-mono mt-0.5">{invoiceNumber}</div>
                </div>
                <div className="border-b border-black p-1.5">
                  <div className="text-black">Dated</div>
                  <div className="font-medium mt-0.5">{formattedInvoiceDate}</div>
                </div>
                <div className="border-r border-b border-black p-1.5">
                  <div className="text-black">Despatch Document No.</div>
                  <div className="mt-0.5">{effectiveOrder.order_number || ''}</div>
                </div>
                <div className="border-b border-black p-1.5">
                  <div className="text-black">Dated</div>
                  <div className="mt-0.5">{effectiveOrder.delivery_date ? new Date(effectiveOrder.delivery_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-') : ''}</div>
                </div>
                <div className="border-r border-black p-1.5">
                  <div className="text-black">Transportation Mode</div>
                  <div className="mt-0.5">{effectiveOrder.delivery_status ? `Store Delivery (${effectiveOrder.delivery_status})` : ''}</div>
                </div>
                <div className="p-1.5">
                  <div className="text-black">Destination</div>
                  <div className="mt-0.5">{posState?.name || 'WEST BENGAL'}</div>
                </div>
              </div>
            </div>

            {/* 3. Consignee (Shipped To) & Bank Details Grid */}
            <div className="grid grid-cols-12 border-b border-black">
              {/* Left Bottom: Details of Consignee (Shipped to) */}
              <div className="col-span-6 border-r border-black p-2 space-y-0.5 min-h-[100px] flex flex-col justify-between">
                <div>
                  <div className="text-[11px] text-black">Details of Consignee (Shipped to)</div>
                  <div className="font-semibold uppercase text-black">
                    {effectiveOrder.customer_name || 'WALK-IN CUSTOMER'}
                  </div>
                  <div className="uppercase text-black whitespace-pre-line">
                    {effectiveOrder.customer_address || '—'}
                  </div>
                </div>
                <div className="pt-2 space-y-0.5 text-black">
                  <div className="flex gap-4">
                    <span>State: {(posState?.name || 'WEST BENGAL').toUpperCase()}</span>
                    <span>Code: {posStateCode}</span>
                  </div>
                  <div className="flex gap-3">
                    <span>Phone: {effectiveOrder.customer_phone || '—'}</span>
                    <span>GSTIN : <span className="font-mono">{effectiveOrder.customer_gst || effectiveOrder.gst_number || ''}</span></span>
                  </div>
                </div>
              </div>

              {/* Right Bottom: Bank Details */}
              <div className="col-span-6 p-2 space-y-1.5 text-[11px] text-black">
                {displayBanks.length > 0 ? (
                  displayBanks.map((bank: any, idx: number) => (
                    <div key={bank.id || idx} className="leading-snug">
                      <div className="underline">Bank Details :</div>
                      <div>
                        Bank Name: {bank.bank_name}, A/C NO : <span className="font-mono">{bank.account_number}</span>
                      </div>
                      <div>
                        Branch: {bank.branch_name || 'Main Branch'}, IFSC: <span className="font-mono">{bank.ifsc_code || '—'}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="leading-snug">
                    <div className="underline">Bank Details :</div>
                    <div>Bank Name: State Bank of India, A/C NO : —</div>
                    <div>Branch: —, IFSC: —</div>
                  </div>
                )}
              </div>
            </div>

            {/* 4. Itemized Goods Table */}
            <table className="w-full border-collapse text-[11px] text-black">
              <thead>
                <tr className="border-b border-black text-center font-normal">
                  <th className="border-r border-black py-1.5 px-1 w-[4%] font-normal">Sl.</th>
                  <th className="border-r border-black py-1.5 px-2 text-left font-normal">Description of goods</th>
                  <th className="border-r border-black py-1.5 px-1 w-[10%] font-normal">HSN / SAC Code</th>
                  <th className="border-r border-black py-1.5 px-1 w-[7%] font-normal">Quantity</th>
                  <th className="border-r border-black py-1.5 px-1 w-[5%] font-normal">Unit</th>
                  <th className="border-r border-black py-1.5 px-1 w-[8%] font-normal">Rate</th>
                  <th className="border-r border-black py-1.5 px-1 w-[9%] font-normal">Taxable Value</th>
                  {isIntraState ? (
                    <>
                      <th className="border-r border-black py-1.5 px-1 w-[6%] font-normal leading-tight">CGST<br />%</th>
                      <th className="border-r border-black py-1.5 px-1 w-[7%] font-normal leading-tight">CGST<br />Amt</th>
                      <th className="border-r border-black py-1.5 px-1 w-[6%] font-normal leading-tight">SGST<br />%</th>
                      <th className="border-r border-black py-1.5 px-1 w-[7%] font-normal leading-tight">SGST<br />Amt</th>
                    </>
                  ) : (
                    <>
                      <th className="border-r border-black py-1.5 px-1 w-[8%] font-normal leading-tight">IGST<br />%</th>
                      <th className="border-r border-black py-1.5 px-1 w-[10%] font-normal leading-tight">IGST<br />Amt</th>
                    </>
                  )}
                  <th className="py-1.5 px-1.5 w-[10%] font-normal">Amount</th>
                </tr>
              </thead>
              <tbody>
                {computedItems.map((item, index) => {
                  const qty = Number(item.quantity) || 1;
                  const taxableRate = qty > 0 ? (Number(item.taxable_amount) || 0) / qty : Number(item.unit_price) || 0;
                  return (
                    <tr key={item.id || index} className="align-top">
                      <td className="border-r border-black px-1 py-2 text-center">{index + 1}</td>
                      <td className="border-r border-black px-2 py-2 uppercase font-normal">
                        {item.item_name}
                      </td>
                      <td className="border-r border-black px-1 py-2 text-center font-mono">
                        {item.hsn_code}
                      </td>
                      <td className="border-r border-black px-1 py-2 text-right font-mono">
                        {qty.toFixed(2)}
                      </td>
                      <td className="border-r border-black px-1 py-2 text-center">PCS</td>
                      <td className="border-r border-black px-1 py-2 text-right font-mono">
                        {taxableRate.toFixed(2)}
                      </td>
                      <td className="border-r border-black px-1 py-2 text-right font-mono">
                        {Number(item.taxable_amount).toFixed(2)}
                      </td>
                      {isIntraState ? (
                        <>
                          <td className="border-r border-black px-1 py-2 text-right font-mono">
                            {Number(item.cgst_rate).toFixed(2)}
                          </td>
                          <td className="border-r border-black px-1 py-2 text-right font-mono">
                            {Number(item.cgst_amount).toFixed(2)}
                          </td>
                          <td className="border-r border-black px-1 py-2 text-right font-mono">
                            {Number(item.sgst_rate).toFixed(2)}
                          </td>
                          <td className="border-r border-black px-1 py-2 text-right font-mono">
                            {Number(item.sgst_amount).toFixed(2)}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="border-r border-black px-1 py-2 text-right font-mono">
                            {Number(item.igst_rate).toFixed(2)}
                          </td>
                          <td className="border-r border-black px-1 py-2 text-right font-mono">
                            {Number(item.igst_amount).toFixed(2)}
                          </td>
                        </>
                      )}
                      <td className="px-1.5 py-2 text-right font-mono">
                        {Number(item.total_price).toFixed(2)}
                      </td>
                    </tr>
                  );
                })}

                {/* Full-height vertical column spacer to match A4 store bill layout */}
                <tr className="h-[260px]">
                  <td className="border-r border-black" />
                  <td className="border-r border-black" />
                  <td className="border-r border-black" />
                  <td className="border-r border-black" />
                  <td className="border-r border-black" />
                  <td className="border-r border-black" />
                  <td className="border-r border-black" />
                  {isIntraState ? (
                    <>
                      <td className="border-r border-black" />
                      <td className="border-r border-black" />
                      <td className="border-r border-black" />
                      <td className="border-r border-black" />
                    </>
                  ) : (
                    <>
                      <td className="border-r border-black" />
                      <td className="border-r border-black" />
                    </>
                  )}
                  <td />
                </tr>

                {/* Total Row */}
                <tr className="border-t border-black font-normal">
                  <td className="border-r border-black py-1.5 px-1" />
                  <td className="border-r border-black py-1.5 px-2 text-right">Total</td>
                  <td className="border-r border-black py-1.5 px-1" />
                  <td className="border-r border-black py-1.5 px-1 text-right font-mono">
                    {totalQty.toFixed(2)}
                  </td>
                  <td className="border-r border-black py-1.5 px-1" />
                  <td className="border-r border-black py-1.5 px-1" />
                  <td className="border-r border-black py-1.5 px-1 text-right font-mono">
                    {totalTaxable.toFixed(2)}
                  </td>
                  {isIntraState ? (
                    <>
                      <td className="border-r border-black py-1.5 px-1" />
                      <td className="border-r border-black py-1.5 px-1 text-right font-mono">
                        {totalCGST.toFixed(2)}
                      </td>
                      <td className="border-r border-black py-1.5 px-1" />
                      <td className="border-r border-black py-1.5 px-1 text-right font-mono">
                        {totalSGST.toFixed(2)}
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="border-r border-black py-1.5 px-1" />
                      <td className="border-r border-black py-1.5 px-1 text-right font-mono">
                        {totalIGST.toFixed(2)}
                      </td>
                    </>
                  )}
                  <td className="py-1.5 px-1.5 text-right font-mono">
                    {grandTotal.toFixed(2)}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* 5. Amount in Words & Net Amount Bar */}
            <div className="border-t border-black grid grid-cols-12 items-center text-[11px]">
              <div className="col-span-8 p-2 text-black">
                <span>Amount in words: </span>
                <span className="capitalize">{numberToWordsINR(grandTotal)}</span>
              </div>
              <div className="col-span-2 p-2 text-right font-semibold text-black">
                Net Amount (₹)
              </div>
              <div className="col-span-2 p-2 text-right font-mono font-semibold text-black">
                {grandTotal.toFixed(2)}
              </div>
            </div>

            {/* 6. Footer: Terms & Conditions, Declaration, Remarks, Signatory */}
            <div className="border-t border-black grid grid-cols-12 text-[10px] text-black">
              {/* Left: Terms & Declaration */}
              <div className="col-span-6 p-2 space-y-2">
                <div>
                  <div className="underline">Terms &amp; Conditions:</div>
                  <div className="pl-12 space-y-0.5 mt-0.5">
                    <div>Shop Opening Time : 10.00 AM TO 9.00 PM</div>
                    <div>Complaints Time : 12.00 PM TO 2.00 PM</div>
                    <div>MONDAY FULL DAY CLOSED.</div>
                    <div>MONEY WILL NOT BE RETURNED.</div>
                  </div>
                </div>
                <div className="pt-1">
                  <div className="underline">Declaration:</div>
                  <div className="mt-0.5 leading-snug">
                    We declare that this invoice shows the actual price of the goods described
                    and that all particulars are true and correct.
                  </div>
                  <div className="mt-0.5">All Subject to Kolkata Jurisdiction.</div>
                </div>
              </div>

              {/* Middle: Remarks */}
              <div className="col-span-3 p-2">
                <div>Remarks:</div>
                {effectiveOrder.description && (
                  <div className="mt-1 text-[10px]">{effectiveOrder.description}</div>
                )}
                {(advancePaid > 0 || balanceDue > 0) && (
                  <div className="mt-2 text-[10px] font-mono">
                    <div>Advance Paid: ₹{advancePaid.toFixed(2)}</div>
                    <div>Balance Due: ₹{balanceDue.toFixed(2)}</div>
                  </div>
                )}
              </div>

              {/* Right: E. & O.E + Authorised Signatory */}
              <div className="col-span-3 p-2 flex flex-col justify-between text-right min-h-[115px]">
                <div>
                  <div>E. &amp; O.E</div>
                  <div className="mt-1 font-normal">For {store.name}</div>
                </div>
                <div className="pt-8">
                  <div>Authorised Signatory</div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Computer Generated Note */}
          <div className="text-center text-[10px] mt-1 text-black">
            This is a Computer Generated Invoice
          </div>
        </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
