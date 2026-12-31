import React, { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Trash2, CheckCircle2, AlertTriangle, ArrowRightLeft, Sparkles } from 'lucide-react';
import { useChartOfAccounts, usePostJournalEntry } from '@/hooks/useGeneralLedger';

export type VoucherType = 'contra' | 'payment' | 'receipt' | 'journal' | 'credit_note' | 'debit_note';

interface AccountingVoucherDialogProps {
  isOpen: boolean;
  onClose: () => void;
  defaultVoucherType?: VoucherType;
}

interface VoucherLineState {
  type: 'Dr' | 'Cr';
  account_id: string;
  amount: string;
  narration: string;
}

const VOUCHER_CONFIG: Record<VoucherType, { label: string; key: string; color: string; desc: string }> = {
  contra: { label: 'Contra', key: 'F4', color: 'bg-blue-600', desc: 'Cash & Bank inter-account transfers' },
  payment: { label: 'Payment', key: 'F5', color: 'bg-rose-600', desc: 'Disbursements to vendors or operational expenses' },
  receipt: { label: 'Receipt', key: 'F6', color: 'bg-emerald-600', desc: 'Collections from customers or inward revenues' },
  journal: { label: 'Journal', key: 'F7', color: 'bg-purple-600', desc: 'Adjustment, depreciation, and rectifying entries' },
  credit_note: { label: 'Credit Note', key: 'Alt+F6', color: 'bg-amber-600', desc: 'Sales returns or customer credit adjustments' },
  debit_note: { label: 'Debit Note', key: 'Alt+F5', color: 'bg-indigo-600', desc: 'Purchase returns or vendor debit adjustments' },
};

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount || 0);
};

