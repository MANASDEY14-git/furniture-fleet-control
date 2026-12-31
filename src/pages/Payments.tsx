import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { Plus, Search, CreditCard, Trash2, Receipt, DollarSign, TrendingUp, TrendingDown, Eye, Calendar, Building2, Phone, MessageSquare, Pencil, Save } from 'lucide-react';
import { usePayments, useDeletePayment, useUpdatePaymentMetadata } from '@/hooks/usePayments';
import { useComputedSalePaymentStatus } from '@/hooks/useComputedSalePaymentStatus';
import { useRecordPayment } from '@/hooks/useSalePaymentStatus';
import { useSuppliers } from '@/hooks/useSuppliers';
import { useStoreContext } from '@/contexts/StoreContext';
import { useIsMobile } from '@/hooks/use-mobile';
import SupplierSelector from '@/components/SupplierSelector';
import DateFilterSelector from '@/components/DateFilterSelector';
import ExportButton from '@/components/ExportButton';
import PaymentEntryForm from '@/components/PaymentEntryForm';
import PaymentRecordDialog, { type PaymentMethodDetails } from '@/components/sales/PaymentRecordDialog';
import { PaginationControls } from '@/components/ui/pagination';
import { PullToRefresh } from '@/components/ui/pull-to-refresh';
import { formatCurrency } from '@/utils/currencyUtils';
import { supabase } from '@/integrations/supabase/client';
import { useYearGuard } from '@/contexts/FinancialYearContext';
import type { DateFilter } from '@/hooks/useEnhancedDashboardMetrics';

