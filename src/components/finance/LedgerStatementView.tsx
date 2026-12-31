import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BookOpen, Download, Printer, Calendar, ArrowUpRight, ArrowDownLeft, Scale, RefreshCw } from 'lucide-react';
import { useChartOfAccounts, useLedgerStatement } from '@/hooks/useGeneralLedger';

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount || 0);
};

export const LedgerStatementView: React.FC = () => {
  const { data: coa = [] } = useChartOfAccounts();

  // Filter leaf accounts (non-group)
  const leafAccounts = useMemo(() => {
    return coa.filter((a) => !a.is_group);
  }, [coa]);

  // Default to Cash-in-Hand or first account
  const defaultAccount = useMemo(() => {
    return leafAccounts.find((a) => a.code === '1210') || leafAccounts[0];
  }, [leafAccounts]);

  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  
  // Set default account when accounts load
  React.useEffect(() => {
    if (!selectedAccountId && defaultAccount) {
      setSelectedAccountId(defaultAccount.id);
    }
  }, [defaultAccount, selectedAccountId]);

  // Date range state - default to current month
  const today = new Date();
  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
  const todayStr = today.toISOString().split('T')[0];

  const [fromDate, setFromDate] = useState<string>(firstDayOfMonth);
  const [toDate, setToDate] = useState<string>(todayStr);

  const { data: statement, isLoading, refetch } = useLedgerStatement(
    selectedAccountId || null,
    fromDate,
    toDate
  );

  const setPreset = (preset: 'this_month' | 'last_month' | 'fy') => {
    const now = new Date();
    if (preset === 'this_month') {
      setFromDate(new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]);
      setToDate(now.toISOString().split('T')[0]);
    } else if (preset === 'last_month') {
      const firstLast = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastLast = new Date(now.getFullYear(), now.getMonth(), 0);
      setFromDate(firstLast.toISOString().split('T')[0]);
      setToDate(lastLast.toISOString().split('T')[0]);
    } else if (preset === 'fy') {
      // Indian FY starts April 1
      const fyYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
      setFromDate(`${fyYear}-04-01`);
      setToDate(now.toISOString().split('T')[0]);
    }
  };

  const handleExportCSV = () => {
    if (!statement || !statement.entries) return;

    const headers = ['Date', 'Voucher Type', 'Voucher Number', 'Narration', 'Debit (INR)', 'Credit (INR)', 'Running Balance (INR)'];
    const rows = statement.entries.map((e) => [
      e.entry_date,
      e.voucher_type,
      e.entry_number,
      `"${(e.narration || '').replace(/"/g, '""')}"`,
      e.debit_amount.toFixed(2),
      e.credit_amount.toFixed(2),
      e.running_balance.toFixed(2),
    ]);

    const csvContent = [
      `Ledger Statement: ${statement.account.name} [${statement.account.code}]`,
      `Period: ${statement.from_date} to ${statement.to_date}`,
      `Opening Balance: ${statement.opening_balance.toFixed(2)}`,
      `Closing Balance: ${statement.closing_balance.toFixed(2)}`,
      '',
      headers.join(','),
      ...rows.map((r) => r.join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Ledger_${statement.account.code}_${statement.from_date}_to_${statement.to_date}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getVoucherBadgeClass = (type: string) => {
    switch (type.toLowerCase()) {
      case 'sales': return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'purchase': return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'receipt': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'payment': return 'bg-rose-100 text-rose-800 border-rose-300';
      case 'contra': return 'bg-teal-100 text-teal-800 border-teal-300';
      default: return 'bg-purple-100 text-purple-800 border-purple-300';
    }
  };

  return (
    <div className="space-y-4">
      {/* Control Bar: Account Selector, Date Range, Presets, Actions */}
      <Card className="border shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            {/* Account Selector */}
            <div className="flex-1 min-w-0 w-full lg:min-w-[280px]">
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Select Ledger Account
              </label>
              <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Select Account..." />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {leafAccounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id} className="text-xs">
                      <span className="font-mono text-muted-foreground mr-2">[{acc.code}]</span>
                      <span className="font-semibold">{acc.name}</span>
                      <span className="text-[11px] text-muted-foreground ml-2">({acc.classification})</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Date Range & Presets */}
            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">From</label>
                  <Input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="h-9 text-xs w-full sm:w-36"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground block mb-1">To</label>
                  <Input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="h-9 text-xs w-full sm:w-36"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-end gap-1 pt-1 sm:pt-5">
                <Button variant="outline" size="sm" onClick={() => setPreset('this_month')} className="h-9 text-xs">
                  This Month
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPreset('last_month')} className="h-9 text-xs">
                  Last Month
                </Button>
                <Button variant="outline" size="sm" onClick={() => setPreset('fy')} className="h-9 text-xs">
                  Current FY
                </Button>
              </div>
            </div>

            {/* Actions: Refresh, CSV, Print */}
            <div className="flex flex-wrap items-end gap-2 pt-1 lg:pt-0">
              <Button variant="ghost" size="sm" onClick={() => refetch()} className="h-9 w-9 p-0">
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportCSV}
                disabled={!statement || statement.entries.length === 0}
                className="h-9 text-xs gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                disabled={!statement}
                className="h-9 text-xs gap-1.5"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Statement
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPI Cards: Opening Balance, Debits, Credits, Closing Balance */}
      {statement && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="border bg-card shadow-sm">
            <CardHeader className="p-3 pb-1">
              <p className="text-xs text-muted-foreground font-medium flex items-center justify-between">
                <span>Opening Balance</span>
                <Scale className="h-3.5 w-3.5 text-muted-foreground" />
              </p>
            </CardHeader>
            <CardContent className="p-3 pt-0">
              <div className="text-lg font-bold font-mono">
                {formatCurrency(Math.abs(statement.opening_balance))}
              </div>
              <Badge variant="outline" className="text-[10px] mt-1 font-mono">
                {statement.opening_balance >= 0 ? `${statement.account.normal_balance.toUpperCase()} (Favorable)` : 'UNFAVORABLE'}
              </Badge>
            </CardContent>
          </Card>

          <Card className="border bg-card shadow-sm">
            <CardHeader className="p-3 pb-1">
              <p className="text-xs text-muted-foreground font-medium flex items-center justify-between">
                <span>Total Debits (Dr)</span>
                <ArrowDownLeft className="h-3.5 w-3.5 text-blue-600" />
              </p>
            </CardHeader>
            <CardContent className="p-3 pt-0">
              <div className="text-lg font-bold font-mono text-blue-600">
                {formatCurrency(statement.total_debit)}
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">Total inward / debited in period</p>
            </CardContent>
          </Card>

          <Card className="border bg-card shadow-sm">
            <CardHeader className="p-3 pb-1">
              <p className="text-xs text-muted-foreground font-medium flex items-center justify-between">
                <span>Total Credits (Cr)</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-rose-600" />
              </p>
            </CardHeader>
            <CardContent className="p-3 pt-0">
              <div className="text-lg font-bold font-mono text-rose-600">
                {formatCurrency(statement.total_credit)}
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">Total outward / credited in period</p>
            </CardContent>
          </Card>

          <Card className="border bg-primary/5 border-primary/20 shadow-sm">
            <CardHeader className="p-3 pb-1">
              <p className="text-xs font-semibold text-primary flex items-center justify-between">
                <span>Closing Balance</span>
                <BookOpen className="h-3.5 w-3.5 text-primary" />
              </p>
            </CardHeader>
            <CardContent className="p-3 pt-0">
              <div className="text-lg font-bold font-mono text-primary">
                {formatCurrency(Math.abs(statement.closing_balance))}
              </div>
              <Badge className="bg-primary text-primary-foreground text-[10px] mt-1 font-mono">
                {statement.closing_balance >= 0 ? `${statement.account.normal_balance.toUpperCase()} BAL` : 'INVERTED BAL'}
              </Badge>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Transactions Table */}
      <Card className="border shadow-sm">
        <CardHeader className="p-4 border-b flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <span>Ledger Transactions Extract</span>
              {statement && (
                <Badge variant="secondary" className="font-mono text-xs">
                  {statement.entries.length} Entries
                </Badge>
              )}
            </CardTitle>
            {statement && (
              <p className="text-xs text-muted-foreground mt-0.5">
                Account: <span className="font-semibold text-foreground">{statement.account.name}</span> ({statement.account.classification}) | Normal: {statement.account.normal_balance}
              </p>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="w-24 text-xs font-bold">Date</TableHead>
                  <TableHead className="w-24 text-xs font-bold">Type</TableHead>
                  <TableHead className="w-36 text-xs font-bold">Voucher No.</TableHead>
                  <TableHead className="text-xs font-bold">Particulars / Narration</TableHead>
                  <TableHead className="w-32 text-right text-xs font-bold text-blue-600">Debit (₹)</TableHead>
                  <TableHead className="w-32 text-right text-xs font-bold text-rose-600">Credit (₹)</TableHead>
                  <TableHead className="w-36 text-right text-xs font-bold">Running Balance (₹)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* Opening Balance Line */}
                {statement && (
                  <TableRow className="bg-muted/20 font-semibold italic">
                    <TableCell className="text-xs font-mono">{statement.from_date}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px]">OPENING</Badge>
                    </TableCell>
                    <TableCell className="text-xs font-mono">-</TableCell>
                    <TableCell className="text-xs text-muted-foreground">Opening Balance b/f</TableCell>
                    <TableCell className="text-right text-xs font-mono">-</TableCell>
                    <TableCell className="text-right text-xs font-mono">-</TableCell>
                    <TableCell className="text-right text-xs font-mono font-bold">
                      {formatCurrency(statement.opening_balance)}
                    </TableCell>
                  </TableRow>
                )}

                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center text-muted-foreground text-sm">
                      Loading ledger transactions...
                    </TableCell>
                  </TableRow>
                ) : !statement || statement.entries.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center text-muted-foreground text-sm">
                      No journal entries found for this ledger in the selected date range.
                    </TableCell>
                  </TableRow>
                ) : (
                  statement.entries.map((entry) => (
                    <TableRow key={entry.entry_id} className="hover:bg-muted/40 transition-colors">
                      <TableCell className="text-xs font-mono">{entry.entry_date}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-[10px] font-mono ${getVoucherBadgeClass(entry.voucher_type)}`}>
                          {entry.voucher_type.toUpperCase()}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs font-mono font-medium">{entry.entry_number}</TableCell>
                      <TableCell className="text-xs text-foreground/90 max-w-md truncate">
                        {entry.narration || <span className="text-muted-foreground italic">No narration</span>}
                      </TableCell>
                      <TableCell className="text-right text-xs font-mono text-blue-600">
                        {entry.debit_amount > 0 ? formatCurrency(entry.debit_amount) : '-'}
                      </TableCell>
                      <TableCell className="text-right text-xs font-mono text-rose-600">
                        {entry.credit_amount > 0 ? formatCurrency(entry.credit_amount) : '-'}
                      </TableCell>
                      <TableCell className="text-right text-xs font-mono font-semibold">
                        {formatCurrency(entry.running_balance)}
                      </TableCell>
                    </TableRow>
                  ))
                )}

                {/* Closing Balance Line */}
                {statement && statement.entries.length > 0 && (
                  <TableRow className="bg-primary/5 font-bold border-t-2">
                    <TableCell className="text-xs font-mono">{statement.to_date}</TableCell>
                    <TableCell>
                      <Badge className="text-[10px] bg-primary text-primary-foreground">CLOSING</Badge>
                    </TableCell>
                    <TableCell className="text-xs font-mono">-</TableCell>
                    <TableCell className="text-xs">Closing Balance c/d</TableCell>
                    <TableCell className="text-right text-xs font-mono text-blue-600">
                      {formatCurrency(statement.total_debit)}
                    </TableCell>
                    <TableCell className="text-right text-xs font-mono text-rose-600">
                      {formatCurrency(statement.total_credit)}
                    </TableCell>
                    <TableCell className="text-right text-xs font-mono text-primary font-bold">
                      {formatCurrency(statement.closing_balance)}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