export const AccountingVoucherDialog: React.FC<AccountingVoucherDialogProps> = ({
  isOpen,
  onClose,
  defaultVoucherType = 'journal',
}) => {
  const [voucherType, setVoucherType] = useState<VoucherType>(defaultVoucherType);
  const [entryDate, setEntryDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [narration, setNarration] = useState('');
  
  const [lines, setLines] = useState<VoucherLineState[]>([
    { type: 'Dr', account_id: '', amount: '', narration: '' },
    { type: 'Cr', account_id: '', amount: '', narration: '' },
  ]);

  const { data: coa = [] } = useChartOfAccounts();
  const postJournalEntry = usePostJournalEntry();

  // Reset or update default voucher type on open
  useEffect(() => {
    if (isOpen) {
      setVoucherType(defaultVoucherType);
      setEntryDate(new Date().toISOString().split('T')[0]);
      setNarration('');
      setLines([
        { type: 'Dr', account_id: '', amount: '', narration: '' },
        { type: 'Cr', account_id: '', amount: '', narration: '' },
      ]);
    }
  }, [isOpen, defaultVoucherType]);

  // Keyboard shortcut listener for F4, F5, F6, F7
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if inside an input or textarea
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        if (!e.altKey && !e.ctrlKey) return;
      }

      if (e.key === 'F4') {
        e.preventDefault();
        setVoucherType('contra');
      } else if (e.key === 'F5' && !e.altKey) {
        e.preventDefault();
        setVoucherType('payment');
      } else if (e.key === 'F6' && !e.altKey) {
        e.preventDefault();
        setVoucherType('receipt');
      } else if (e.key === 'F7') {
        e.preventDefault();
        setVoucherType('journal');
      } else if (e.altKey && (e.key === 'F6' || e.code === 'F6')) {
        e.preventDefault();
        setVoucherType('credit_note');
      } else if (e.altKey && (e.key === 'F5' || e.code === 'F5')) {
        e.preventDefault();
        setVoucherType('debit_note');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Calculate totals and balance
  const balanceState = useMemo(() => {
    let totalDr = 0;
    let totalCr = 0;

    lines.forEach((line) => {
      const amt = parseFloat(line.amount) || 0;
      if (line.type === 'Dr') totalDr += amt;
      else totalCr += amt;
    });

    const diff = Math.abs(totalDr - totalCr);
    const isBalanced = totalDr > 0 && totalCr > 0 && diff < 0.01;
    const allAccountsSelected = lines.length >= 2 && lines.every((l) => l.account_id && (parseFloat(l.amount) || 0) > 0);

    return {
      totalDr,
      totalCr,
      diff,
      isBalanced,
      canSubmit: isBalanced && allAccountsSelected && !postJournalEntry.isPending,
    };
  }, [lines, postJournalEntry.isPending]);

  const handleLineChange = (index: number, field: keyof VoucherLineState, value: string) => {
    const updated = [...lines];
    updated[index] = { ...updated[index], [field]: value };
    setLines(updated);
  };

  const handleAddLine = () => {
    // If Dr > Cr, default next line to Cr with the difference
    const diff = balanceState.totalDr - balanceState.totalCr;
    const nextType: 'Dr' | 'Cr' = diff > 0 ? 'Cr' : 'Dr';
    const nextAmount = diff !== 0 ? Math.abs(diff).toFixed(2) : '';

    setLines([...lines, { type: nextType, account_id: '', amount: nextAmount, narration: '' }]);
  };

  const handleRemoveLine = (index: number) => {
    if (lines.length <= 2) return;
    setLines(lines.filter((_, i) => i !== index));
  };

  const handleAutoBalance = () => {
    const diff = balanceState.totalDr - balanceState.totalCr;
    if (Math.abs(diff) < 0.01) return;

    if (diff > 0) {
      // Dr > Cr: Add Cr line
      setLines([...lines, { type: 'Cr', account_id: '', amount: diff.toFixed(2), narration: 'Balancing line' }]);
    } else {
      // Cr > Dr: Add Dr line
      setLines([...lines, { type: 'Dr', account_id: '', amount: Math.abs(diff).toFixed(2), narration: 'Balancing line' }]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!balanceState.canSubmit) return;

    const formattedLines = lines.map((line) => {
      const amt = parseFloat(line.amount) || 0;
      return {
        account_id: line.account_id,
        debit_amount: line.type === 'Dr' ? amt : 0,
        credit_amount: line.type === 'Cr' ? amt : 0,
        narration: line.narration.trim() || undefined,
      };
    });

    try {
      await postJournalEntry.mutateAsync({
        voucher_type: voucherType,
        entry_date: entryDate,
        narration: narration.trim() || undefined,
        reference_type: 'manual_voucher',
        lines: formattedLines,
      });
      onClose();
    } catch (error) {
      // Error handled in hook toast
    }
  };

  // Filter COA accounts for groups vs leaf accounts
  const selectableAccounts = useMemo(() => {
    return coa.filter((acc) => !acc.is_group);
  }, [coa]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl w-[calc(100vw-1rem)] sm:w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 pr-8 border-b text-left">
            <div>
              <DialogTitle className="text-xl font-bold flex items-center gap-2">
                <span className="font-mono text-primary">Tally ERP</span>
                <span>Accounting Voucher Entry</span>
              </DialogTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Standard double-entry booking requires total debits to equal total credits (Dr = Cr).
              </p>
            </div>
            <Badge className={`${VOUCHER_CONFIG[voucherType].color} text-white font-mono px-3 py-1 text-sm self-start sm:self-auto shrink-0`}>
              {VOUCHER_CONFIG[voucherType].label} ({VOUCHER_CONFIG[voucherType].key})
            </Badge>
          </div>
        </DialogHeader>

        {/* Voucher Type Selector Buttons with Hotkey hints */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 my-2">
          {(Object.keys(VOUCHER_CONFIG) as VoucherType[]).map((vKey) => {
            const config = VOUCHER_CONFIG[vKey];
            const isSelected = voucherType === vKey;
            return (
              <Button
                key={vKey}
                type="button"
                variant={isSelected ? 'default' : 'outline'}
                size="sm"
                className={`flex flex-col items-center justify-center h-14 p-1 transition-all ${
                  isSelected ? 'border-primary shadow-sm font-semibold' : 'text-muted-foreground hover:text-foreground'
                }`}
                onClick={() => setVoucherType(vKey)}
              >
                <span className="text-xs font-medium">{config.label}</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground mt-1">
                  {config.key}
                </span>
              </Button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Header row: Date and Voucher Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-muted/40 p-3 rounded-lg border">
            <div>
              <Label className="text-xs font-semibold">Voucher Date</Label>
              <Input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                required
                className="h-8 text-sm mt-1 bg-background"
              />
            </div>
            <div className="md:col-span-2">
              <Label className="text-xs font-semibold">Voucher Description / Context</Label>
              <p className="text-xs text-muted-foreground mt-2">
                {VOUCHER_CONFIG[voucherType].desc}
              </p>
            </div>
          </div>

          {/* Mobile Stacked Card Rows */}
          <div className="md:hidden space-y-3">
            {lines.map((line, idx) => (
              <div key={idx} className="border rounded-lg p-3 space-y-2.5 bg-muted/20">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-28 shrink-0">
                    <Select
                      value={line.type}
                      onValueChange={(val: 'Dr' | 'Cr') => handleLineChange(idx, 'type', val)}
                    >
                      <SelectTrigger className="h-10 font-mono font-bold text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Dr" className="text-blue-600 font-bold">By (Dr)</SelectItem>
                        <SelectItem value="Cr" className="text-rose-600 font-bold">To (Cr)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex-1">
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Amount (₹)"
                      value={line.amount}
                      onChange={(e) => handleLineChange(idx, 'amount', e.target.value)}
                      required
                      className="h-10 text-sm text-right font-mono font-semibold"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={lines.length <= 2}
                    onClick={() => handleRemoveLine(idx)}
                    className="h-10 w-10 p-0 text-muted-foreground hover:text-destructive shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <div>
                  <Select
                    value={line.account_id}
                    onValueChange={(val) => handleLineChange(idx, 'account_id', val)}
                  >
                    <SelectTrigger className="h-10 text-xs">
                      <SelectValue placeholder="Select Ledger Account..." />
                    </SelectTrigger>
                    <SelectContent className="max-h-64">
                      {selectableAccounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id} className="text-xs">
                          <span className="font-mono text-muted-foreground mr-2">[{acc.code}]</span>
                          <span className="font-medium">{acc.name}</span>
                          <span className="text-[10px] text-muted-foreground ml-2">({acc.classification})</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Input
                    type="text"
                    placeholder="Narration for this leg (optional)"
                    value={line.narration}
                    onChange={(e) => handleLineChange(idx, 'narration', e.target.value)}
                    className="h-10 text-xs"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Lines Table (Desktop) */}
          <div className="hidden md:block border rounded-lg overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/70">
                <TableRow>
                  <TableHead className="w-20 text-xs font-bold">Type</TableHead>
                  <TableHead className="text-xs font-bold">Particulars (Ledger Account)</TableHead>
                  <TableHead className="w-36 text-right text-xs font-bold">Amount (₹)</TableHead>
                  <TableHead className="text-xs font-bold">Line Narration</TableHead>
                  <TableHead className="w-12 text-center"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map((line, idx) => (
                  <TableRow key={idx} className="hover:bg-muted/30">
                    {/* Dr / Cr Selector */}
                    <TableCell className="p-2">
                      <Select
                        value={line.type}
                        onValueChange={(val: 'Dr' | 'Cr') => handleLineChange(idx, 'type', val)}
                      >
                        <SelectTrigger className="h-8 font-mono font-bold text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Dr" className="text-blue-600 font-bold">By (Dr)</SelectItem>
                          <SelectItem value="Cr" className="text-rose-600 font-bold">To (Cr)</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>

                    {/* Account Selector */}
                    <TableCell className="p-2">
                      <Select
                        value={line.account_id}
                        onValueChange={(val) => handleLineChange(idx, 'account_id', val)}
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue placeholder="Select Ledger Account..." />
                        </SelectTrigger>
                        <SelectContent className="max-h-64">
                          {selectableAccounts.map((acc) => (
                            <SelectItem key={acc.id} value={acc.id} className="text-xs">
                              <span className="font-mono text-muted-foreground mr-2">[{acc.code}]</span>
                              <span className="font-medium">{acc.name}</span>
                              <span className="text-[10px] text-muted-foreground ml-2">({acc.classification})</span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>

                    {/* Amount Input */}
                    <TableCell className="p-2">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={line.amount}
                        onChange={(e) => handleLineChange(idx, 'amount', e.target.value)}
                        required
                        className="h-8 text-xs text-right font-mono font-semibold"
                      />
                    </TableCell>

                    {/* Narration Input */}
                    <TableCell className="p-2">
                      <Input
                        type="text"
                        placeholder="Narration for this leg (optional)"
                        value={line.narration}
                        onChange={(e) => handleLineChange(idx, 'narration', e.target.value)}
                        className="h-8 text-xs"
                      />
                    </TableCell>

                    {/* Remove Line Action */}
                    <TableCell className="p-2 text-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={lines.length <= 2}
                        onClick={() => handleRemoveLine(idx)}
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Action Row: Add Line & Auto Balance */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddLine}
                className="h-9 sm:h-8 text-xs gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Entry Leg
              </Button>
              {Math.abs(balanceState.diff) > 0.01 && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleAutoBalance}
                  className="h-9 sm:h-8 text-xs gap-1.5 text-primary border-primary/20"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  Auto-Balance Difference ({formatCurrency(balanceState.diff)})
                </Button>
              )}
            </div>

            {/* Luca Pacioli Balance Verification Card */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-mono bg-muted/50 px-3 sm:px-4 py-2 rounded-lg border">
              <div>
                <span className="text-muted-foreground">Total Dr: </span>
                <span className="font-bold text-blue-600">{formatCurrency(balanceState.totalDr)}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Total Cr: </span>
                <span className="font-bold text-rose-600">{formatCurrency(balanceState.totalCr)}</span>
              </div>
              <div className="sm:border-l sm:pl-3">
                {balanceState.isBalanced ? (
                  <Badge variant="outline" className="border-emerald-500 bg-emerald-50 text-emerald-700 font-sans gap-1 text-[11px]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Balanced (Dr = Cr)
                  </Badge>
                ) : (
                  <Badge variant="outline" className="border-rose-400 bg-rose-50 text-rose-700 font-sans gap-1 text-[11px]">
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                    Diff: {formatCurrency(balanceState.diff)}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Master Narration */}
          <div>
            <Label className="text-xs font-semibold">Master Voucher Narration</Label>
            <Input
              type="text"
              placeholder="e.g. Being cash transferred to bank / Being office rent paid for November / etc."
              value={narration}
              onChange={(e) => setNarration(e.target.value)}
              className="mt-1 h-8 text-xs"
            />
          </div>

          <DialogFooter className="pt-3 border-t">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={!balanceState.canSubmit}
              className="gap-2 bg-primary font-semibold"
            >
              {postJournalEntry.isPending ? 'Posting Atomic Entry...' : 'Post Voucher (Enter)'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