export default function Payments({
  hideHeader = false
}: {
  hideHeader?: boolean;
}) {
  const isMobile = useIsMobile();
  const { readOnly } = useYearGuard();
  const { activeStoreId, accessibleStores } = useStoreContext();

  // State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSupplier, setSelectedSupplier] = useState('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('month');
  const [customDateRange, setCustomDateRange] = useState<{ from: Date; to: Date } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 25;

  // Dialog / Drawer states
  const [isEntryFormOpen, setIsEntryFormOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [isEditingMetadata, setIsEditingMetadata] = useState(false);
  const [editDescription, setEditDescription] = useState('');
  const [editReference, setEditReference] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [recordingPayment, setRecordingPayment] = useState<any>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDescription, setPaymentDescription] = useState('');

  // Data fetching hooks
  const { data: payments = [], isLoading: paymentsLoading, refetch: refetchPayments } = usePayments();
  const { data: salePaymentStatus = [], isLoading: ordersLoading, refetch: refetchSalePaymentStatus } = useComputedSalePaymentStatus(activeStoreId === 'all' ? undefined : activeStoreId);
  const { data: suppliers = [] } = useSuppliers();

  // Mutation hooks
  const deletePayment = useDeletePayment();
  const updatePaymentMetadata = useUpdatePaymentMetadata();
  const recordPayment = useRecordPayment();

  useEffect(() => {
    if (selectedPayment) {
      setIsEditingMetadata(false);
      setEditDescription(selectedPayment.description || '');
      setEditReference(selectedPayment.transaction_reference || '');
      setEditNotes(selectedPayment.notes || '');
    }
  }, [selectedPayment?.id]);

  const handleSaveMetadata = async () => {
    if (!selectedPayment) return;
    const updated = await updatePaymentMetadata.mutateAsync({
      id: selectedPayment.id,
      description: editDescription,
      transaction_reference: editReference,
      notes: editNotes,
    });
    setSelectedPayment({ ...selectedPayment, ...updated });
    setIsEditingMetadata(false);
  };

  // Real-time updates subscription
  useEffect(() => {
    const channels: any[] = [];

    const paymentsChannel = supabase.channel('payments-unified-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, () => {
        refetchPayments();
        refetchSalePaymentStatus();
      })
      .subscribe();
    channels.push(paymentsChannel);

    const salesOrdersChannel = supabase.channel('sales-orders-unified-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sales_orders' }, () => {
        refetchSalePaymentStatus();
      })
      .subscribe();
    channels.push(salesOrdersChannel);

    return () => {
      channels.forEach(ch => supabase.removeChannel(ch));
    };
  }, [refetchPayments, refetchSalePaymentStatus]);

  // Helper function for date filtering
  const isDateInRange = (dateStr: string) => {
    if (!dateStr) return true;
    const date = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (dateFilter === 'today') {
      const checkDate = new Date(date);
      checkDate.setHours(0, 0, 0, 0);
      return checkDate.getTime() === today.getTime();
    } else if (dateFilter === 'week') {
      const weekAgo = new Date(today);
      weekAgo.setDate(today.getDate() - 7);
      return date >= weekAgo && date <= today;
    } else if (dateFilter === 'month') {
      const monthAgo = new Date(today);
      monthAgo.setMonth(today.getMonth() - 1);
      return date >= monthAgo && date <= today;
    } else if (dateFilter === 'custom' && customDateRange) {
      const from = new Date(customDateRange.from);
      const to = new Date(customDateRange.to);
      from.setHours(0, 0, 0, 0);
      to.setHours(23, 59, 59, 999);
      return date >= from && date <= to;
    }
    return true;
  };

  // Filtered payment transactions
  const filteredPayments = useMemo(() => {
    return payments.filter(payment => {
      const matchesStore = activeStoreId === 'all' || payment.store_id === activeStoreId;
      const matchesSupplier = selectedSupplier === 'all' || payment.supplier_id === selectedSupplier;
      const matchesSearch = !searchTerm ||
        payment.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        payment.type.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDate = isDateInRange(payment.date);

      return matchesStore && matchesSupplier && matchesSearch && matchesDate;
    });
  }, [payments, activeStoreId, selectedSupplier, searchTerm, dateFilter, customDateRange]);

  // Filtered outstanding balances — EXCLUDES CANCELLED ORDERS!
  const filteredOutstandingBalances = useMemo(() => {
    return salePaymentStatus.filter(sale => {
      // Must have positive balance due
      if (!sale.balance_due || sale.balance_due <= 0) return false;

      // Filter out cancelled orders!
      const statusLower = (sale.delivery_status || '').toLowerCase();
      if (statusLower === 'cancelled') return false;

      // Store filter
      const matchesStore = activeStoreId === 'all' || sale.store_id === activeStoreId;

      // Supplier filter
      const matchesSupplier = selectedSupplier === 'all' || sale.supplier_id === selectedSupplier;

      // Search filter
      const matchesSearch = !searchTerm ||
        sale.order_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sale.customer_name?.toLowerCase().includes(searchTerm.toLowerCase());

      return matchesStore && matchesSupplier && matchesSearch;
    });
  }, [salePaymentStatus, activeStoreId, selectedSupplier, searchTerm]);

  // Pagination for payments table
  const totalPages = Math.ceil(filteredPayments.length / itemsPerPage) || 1;
  const paginatedPayments = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredPayments.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredPayments, currentPage]);

  // Dynamic summary statistics computed directly from filtered payments (excluding cancelled)
  const summary = useMemo(() => {
    const activePayments = filteredPayments.filter(p => p.payment_status !== 'cancelled');
    const receipts = activePayments
      .filter(p => p.type === 'Receipt')
      .reduce((sum, p) => sum + (p.amount || 0), 0);
    const vendorPayments = activePayments
      .filter(p => p.type === 'Payment')
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    return {
      totalReceipts: receipts,
      totalPayments: vendorPayments,
      netBalance: receipts - vendorPayments,
    };
  }, [filteredPayments]);

  // Helper functions for store / supplier names
  const getStoreName = (storeId: string) => {
    return accessibleStores.find(store => store.id === storeId)?.name || 'Unknown Store';
  };

  const getSupplierName = (supplierId?: string) => {
    if (!supplierId) return 'N/A';
    return suppliers.find(supplier => supplier.id === supplierId)?.name || 'Walk-in / Direct';
  };

  // Handlers
  const handleDeletePayment = async (id: string) => {
    if (confirm('Are you sure you want to cancel this transaction record? In accordance with statutory audit rules (MCA Rule 3(1)), this transaction will be recorded as cancelled and reversed rather than permanently deleted.')) {
      await deletePayment.mutateAsync(id);
    }
  };

  const handleRecordOrderPayment = async (details: PaymentMethodDetails) => {
    if (!recordingPayment || !paymentAmount) return;

    const description = paymentDescription.trim() || `Payment for order ${recordingPayment.order_number}`;

    await recordPayment.mutateAsync({
      sale_id: recordingPayment.sale_id,
      amount: parseFloat(paymentAmount),
      date: new Date().toISOString().split('T')[0],
      description,
      store_id: recordingPayment.store_id,
      order_description: recordingPayment.order_number,
      ...details,
    });


    setRecordingPayment(null);
    setPaymentAmount('');
    setPaymentDescription('');
  };

  const handleRefresh = async () => {
    await Promise.all([refetchPayments(), refetchSalePaymentStatus()]);
  };

  if (paymentsLoading || ordersLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg glow-text">Loading payments...</div>
      </div>
    );
  }

  const pageContent = (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {!hideHeader ? (
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold glow-text">Payments Management</h1>
            <p className="text-sm sm:text-base text-blue-300">
              Unified view of vendor payments, receipts, and customer outstanding balances
            </p>
          </div>
        ) : (
          <div />
        )}
        <div className="flex flex-wrap items-center gap-3">
          <ExportButton
            data={filteredPayments.map(p => ({
              Date: new Date(p.date).toLocaleDateString('en-GB'),
              Type: p.type,
              Store: getStoreName(p.store_id),
              Supplier: getSupplierName(p.supplier_id),
              Amount: p.amount,
              Description: p.description || 'N/A'
            }))}
            filename={`payments-${dateFilter}`}
            type="payments"
          />
          <Button
            className="cyber-button text-white font-semibold"
            onClick={() => setIsEntryFormOpen(true)}
            disabled={readOnly}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Transaction
          </Button>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        <Card className="futuristic-card">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-500/20 rounded-full">
                <TrendingUp className="w-6 h-6 text-green-400" />
              </div>
              <div>
                <p className="text-sm text-blue-200">Total Receipts</p>
                <p className="text-2xl font-bold text-green-400">
                  {formatCurrency(summary.totalReceipts)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="futuristic-card">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-red-500/20 rounded-full">
                <TrendingDown className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <p className="text-sm text-blue-200">Total Payments</p>
                <p className="text-2xl font-bold text-red-400">
                  {formatCurrency(summary.totalPayments)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="futuristic-card">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-500/20 rounded-full">
                <DollarSign className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-blue-200">Net Balance</p>
                <p className={`text-2xl font-bold ${summary.netBalance >= 0 ? 'text-cyan-400' : 'text-orange-400'}`}>
                  {formatCurrency(summary.netBalance)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Bar */}
      <Card className="futuristic-card">
        <CardContent className="p-4 sm:pt-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-cyan-400 w-4 h-4" />
              <Input
                placeholder="Search description, order #, customer..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 neon-border bg-slate-800/50 text-blue-100 placeholder-blue-400"
              />
            </div>
            <SupplierSelector
              value={selectedSupplier}
              onValueChange={setSelectedSupplier}
              includeAll={true}
              placeholder="All suppliers"
            />
            <DateFilterSelector
              dateFilter={dateFilter}
              onDateFilterChange={(value) => {
                setDateFilter(value);
                setCurrentPage(1);
              }}
              customDateRange={customDateRange}
              onCustomDateRangeChange={setCustomDateRange}
            />
          </div>
        </CardContent>
      </Card>

      {/* Payment Transactions List */}
      <Card className="futuristic-card">
        <CardHeader className="p-4 sm:p-6">
          <CardTitle className="text-cyan-300 glow-text flex items-center gap-2 text-lg sm:text-xl">
            <CreditCard className="w-5 h-5 sm:w-6 sm:h-6" />
            Payment Transactions ({filteredPayments.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          {isMobile ? (
            // Mobile Card View
            <div className="space-y-4">
              {paginatedPayments.map((payment) => {
                const isCancelled = payment.payment_status === 'cancelled';
                return (
                <Card key={payment.id} className={`bg-slate-800/50 border-blue-500/30 ${isCancelled ? 'opacity-60 border-red-500/30' : ''}`}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-2">
                        <Badge variant={payment.type === 'Receipt' ? 'default' : 'destructive'}>
                          {payment.type === 'Receipt' ? <Receipt className="w-3 h-3 mr-1" /> : <CreditCard className="w-3 h-3 mr-1" />}
                          {payment.type}
                        </Badge>
                        {isCancelled ? (
                          <Badge variant="destructive" className="bg-red-900/80 text-red-200">Cancelled</Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-lime-500 text-primary-foreground">Completed</Badge>
                        )}
                      </div>
                      <div className={`text-lg font-semibold ${isCancelled ? 'line-through text-slate-400' : (payment.type === 'Receipt' ? 'text-green-400' : 'text-red-400')}`}>
                        {payment.type === 'Receipt' ? '+' : '-'}{formatCurrency(payment.amount)}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-blue-200 text-sm">Date:</span>
                        <span className="text-blue-100 text-sm">{new Date(payment.date).toLocaleDateString('en-GB')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-blue-200 text-sm">Store:</span>
                        <span className="text-blue-100 text-sm">{getStoreName(payment.store_id)}</span>
                      </div>
                      {payment.description && (
                        <div className="flex justify-between">
                          <span className="text-blue-200 text-sm">Description:</span>
                          <span className="text-blue-100 text-sm truncate ml-2 max-w-[180px]">{payment.description}</span>
                        </div>
                      )}
                    </div>
                    <div className="mt-4 flex justify-between items-center pt-3 border-t border-blue-500/20">
                      {!readOnly && !isCancelled && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                          onClick={() => handleDeletePayment(payment.id)}
                        >
                          <Trash2 className="w-4 h-4 mr-1" /> Cancel
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-cyan-400 hover:text-cyan-300 hover:bg-cyan-900/20 ml-auto"
                        onClick={() => setSelectedPayment(payment)}
                      >
                        <Eye className="w-4 h-4 mr-1" /> Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
              })}
            </div>
          ) : (
            // Desktop Table View
            <div className="overflow-x-auto">
              <Table className="data-grid">
                <TableHeader>
                  <TableRow className="border-blue-500/30">
                    <TableHead className="text-blue-200">Date</TableHead>
                    <TableHead className="text-blue-200">Type</TableHead>
                    <TableHead className="text-blue-200">Status</TableHead>
                    <TableHead className="text-blue-200">Store</TableHead>
                    <TableHead className="text-blue-200">Description</TableHead>
                    <TableHead className="text-right text-blue-200">Amount</TableHead>
                    <TableHead className="text-right text-blue-200">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedPayments.map((payment) => {
                    const isCancelled = payment.payment_status === 'cancelled';
                    return (
                    <TableRow key={payment.id} className={`border-blue-500/20 ${isCancelled ? 'opacity-60 bg-red-950/10' : ''}`}>
                      <TableCell className="text-blue-200">{new Date(payment.date).toLocaleDateString('en-GB')}</TableCell>
                      <TableCell>
                        <Badge variant={payment.type === 'Receipt' ? 'default' : 'destructive'}>
                          {payment.type === 'Receipt' ? <Receipt className="w-3 h-3 mr-1" /> : <CreditCard className="w-3 h-3 mr-1" />}
                          {payment.type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {isCancelled ? (
                          <Badge variant="destructive" className="bg-red-900/80 text-red-200 text-xs">Cancelled</Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-lime-500/20 text-lime-300 border-lime-500/40 text-xs">Completed</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-blue-200">{getStoreName(payment.store_id)}</TableCell>
                      <TableCell className="text-blue-200">{payment.description || '-'}</TableCell>
                      <TableCell className={`text-right font-semibold ${isCancelled ? 'line-through text-slate-400' : (payment.type === 'Receipt' ? 'text-green-400' : 'text-red-400')}`}>
                        {payment.type === 'Receipt' ? '+' : '-'}{formatCurrency(payment.amount)}
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-cyan-400 hover:text-cyan-300 hover:bg-cyan-900/20"
                          onClick={() => setSelectedPayment(payment)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        {!readOnly && !isCancelled && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                            onClick={() => handleDeletePayment(payment.id)}
                            title="Cancel Transaction"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {filteredPayments.length === 0 && (
            <div className="text-center py-8">
              <p className="text-blue-300">No payment transactions found matching your criteria</p>
            </div>
          )}

          {filteredPayments.length > 0 && (
            <PaginationControls
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              showInfo={true}
              startItem={(currentPage - 1) * itemsPerPage + 1}
              endItem={Math.min(currentPage * itemsPerPage, filteredPayments.length)}
              totalItems={filteredPayments.length}
            />
          )}
        </CardContent>
      </Card>

      {/* Outstanding Customer Balances (EXCLUDES CANCELLED ORDERS) */}
      <Card className="futuristic-card">
        <CardHeader className="p-4 sm:p-6">
          <CardTitle className="text-cyan-300 glow-text flex items-center gap-2 text-lg sm:text-xl">
            <Calendar className="w-5 h-5 sm:w-6 sm:h-6" />
            Outstanding Customer Balances ({filteredOutstandingBalances.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          {isMobile ? (
            // Mobile Card Layout
            <div className="space-y-4">
              {filteredOutstandingBalances.map((sale) => {
                const cleanPhone = (sale.customer_phone || '').replace(/\D/g, '');
                const waNumber = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
                const waMessage = encodeURIComponent(
                  `Hello ${sale.customer_name || 'Customer'}, reminder for payment of ${formatCurrency(
                    sale.balance_due
                  )} towards order #${sale.order_number}. Kindly arrange the payment. Thank you!`
                );
                const pctPaid = sale.total_price > 0 ? Math.min(100, Math.round((sale.total_paid / sale.total_price) * 100)) : 0;

                return (
                  <Card key={sale.sale_id} className="bg-slate-800/50 border-blue-500/30">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex justify-between items-start">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-cyan-300 text-sm">#{sale.order_number}</p>
                          <p className="text-blue-100 text-sm font-medium truncate">{sale.customer_name || 'Walk-in Customer'}</p>
                          {sale.customer_phone ? (
                            <a href={`tel:${sale.customer_phone}`} className="text-xs text-blue-300 hover:underline inline-flex items-center gap-1 mt-0.5">
                              <Phone className="w-3 h-3" /> {sale.customer_phone}
                            </a>
                          ) : (
                            <span className="text-xs text-blue-400/60">No phone</span>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-orange-400 font-bold text-base">{formatCurrency(sale.balance_due)}</p>
                          <p className="text-[10px] text-blue-300">Balance Due</p>
                        </div>
                      </div>

                      {/* Financial 3-column breakdown */}
                      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 p-2 bg-slate-900/60 rounded-lg text-center text-xs">
                        <div className="min-w-0">
                          <p className="text-[10px] text-blue-300">Total</p>
                          <p className="font-semibold text-cyan-300 tabular-nums text-[11px] sm:text-xs break-words leading-tight">{formatCurrency(sale.total_price)}</p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] text-blue-300">Paid</p>
                          <p className="font-semibold text-green-400 tabular-nums text-[11px] sm:text-xs break-words leading-tight">{formatCurrency(sale.total_paid)}</p>
                        </div>
                        <div className="min-w-0 px-1">
                          <p className="text-[10px] text-blue-300">Progress</p>
                          <p className="font-semibold text-blue-200 tabular-nums text-[11px] sm:text-xs leading-tight">{pctPaid}%</p>
                        </div>
                      </div>

                      <div className="flex justify-between text-xs text-blue-200">
                        <span>Store:</span>
                        <span className="text-blue-100">{getStoreName(sale.store_id)}</span>
                      </div>

                      {/* Action Buttons: Call, WhatsApp, Record Payment */}
                      <div className="pt-2 border-t border-blue-500/20 space-y-2">
                        {sale.customer_phone && (
                          <div className="grid grid-cols-2 gap-2">
                            <Button size="sm" variant="outline" asChild className="h-11 text-xs border-blue-500/30 text-blue-200 hover:bg-blue-500/10">
                              <a href={`tel:${sale.customer_phone}`} className="flex items-center justify-center gap-1">
                                <Phone className="w-3.5 h-3.5 text-cyan-400" /> Call
                              </a>
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              asChild
                              className="h-11 text-xs border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                            >
                              <a
                                href={`https://wa.me/${waNumber}?text=${waMessage}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-center gap-1"
                              >
                                <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                              </a>
                            </Button>
                          </div>
                        )}

                        <Button
                          size="sm"
                          className="w-full cyber-button text-xs font-semibold h-11"
                          onClick={() => {
                            setRecordingPayment(sale);
                            setPaymentAmount(sale.balance_due.toString());
                          }}
                          disabled={readOnly}
                        >
                          Record Collection Payment
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            // Desktop Table Layout
            <div className="overflow-x-auto">
              <Table className="data-grid">
                <TableHeader>
                  <TableRow className="border-blue-500/30">
                    <TableHead className="text-blue-200">Order #</TableHead>
                    <TableHead className="text-blue-200">Customer</TableHead>
                    <TableHead className="text-blue-200">Store</TableHead>
                    <TableHead className="text-right text-blue-200">Total</TableHead>
                    <TableHead className="text-right text-blue-200">Paid</TableHead>
                    <TableHead className="text-right text-blue-200">Balance Due</TableHead>
                    <TableHead className="text-right text-blue-200">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOutstandingBalances.map((sale) => (
                    <TableRow key={sale.sale_id} className="border-blue-500/20">
                      <TableCell className="font-medium text-cyan-300">{sale.order_number}</TableCell>
                      <TableCell className="text-blue-200">{sale.customer_name || 'Walk-in Customer'}</TableCell>
                      <TableCell className="text-blue-200">{getStoreName(sale.store_id)}</TableCell>
                      <TableCell className="text-right text-cyan-300">{formatCurrency(sale.total_price)}</TableCell>
                      <TableCell className="text-right text-green-400">{formatCurrency(sale.total_paid)}</TableCell>
                      <TableCell className="text-right text-orange-400 font-semibold">{formatCurrency(sale.balance_due)}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          className="cyber-button text-xs"
                          onClick={() => {
                            setRecordingPayment(sale);
                            setPaymentAmount(sale.balance_due.toString());
                          }}
                          disabled={readOnly}
                        >
                          Record Payment
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {filteredOutstandingBalances.length === 0 && (
            <div className="text-center py-8">
              <p className="text-blue-300">No active outstanding customer balances</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Entry Form Dialog */}
      <PaymentEntryForm
        open={isEntryFormOpen}
        onOpenChange={setIsEntryFormOpen}
      />

      {/* Record Order Payment Dialog */}
      <PaymentRecordDialog
        recordingPayment={recordingPayment}
        setRecordingPayment={setRecordingPayment}
        paymentAmount={paymentAmount}
        setPaymentAmount={setPaymentAmount}
        paymentDescription={paymentDescription}
        setPaymentDescription={setPaymentDescription}
        handleRecordPayment={handleRecordOrderPayment}
        isRecordingPayment={recordPayment.isPending}
      />

      {/* Payment Details Dialog / Drawer */}
      {selectedPayment && (
        isMobile ? (
          <Drawer open={!!selectedPayment} onOpenChange={() => setSelectedPayment(null)}>
            <DrawerContent className="futuristic-card max-h-[85dvh] flex flex-col">
              <DrawerHeader>
                <DrawerTitle className="text-cyan-300">Transaction Details</DrawerTitle>
              </DrawerHeader>
              <div className="p-4 space-y-3 overflow-y-auto flex-1">
                <div className="flex justify-between">
                  <span className="text-blue-200 font-medium">Type:</span>
                  <span className="text-blue-100">{selectedPayment.type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-200 font-medium">Amount:</span>
                  <span className="text-blue-100">{formatCurrency(selectedPayment.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-200 font-medium">Date:</span>
                  <span className="text-blue-100">{new Date(selectedPayment.date).toLocaleDateString('en-GB')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-200 font-medium">Store:</span>
                  <span className="text-blue-100">{getStoreName(selectedPayment.store_id)}</span>
                </div>
                {selectedPayment.supplier_id && (
                  <div className="flex justify-between">
                    <span className="text-blue-200 font-medium">Supplier:</span>
                    <span className="text-blue-100">{getSupplierName(selectedPayment.supplier_id)}</span>
                  </div>
                )}
                {selectedPayment.payment_method && (
                  <div className="flex justify-between">
                    <span className="text-blue-200 font-medium">Method:</span>
                    <span className="text-blue-100 uppercase">{selectedPayment.payment_method.replace('_', ' ')}</span>
                  </div>
                )}
                {!isEditingMetadata ? (
                  <div className="space-y-3 pt-2 border-t border-blue-500/20">
                    <div>
                      <p className="text-blue-200 font-medium mb-1">Reference / UTR / Cheque No.:</p>
                      <p className="text-blue-100 text-sm bg-slate-800/50 p-2.5 rounded-md font-mono">
                        {selectedPayment.transaction_reference || '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-blue-200 font-medium mb-1">Description:</p>
                      <p className="text-blue-100 text-sm bg-slate-800/50 p-3 rounded-md">
                        {selectedPayment.description || '—'}
                      </p>
                    </div>
                    {selectedPayment.notes && (
                      <div>
                        <p className="text-blue-200 font-medium mb-1">Notes:</p>
                        <p className="text-blue-100 text-sm bg-slate-800/50 p-3 rounded-md">{selectedPayment.notes}</p>
                      </div>
                    )}
                    {!readOnly && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setIsEditingMetadata(true)}
                        className="w-full gap-2"
                      >
                        <Pencil className="w-3.5 h-3.5" /> Add / Edit Description &amp; Reference
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3 pt-2 border-t border-blue-500/20">
                    <div className="space-y-1">
                      <Label className="text-blue-200 text-xs">Reference / UTR / Cheque No. (Optional)</Label>
                      <Input
                        value={editReference}
                        onChange={(e) => setEditReference(e.target.value)}
                        placeholder="UTR, UPI ref, Cheque #..."
                        className="bg-slate-900 border-blue-500/40 text-blue-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-blue-200 text-xs">Description</Label>
                      <Textarea
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        placeholder="Enter payment description..."
                        rows={2}
                        className="bg-slate-900 border-blue-500/40 text-blue-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-blue-200 text-xs">Notes (Optional)</Label>
                      <Textarea
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        placeholder="Additional notes..."
                        rows={2}
                        className="bg-slate-900 border-blue-500/40 text-blue-100"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setIsEditingMetadata(false)}
                        className="flex-1"
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleSaveMetadata}
                        disabled={updatePaymentMetadata.isPending}
                        className="flex-1 gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {updatePaymentMetadata.isPending ? 'Saving...' : 'Save'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </DrawerContent>
          </Drawer>
        ) : (
          <Dialog open={!!selectedPayment} onOpenChange={() => setSelectedPayment(null)}>
            <DialogContent className="futuristic-card">
              <DialogHeader>
                <DialogTitle className="text-cyan-300">Transaction Details</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-blue-200"><strong>Type:</strong> {selectedPayment.type}</p>
                    <p className="text-blue-200"><strong>Amount:</strong> {formatCurrency(selectedPayment.amount)}</p>
                    <p className="text-blue-200"><strong>Date:</strong> {new Date(selectedPayment.date).toLocaleDateString('en-GB')}</p>
                  </div>
                  <div>
                    <p className="text-blue-200"><strong>Store:</strong> {getStoreName(selectedPayment.store_id)}</p>
                    {selectedPayment.supplier_id && (
                      <p className="text-blue-200"><strong>Supplier:</strong> {getSupplierName(selectedPayment.supplier_id)}</p>
                    )}
                    {selectedPayment.payment_method && (
                      <p className="text-blue-200"><strong>Method:</strong> <span className="uppercase">{selectedPayment.payment_method.replace('_', ' ')}</span></p>
                    )}
                  </div>
                </div>
                {!isEditingMetadata ? (
                  <div className="space-y-3 pt-2 border-t border-blue-500/20">
                    <div>
                      <p className="text-blue-200 text-sm"><strong>Reference / UTR / Cheque No.:</strong></p>
                      <p className="text-blue-100 mt-1 bg-slate-800/50 p-2.5 rounded-md font-mono text-sm">
                        {selectedPayment.transaction_reference || '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-blue-200 text-sm"><strong>Description:</strong></p>
                      <p className="text-blue-100 mt-1 bg-slate-800/50 p-3 rounded-md text-sm">
                        {selectedPayment.description || '—'}
                      </p>
                    </div>
                    {selectedPayment.notes && (
                      <div>
                        <p className="text-blue-200 text-sm"><strong>Notes:</strong></p>
                        <p className="text-blue-100 mt-1 bg-slate-800/50 p-3 rounded-md text-sm">{selectedPayment.notes}</p>
                      </div>
                    )}
                    {!readOnly && (
                      <div className="flex justify-end pt-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setIsEditingMetadata(true)}
                          className="gap-2"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Add / Edit Description &amp; Reference
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3 pt-2 border-t border-blue-500/20">
                    <div className="space-y-1">
                      <Label className="text-blue-200 text-xs">Reference / UTR / Cheque No. (Optional)</Label>
                      <Input
                        value={editReference}
                        onChange={(e) => setEditReference(e.target.value)}
                        placeholder="UTR, UPI ref, Cheque #..."
                        className="bg-slate-900 border-blue-500/40 text-blue-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-blue-200 text-xs">Description</Label>
                      <Textarea
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        placeholder="Enter payment description..."
                        rows={2}
                        className="bg-slate-900 border-blue-500/40 text-blue-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-blue-200 text-xs">Notes (Optional)</Label>
                      <Textarea
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        placeholder="Additional notes..."
                        rows={2}
                        className="bg-slate-900 border-blue-500/40 text-blue-100"
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setIsEditingMetadata(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleSaveMetadata}
                        disabled={updatePaymentMetadata.isPending}
                        className="gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {updatePaymentMetadata.isPending ? 'Saving...' : 'Save Changes'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        )
      )}
    </div>
  );

  if (isMobile) {
    return (
      <PullToRefresh onRefresh={handleRefresh}>
        <div className={hideHeader ? 'pb-20' : 'p-4 pb-20'}>{pageContent}</div>
      </PullToRefresh>
    );
  }

  return pageContent;
}
