import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  FileText, 
  Scale, 
  Clock, 
  Building2, 
  Plus, 
  Download, 
  Printer, 
  CheckCircle2, 
  AlertTriangle, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  RefreshCw, 
  Check, 
  BookOpen 
} from 'lucide-react';
import { 
  useScheduleIIIPnL, 
  useScheduleIIIBalanceSheet, 
  useAgingAnalysis, 
  useBankReconciliationStatement, 
  useReconcileBankTransaction 
} from '@/hooks/useGeneralLedger';
import { useBankAccounts } from '@/hooks/useBankAccounts';
import { AccountingVoucherDialog } from '@/components/finance/AccountingVoucherDialog';
import { LedgerStatementView } from '@/components/finance/LedgerStatementView';

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount || 0);
};

export default function FinancialStatements() {
  const [activeTab, setActiveTab] = useState<'pnl' | 'balance-sheet' | 'aging' | 'brs' | 'ledger'>('pnl');
  const [isVoucherDialogOpen, setIsVoucherDialogOpen] = useState(false);

  // P&L State
  const now = new Date();
  const currentYear = now.getFullYear();
  const fyStart = now.getMonth() >= 3 ? `${currentYear}-04-01` : `${currentYear - 1}-04-01`;
  const todayStr = now.toISOString().split('T')[0];

  const [pnlFromDate, setPnlFromDate] = useState<string>(fyStart);
  const [pnlToDate, setPnlToDate] = useState<string>(todayStr);

  const { data: pnl, isLoading: pnlLoading, refetch: refetchPnL } = useScheduleIIIPnL(pnlFromDate, pnlToDate);

  // Balance Sheet State
  const [bsAsOfDate, setBsAsOfDate] = useState<string>(todayStr);
  const { data: balanceSheet, isLoading: bsLoading, refetch: refetchBS } = useScheduleIIIBalanceSheet(bsAsOfDate);

  // Aging Analysis State
  const [agingType, setAgingType] = useState<'receivables' | 'payables'>('receivables');
  const [agingAsOfDate, setAgingAsOfDate] = useState<string>(todayStr);
  const { data: aging, isLoading: agingLoading, refetch: refetchAging } = useAgingAnalysis(agingType, agingAsOfDate);

  // BRS State
  const { data: bankAccounts = [] } = useBankAccounts();
  const [selectedBankId, setSelectedBankId] = useState<string>('');
  const [brsAsOfDate, setBrsAsOfDate] = useState<string>(todayStr);

  // Set default bank account if available
  React.useEffect(() => {
    if (!selectedBankId && bankAccounts.length > 0) {
      setSelectedBankId(bankAccounts[0].id);
    }
  }, [bankAccounts, selectedBankId]);

  const { data: brs, isLoading: brsLoading, refetch: refetchBRS } = useBankReconciliationStatement(
    selectedBankId || null,
    brsAsOfDate
  );
  const reconcileMutation = useReconcileBankTransaction();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Scale className="h-6 w-6 text-primary" />
            <span>Statutory Financial Statements & Reports</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Companies Act Schedule III Compliance • Profit & Loss • Balance Sheet • AP/AR Aging • Bank Reconciliation
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => setIsVoucherDialogOpen(true)}
            className="gap-1.5 bg-primary text-primary-foreground font-semibold shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Record Voucher (F4-F7)
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="gap-1.5"
          >
            <Printer className="h-4 w-4" />
            Print
          </Button>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={(val: any) => setActiveTab(val)} className="space-y-4">
        <TabsList className="flex overflow-x-auto justify-start flex-nowrap h-auto md:grid md:grid-cols-5 p-1 bg-muted/60 w-full">
          <TabsTrigger value="pnl" className="py-2 text-xs font-semibold gap-1.5 whitespace-nowrap shrink-0">
            <TrendingUp className="h-4 w-4 text-emerald-600" />
            Profit & Loss (P&L)
          </TabsTrigger>
          <TabsTrigger value="balance-sheet" className="py-2 text-xs font-semibold gap-1.5 whitespace-nowrap shrink-0">
            <Scale className="h-4 w-4 text-blue-600" />
            Balance Sheet
          </TabsTrigger>
          <TabsTrigger value="aging" className="py-2 text-xs font-semibold gap-1.5 whitespace-nowrap shrink-0">
            <Clock className="h-4 w-4 text-amber-600" />
            Aging Analysis (AP/AR)
          </TabsTrigger>
          <TabsTrigger value="brs" className="py-2 text-xs font-semibold gap-1.5 whitespace-nowrap shrink-0">
            <Building2 className="h-4 w-4 text-purple-600" />
            Bank Reconciliation
          </TabsTrigger>
          <TabsTrigger value="ledger" className="py-2 text-xs font-semibold gap-1.5 whitespace-nowrap shrink-0">
            <BookOpen className="h-4 w-4 text-teal-600" />
            Ledger Account View
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: PROFIT & LOSS */}
        <TabsContent value="pnl" className="space-y-4">
          {/* Controls */}
          <Card className="border shadow-sm">
            <CardContent className="p-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 sm:gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
                <span className="text-xs font-semibold text-muted-foreground">Reporting Period:</span>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
                  <Input
                    type="date"
                    value={pnlFromDate}
                    onChange={(e) => setPnlFromDate(e.target.value)}
                    className="h-10 sm:h-8 text-xs w-full sm:w-36"
                  />
                  <span className="text-xs text-muted-foreground hidden sm:inline">to</span>
                  <Input
                    type="date"
                    value={pnlToDate}
                    onChange={(e) => setPnlToDate(e.target.value)}
                    className="h-10 sm:h-8 text-xs w-full sm:w-36"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => refetchPnL()} className="h-10 w-10 sm:h-8 sm:w-8 p-0">
                  <RefreshCw className={`h-4 w-4 ${pnlLoading ? 'animate-spin' : ''}`} />
                </Button>
                <Badge variant="outline" className="font-mono text-xs">
                  Schedule III Part II
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* P&L KPI Cards */}
          {pnl && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Card className="border bg-card shadow-sm">
                <CardHeader className="p-3 pb-1">
                  <p className="text-xs text-muted-foreground font-medium">Revenue from Operations</p>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <div className="text-lg font-bold font-mono text-emerald-600">
                    {formatCurrency(pnl.revenue.total)}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">Total recognized sales</p>
                </CardContent>
              </Card>

              <Card className="border bg-card shadow-sm">
                <CardHeader className="p-3 pb-1">
                  <p className="text-xs text-muted-foreground font-medium">Cost of Goods Sold (COGS)</p>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <div className="text-lg font-bold font-mono text-rose-600">
                    {formatCurrency(pnl.cogs.total)}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">Direct materials & procurement</p>
                </CardContent>
              </Card>

              <Card className="border bg-card shadow-sm">
                <CardHeader className="p-3 pb-1">
                  <p className="text-xs text-muted-foreground font-medium">Gross Profit</p>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <div className="text-lg font-bold font-mono text-blue-600">
                    {formatCurrency(pnl.gross_profit)}
                  </div>
                  <Badge variant="outline" className="text-[10px] mt-1 font-mono">
                    Margin: {pnl.gross_margin_pct}%
                  </Badge>
                </CardContent>
              </Card>

              <Card className="border bg-primary/5 border-primary/20 shadow-sm">
                <CardHeader className="p-3 pb-1">
                  <p className="text-xs font-semibold text-primary">Net Profit / (Loss)</p>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <div className={`text-lg font-bold font-mono ${pnl.net_profit >= 0 ? 'text-primary' : 'text-destructive'}`}>
                    {formatCurrency(pnl.net_profit)}
                  </div>
                  <Badge className={`text-[10px] mt-1 font-mono ${pnl.net_profit >= 0 ? 'bg-primary text-primary-foreground' : 'bg-destructive text-destructive-foreground'}`}>
                    Net Margin: {pnl.net_margin_pct}%
                  </Badge>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Schedule III P&L Statement Detailed Table */}
          <Card className="border shadow-sm">
            <CardHeader className="p-4 border-b">
              <CardTitle className="text-base font-bold flex items-center justify-between">
                <span>Statement of Profit and Loss (Schedule III)</span>
                <span className="text-xs font-normal text-muted-foreground">Amounts in INR (₹)</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-16 text-xs font-bold">Item</TableHead>
                    <TableHead className="text-xs font-bold">Particulars</TableHead>
                    <TableHead className="w-32 text-xs font-bold">Note / Code</TableHead>
                    <TableHead className="w-40 text-right text-xs font-bold">Amount (₹)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* I. Revenue */}
                  <TableRow className="bg-muted/20 font-bold">
                    <TableCell>I</TableCell>
                    <TableCell colSpan={2}>Revenue From Operations</TableCell>
                    <TableCell className="text-right font-mono">{formatCurrency(pnl?.revenue.total || 0)}</TableCell>
                  </TableRow>
                  {pnl?.revenue.accounts.map((acc) => (
                    <TableRow key={acc.id} className="hover:bg-muted/30 text-xs">
                      <TableCell></TableCell>
                      <TableCell className="pl-6">{acc.name} ({acc.classification})</TableCell>
                      <TableCell className="font-mono text-muted-foreground">[{acc.code}]</TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(acc.amount)}</TableCell>
                    </TableRow>
                  ))}

                  {/* II. COGS */}
                  <TableRow className="bg-muted/20 font-bold">
                    <TableCell>II</TableCell>
                    <TableCell colSpan={2}>Cost of Materials & Direct Expenses</TableCell>
                    <TableCell className="text-right font-mono">{formatCurrency(pnl?.cogs.total || 0)}</TableCell>
                  </TableRow>
                  {pnl?.cogs.accounts.map((acc) => (
                    <TableRow key={acc.id} className="hover:bg-muted/30 text-xs">
                      <TableCell></TableCell>
                      <TableCell className="pl-6">{acc.name} ({acc.classification})</TableCell>
                      <TableCell className="font-mono text-muted-foreground">[{acc.code}]</TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(acc.amount)}</TableCell>
                    </TableRow>
                  ))}

                  {/* III. Gross Profit */}
                  <TableRow className="bg-blue-50/50 font-bold border-y-2">
                    <TableCell>III</TableCell>
                    <TableCell colSpan={2}>Gross Profit (I - II)</TableCell>
                    <TableCell className="text-right font-mono text-blue-700">{formatCurrency(pnl?.gross_profit || 0)}</TableCell>
                  </TableRow>

                  {/* IV. Operating Expenses */}
                  <TableRow className="bg-muted/20 font-bold">
                    <TableCell>IV</TableCell>
                    <TableCell colSpan={2}>Indirect Operational & Administrative Overheads</TableCell>
                    <TableCell className="text-right font-mono">{formatCurrency(pnl?.operating_expenses.total || 0)}</TableCell>
                  </TableRow>
                  {pnl?.operating_expenses.accounts.map((acc) => (
                    <TableRow key={acc.id} className="hover:bg-muted/30 text-xs">
                      <TableCell></TableCell>
                      <TableCell className="pl-6">{acc.name} ({acc.classification})</TableCell>
                      <TableCell className="font-mono text-muted-foreground">[{acc.code}]</TableCell>
                      <TableCell className="text-right font-mono">{formatCurrency(acc.amount)}</TableCell>
                    </TableRow>
                  ))}

                  {/* V. Net Profit */}
                  <TableRow className="bg-primary/10 font-bold text-base border-t-2">
                    <TableCell>V</TableCell>
                    <TableCell colSpan={2}>Net Profit / (Loss) for the Period (III - IV)</TableCell>
                    <TableCell className="text-right font-mono text-primary font-bold">
                      {formatCurrency(pnl?.net_profit || 0)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: BALANCE SHEET */}
        <TabsContent value="balance-sheet" className="space-y-4">
          {/* Controls & Luca Pacioli Status Banner */}
          <Card className="border shadow-sm">
            <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-muted-foreground">Statement As Of Date:</span>
                <Input
                  type="date"
                  value={bsAsOfDate}
                  onChange={(e) => setBsAsOfDate(e.target.value)}
                  className="h-8 text-xs w-36"
                />
              </div>

              {balanceSheet && (
                <div className="flex items-center gap-2">
                  {balanceSheet.is_balanced ? (
                    <Badge variant="outline" className="border-emerald-500 bg-emerald-50 text-emerald-700 gap-1.5 py-1 px-3 text-xs">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Luca Pacioli Validated: Assets = Liabilities + Equity (Variance: ₹0.00)
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="border-rose-500 bg-rose-50 text-rose-700 gap-1.5 py-1 px-3 text-xs">
                      <AlertTriangle className="h-4 w-4 text-rose-600" />
                      Unbalanced Variance: {formatCurrency(balanceSheet.variance)}
                    </Badge>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => refetchBS()} className="h-10 w-10 sm:h-8 sm:w-8 p-0">
                    <RefreshCw className={`h-4 w-4 ${bsLoading ? 'animate-spin' : ''}`} />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 2-Column Schedule III Layout */}
          {balanceSheet && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Left Column: EQUITY AND LIABILITIES */}
              <Card className="border shadow-sm">
                <CardHeader className="p-4 border-b bg-muted/40">
                  <CardTitle className="text-sm font-bold flex items-center justify-between">
                    <span>I. EQUITY AND LIABILITIES</span>
                    <span className="font-mono text-primary font-bold">
                      {formatCurrency(balanceSheet.equity_and_liabilities.total)}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableBody>
                      {/* 1. Shareholders Funds */}
                      <TableRow className="bg-muted/20 font-semibold text-xs">
                        <TableCell colSpan={2}>1. Shareholders' Funds & Capital</TableCell>
                        <TableCell className="text-right font-mono">
                          {formatCurrency(balanceSheet.equity_and_liabilities.shareholders_funds.total)}
                        </TableCell>
                      </TableRow>
                      {balanceSheet.equity_and_liabilities.shareholders_funds.capital_accounts.map((acc) => (
                        <TableRow key={acc.id} className="text-xs">
                          <TableCell className="pl-6">{acc.name}</TableCell>
                          <TableCell className="font-mono text-muted-foreground">[{acc.code}]</TableCell>
                          <TableCell className="text-right font-mono">{formatCurrency(acc.balance)}</TableCell>
                        </TableRow>
                      ))}
                      <TableRow className="text-xs">
                        <TableCell className="pl-6">Retained Earnings / Reserves</TableCell>
                        <TableCell className="font-mono text-muted-foreground">[3100]</TableCell>
                        <TableCell className="text-right font-mono">
                          {formatCurrency(balanceSheet.equity_and_liabilities.shareholders_funds.retained_earnings)}
                        </TableCell>
                      </TableRow>
                      <TableRow className="text-xs">
                        <TableCell className="pl-6 font-medium text-primary">Profit & Loss for the Period</TableCell>
                        <TableCell className="font-mono text-muted-foreground">Dynamic</TableCell>
                        <TableCell className="text-right font-mono font-medium text-primary">
                          {formatCurrency(balanceSheet.equity_and_liabilities.shareholders_funds.current_period_pnl)}
                        </TableCell>
                      </TableRow>

                      {/* 2. Non-Current Liabilities */}
                      <TableRow className="bg-muted/20 font-semibold text-xs">
                        <TableCell colSpan={2}>2. Non-Current Liabilities (Loans & Borrowings)</TableCell>
                        <TableCell className="text-right font-mono">
                          {formatCurrency(balanceSheet.equity_and_liabilities.non_current_liabilities.total)}
                        </TableCell>
                      </TableRow>
                      {balanceSheet.equity_and_liabilities.non_current_liabilities.accounts.map((acc) => (
                        <TableRow key={acc.id} className="text-xs">
                          <TableCell className="pl-6">{acc.name}</TableCell>
                          <TableCell className="font-mono text-muted-foreground">[{acc.code}]</TableCell>
                          <TableCell className="text-right font-mono">{formatCurrency(acc.balance)}</TableCell>
                        </TableRow>
                      ))}

                      {/* 3. Current Liabilities */}
                      <TableRow className="bg-muted/20 font-semibold text-xs">
                        <TableCell colSpan={2}>3. Current Liabilities (Trade Payables & Taxes)</TableCell>
                        <TableCell className="text-right font-mono">
                          {formatCurrency(balanceSheet.equity_and_liabilities.current_liabilities.total)}
                        </TableCell>
                      </TableRow>
                      {balanceSheet.equity_and_liabilities.current_liabilities.accounts.map((acc) => (
                        <TableRow key={acc.id} className="text-xs">
                          <TableCell className="pl-6">{acc.name}</TableCell>
                          <TableCell className="font-mono text-muted-foreground">[{acc.code}]</TableCell>
                          <TableCell className="text-right font-mono">{formatCurrency(acc.balance)}</TableCell>
                        </TableRow>
                      ))}

                      {/* Total Liabilities & Equity */}
                      <TableRow className="bg-primary/5 font-bold text-sm border-t-2">
                        <TableCell colSpan={2}>TOTAL EQUITY AND LIABILITIES</TableCell>
                        <TableCell className="text-right font-mono font-bold text-primary">
                          {formatCurrency(balanceSheet.equity_and_liabilities.total)}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              {/* Right Column: ASSETS */}
              <Card className="border shadow-sm">
                <CardHeader className="p-4 border-b bg-muted/40">
                  <CardTitle className="text-sm font-bold flex items-center justify-between">
                    <span>II. ASSETS</span>
                    <span className="font-mono text-emerald-600 font-bold">
                      {formatCurrency(balanceSheet.assets.total)}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableBody>
                      {/* 1. Non-Current Assets */}
                      <TableRow className="bg-muted/20 font-semibold text-xs">
                        <TableCell colSpan={2}>1. Non-Current Assets (Fixed Assets)</TableCell>
                        <TableCell className="text-right font-mono">
                          {formatCurrency(balanceSheet.assets.non_current_assets.total)}
                        </TableCell>
                      </TableRow>
                      {balanceSheet.assets.non_current_assets.fixed_assets.map((acc) => (
                        <TableRow key={acc.id} className="text-xs">
                          <TableCell className="pl-6">{acc.name}</TableCell>
                          <TableCell className="font-mono text-muted-foreground">[{acc.code}]</TableCell>
                          <TableCell className="text-right font-mono">{formatCurrency(acc.balance)}</TableCell>
                        </TableRow>
                      ))}

                      {/* 2. Current Assets */}
                      <TableRow className="bg-muted/20 font-semibold text-xs">
                        <TableCell colSpan={2}>2. Current Assets (Cash, Bank, Debtors, Stock)</TableCell>
                        <TableCell className="text-right font-mono">
                          {formatCurrency(balanceSheet.assets.current_assets.total)}
                        </TableCell>
                      </TableRow>
                      {balanceSheet.assets.current_assets.accounts.map((acc) => (
                        <TableRow key={acc.id} className="text-xs">
                          <TableCell className="pl-6">{acc.name}</TableCell>
                          <TableCell className="font-mono text-muted-foreground">[{acc.code}]</TableCell>
                          <TableCell className="text-right font-mono">{formatCurrency(acc.balance)}</TableCell>
                        </TableRow>
                      ))}

                      {/* Total Assets */}
                      <TableRow className="bg-emerald-50/60 font-bold text-sm border-t-2">
                        <TableCell colSpan={2}>TOTAL ASSETS</TableCell>
                        <TableCell className="text-right font-mono font-bold text-emerald-700">
                          {formatCurrency(balanceSheet.assets.total)}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* TAB 3: AGING ANALYSIS (AP/AR) */}
        <TabsContent value="aging" className="space-y-4">
          {/* Controls: Receivables vs Payables */}
          <Card className="border shadow-sm">
            <CardContent className="p-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 sm:gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
                <div className="flex flex-col sm:flex-row rounded-md shadow-sm border p-0.5 bg-muted/40 w-full sm:w-auto">
                  <Button
                    type="button"
                    size="sm"
                    variant={agingType === 'receivables' ? 'default' : 'ghost'}
                    onClick={() => setAgingType('receivables')}
                    className="h-10 sm:h-8 text-xs font-semibold flex-1 sm:flex-initial"
                  >
                    Sundry Debtors (Receivables)
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={agingType === 'payables' ? 'default' : 'ghost'}
                    onClick={() => setAgingType('payables')}
                    className="h-10 sm:h-8 text-xs font-semibold flex-1 sm:flex-initial"
                  >
                    Sundry Creditors (Payables)
                  </Button>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
                  <span className="text-xs text-muted-foreground font-medium">As of:</span>
                  <Input
                    type="date"
                    value={agingAsOfDate}
                    onChange={(e) => setAgingAsOfDate(e.target.value)}
                    className="h-10 sm:h-8 text-xs w-full sm:w-36"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => refetchAging()} className="h-10 w-10 sm:h-8 sm:w-8 p-0">
                  <RefreshCw className={`h-4 w-4 ${agingLoading ? 'animate-spin' : ''}`} />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Aging Bucket KPI Cards */}
          {aging && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <Card className="border bg-card shadow-sm">
                <CardHeader className="p-3 pb-1">
                  <p className="text-xs text-muted-foreground font-medium">Total Outstanding</p>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <div className="text-lg font-bold font-mono">
                    {formatCurrency(aging.summary.total_outstanding)}
                  </div>
                  <Badge variant="outline" className="text-[10px] mt-1">
                    {aging.entities.length} Accounts
                  </Badge>
                </CardContent>
              </Card>

              <Card className="border bg-emerald-50/50 border-emerald-200 shadow-sm">
                <CardHeader className="p-3 pb-1">
                  <p className="text-xs font-medium text-emerald-800">0–30 Days (Current)</p>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <div className="text-lg font-bold font-mono text-emerald-700">
                    {formatCurrency(aging.summary.bucket_0_30)}
                  </div>
                  <p className="text-[10px] text-emerald-600 mt-1">Normal credit window</p>
                </CardContent>
              </Card>

              <Card className="border bg-blue-50/50 border-blue-200 shadow-sm">
                <CardHeader className="p-3 pb-1">
                  <p className="text-xs font-medium text-blue-800">31–60 Days</p>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <div className="text-lg font-bold font-mono text-blue-700">
                    {formatCurrency(aging.summary.bucket_31_60)}
                  </div>
                  <p className="text-[10px] text-blue-600 mt-1">Due for follow-up</p>
                </CardContent>
              </Card>

              <Card className="border bg-amber-50/50 border-amber-200 shadow-sm">
                <CardHeader className="p-3 pb-1">
                  <p className="text-xs font-medium text-amber-800">61–90 Days</p>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <div className="text-lg font-bold font-mono text-amber-700">
                    {formatCurrency(aging.summary.bucket_61_90)}
                  </div>
                  <p className="text-[10px] text-amber-600 mt-1">Delayed aging</p>
                </CardContent>
              </Card>

              <Card className="border bg-rose-50/50 border-rose-200 shadow-sm">
                <CardHeader className="p-3 pb-1">
                  <p className="text-xs font-medium text-rose-800">&gt; 90 Days (Overdue)</p>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <div className="text-lg font-bold font-mono text-rose-700">
                    {formatCurrency(aging.summary.bucket_90_plus)}
                  </div>
                  <p className="text-[10px] text-rose-600 mt-1">Critical collection risk</p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Aging Drilldown Table */}
          <Card className="border shadow-sm">
            <CardHeader className="p-4 border-b">
              <CardTitle className="text-base font-bold flex items-center justify-between">
                <span>{agingType === 'receivables' ? 'Customer Receivables (Debtors) Aging Schedule' : 'Supplier Payables (Creditors) Aging Schedule'}</span>
                <span className="text-xs font-normal text-muted-foreground">Amounts in INR (₹)</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="text-xs font-bold">Party / Entity Name</TableHead>
                    <TableHead className="w-28 text-xs font-bold">Phone</TableHead>
                    <TableHead className="w-20 text-center text-xs font-bold">Invoices</TableHead>
                    <TableHead className="w-28 text-right text-xs font-bold text-emerald-700">0–30 Days</TableHead>
                    <TableHead className="w-28 text-right text-xs font-bold text-blue-700">31–60 Days</TableHead>
                    <TableHead className="w-28 text-right text-xs font-bold text-amber-700">61–90 Days</TableHead>
                    <TableHead className="w-28 text-right text-xs font-bold text-rose-700">&gt; 90 Days</TableHead>
                    <TableHead className="w-32 text-right text-xs font-bold">Total Due (₹)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {agingLoading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="h-28 text-center text-sm text-muted-foreground">
                        Calculating aging buckets...
                      </TableCell>
                    </TableRow>
                  ) : !aging || aging.entities.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="h-28 text-center text-sm text-muted-foreground">
                        No outstanding balances found for this schedule.
                      </TableCell>
                    </TableRow>
                  ) : (
                    aging.entities.map((ent) => (
                      <TableRow key={ent.entity_id || ent.entity_name} className="hover:bg-muted/30 text-xs">
                        <TableCell className="font-semibold">{ent.entity_name}</TableCell>
                        <TableCell className="font-mono text-muted-foreground">{ent.phone}</TableCell>
                        <TableCell className="text-center font-mono">
                          <Badge variant="outline" className="text-[10px]">{ent.invoices_count}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono text-emerald-700">
                          {ent.bucket_0_30 > 0 ? formatCurrency(ent.bucket_0_30) : '-'}
                        </TableCell>
                        <TableCell className="text-right font-mono text-blue-700">
                          {ent.bucket_31_60 > 0 ? formatCurrency(ent.bucket_31_60) : '-'}
                        </TableCell>
                        <TableCell className="text-right font-mono text-amber-700">
                          {ent.bucket_61_90 > 0 ? formatCurrency(ent.bucket_61_90) : '-'}
                        </TableCell>
                        <TableCell className="text-right font-mono text-rose-700 font-bold">
                          {ent.bucket_90_plus > 0 ? formatCurrency(ent.bucket_90_plus) : '-'}
                        </TableCell>
                        <TableCell className="text-right font-mono font-bold">
                          {formatCurrency(ent.total_balance)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: BANK RECONCILIATION STATEMENT (BRS) */}
        <TabsContent value="brs" className="space-y-4">
          <Card className="border shadow-sm">
            <CardContent className="p-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 sm:gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
                <div className="w-full sm:w-64">
                  <Select value={selectedBankId} onValueChange={setSelectedBankId}>
                    <SelectTrigger className="h-10 sm:h-8 text-xs">
                      <SelectValue placeholder="Select Bank Account..." />
                    </SelectTrigger>
                    <SelectContent>
                      {bankAccounts.map((b) => (
                        <SelectItem key={b.id} value={b.id} className="text-xs">
                          {b.bank_name} - {b.account_name} ({b.account_number})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
                  <span className="text-xs text-muted-foreground">Statement Date:</span>
                  <Input
                    type="date"
                    value={brsAsOfDate}
                    onChange={(e) => setBrsAsOfDate(e.target.value)}
                    className="h-10 sm:h-8 text-xs w-full sm:w-36"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => refetchBRS()} className="h-10 w-10 sm:h-8 sm:w-8 p-0">
                  <RefreshCw className={`h-4 w-4 ${brsLoading ? 'animate-spin' : ''}`} />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* BRS Formula Breakdown Cards */}
          {brs && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <Card className="border bg-card shadow-sm">
                <CardHeader className="p-3 pb-1">
                  <p className="text-xs text-muted-foreground font-medium">Balance as per Company Books</p>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <div className="text-lg font-bold font-mono">
                    {formatCurrency(brs.book_balance)}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">General Ledger balance</p>
                </CardContent>
              </Card>

              <Card className="border bg-blue-50/50 border-blue-200 shadow-sm">
                <CardHeader className="p-3 pb-1">
                  <p className="text-xs font-medium text-blue-800">(+) Cheques Issued / In-Transit</p>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <div className="text-lg font-bold font-mono text-blue-700">
                    {formatCurrency(brs.unreconciled_withdrawals)}
                  </div>
                  <p className="text-[10px] text-blue-600 mt-1">Payments not yet cleared</p>
                </CardContent>
              </Card>

              <Card className="border bg-amber-50/50 border-amber-200 shadow-sm">
                <CardHeader className="p-3 pb-1">
                  <p className="text-xs font-medium text-amber-800">(-) Cheques Deposited / In-Transit</p>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <div className="text-lg font-bold font-mono text-amber-700">
                    {formatCurrency(brs.unreconciled_deposits)}
                  </div>
                  <p className="text-[10px] text-amber-600 mt-1">Receipts not yet credited</p>
                </CardContent>
              </Card>

              <Card className="border bg-primary/10 border-primary/30 shadow-sm">
                <CardHeader className="p-3 pb-1">
                  <p className="text-xs font-semibold text-primary">(=) Estimated Bank Balance</p>
                </CardHeader>
                <CardContent className="p-3 pt-0">
                  <div className="text-lg font-bold font-mono text-primary">
                    {formatCurrency(brs.estimated_statement_balance)}
                  </div>
                  <p className="text-[10px] text-primary/80 mt-1">Reconciled bank statement figure</p>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Transactions List with 1-click Reconcile */}
          <Card className="border shadow-sm">
            <CardHeader className="p-4 border-b">
              <CardTitle className="text-base font-bold flex items-center justify-between">
                <span>Bank Transactions Clearance Queue</span>
                {brs && (
                  <Badge variant="outline" className="text-xs font-mono">
                    {brs.transactions.length} Total • {brs.transactions.filter(t => !t.is_reconciled).length} Uncleared
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-24 text-xs font-bold">Date</TableHead>
                    <TableHead className="w-20 text-xs font-bold">Type</TableHead>
                    <TableHead className="w-28 text-xs font-bold">Method</TableHead>
                    <TableHead className="text-xs font-bold">Reference / Description</TableHead>
                    <TableHead className="w-32 text-right text-xs font-bold">Amount (₹)</TableHead>
                    <TableHead className="w-36 text-center text-xs font-bold">Status</TableHead>
                    <TableHead className="w-28 text-center text-xs font-bold">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {brsLoading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-28 text-center text-sm text-muted-foreground">
                        Loading bank transactions...
                      </TableCell>
                    </TableRow>
                  ) : !brs || brs.transactions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-28 text-center text-sm text-muted-foreground">
                        No transactions recorded for this bank account.
                      </TableCell>
                    </TableRow>
                  ) : (
                    brs.transactions.map((tx) => (
                      <TableRow key={tx.id} className="hover:bg-muted/30 text-xs">
                        <TableCell className="font-mono">{tx.date}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={tx.type === 'Receipt' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}>
                            {tx.type}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-muted-foreground">{tx.payment_method}</TableCell>
                        <TableCell>
                          <div className="font-medium">{tx.transaction_reference || tx.cheque_number || '-'}</div>
                          <div className="text-[11px] text-muted-foreground truncate max-w-sm">{tx.description}</div>
                        </TableCell>
                        <TableCell className="text-right font-mono font-bold">
                          {formatCurrency(tx.amount)}
                        </TableCell>
                        <TableCell className="text-center">
                          {tx.is_reconciled ? (
                            <Badge className="bg-emerald-100 text-emerald-800 text-[10px] gap-1">
                              <Check className="h-3 w-3" />
                              Cleared
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="border-amber-400 bg-amber-50 text-amber-700 text-[10px]">
                              Uncleared
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          {!tx.is_reconciled && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-[11px] gap-1 text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                              onClick={() => reconcileMutation.mutate({ paymentId: tx.id })}
                              disabled={reconcileMutation.isPending}
                            >
                              <Check className="h-3 w-3" />
                              Clear
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 5: INDIVIDUAL LEDGER VIEW */}
        <TabsContent value="ledger">
          <LedgerStatementView />
        </TabsContent>
      </Tabs>

      {/* Accounting Voucher Dialog Modal */}
      <AccountingVoucherDialog
        isOpen={isVoucherDialogOpen}
        onClose={() => setIsVoucherDialogOpen(false)}
      />
    </div>
  );
}
