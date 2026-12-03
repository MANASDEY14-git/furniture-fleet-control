import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Layers, Search } from 'lucide-react';
import { useBatchAnalysis, type StockBatchRow } from '@/hooks/useInventoryIntelligence';

interface BatchAnalysisTableProps {
  storeId?: string | null;
  onSelectItemId?: (itemId: string) => void;
}

const AGE_BUCKET_BADGES: Record<StockBatchRow['age_bucket'], string> = {
  Healthy: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
  Watch: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
  'Slow Moving': 'bg-orange-500/10 text-orange-600 border-orange-500/20',
  'Dead Stock': 'bg-rose-500/10 text-rose-600 border-rose-500/20',
  Critical: 'bg-red-700/10 text-red-700 border-red-700/20',
};

const SOURCE_LABELS: Record<StockBatchRow['source_type'], string> = {
  purchase: 'Purchase',
  production: 'Production',
  opening_balance: 'Opening Stock',
  adjustment: 'Adjustment',
  transfer_in: 'Transfer In',
  backfill: 'Existing Stock',
};

function formatCurrency(val: number): string {
  if (val >= 100000) return `₹${(val / 100000).toFixed(2)} L`;
  return `₹${Number(val || 0).toLocaleString('en-IN')}`;
}

export function BatchAnalysisTable({ storeId, onSelectItemId }: BatchAnalysisTableProps) {
  const [search, setSearch] = useState('');
  const [ageBucket, setAgeBucket] = useState<string>('all');
  const [includeDepleted, setIncludeDepleted] = useState(false);

  const { data: batches = [], isLoading } = useBatchAnalysis({
    storeId,
    includeDepleted,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return batches.filter((b) => {
      if (ageBucket !== 'all' && b.age_bucket !== ageBucket) return false;
      if (!q) return true;
      return (
        b.item_name.toLowerCase().includes(q) ||
        b.batch_number.toLowerCase().includes(q) ||
        (b.variant_name?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [batches, search, ageBucket]);

  const activeCount = useMemo(
    () => batches.filter((b) => b.quantity_remaining > 0).length,
    [batches]
  );

  const totalRemainingCost = useMemo(
    () => filtered.reduce((acc, b) => acc + Number(b.remaining_cost_value || 0), 0),
    [filtered]
  );

  return (
    <Card className="border shadow-sm">
      <CardHeader className="p-4 pb-3 border-b space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary" />
            <span>FIFO Batch Analysis</span>
            <Badge variant="secondary" className="text-xs font-normal">
              {activeCount} active {activeCount === 1 ? 'batch' : 'batches'}
            </Badge>
          </CardTitle>
          <span className="text-xs text-muted-foreground">
            Oldest batches are consumed first (FIFO) • Remaining Cost Value: <strong>{formatCurrency(totalRemainingCost)}</strong>
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-2.5" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product, variant, or batch #..."
              className="pl-8 h-8 text-xs"
            />
          </div>

          <Select value={ageBucket} onValueChange={setAgeBucket}>
            <SelectTrigger className="w-full sm:w-44 h-8 text-xs">
              <SelectValue placeholder="All Age Buckets" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Age Buckets</SelectItem>
              <SelectItem value="Healthy">Healthy (0-180d)</SelectItem>
              <SelectItem value="Watch">Watch (181-270d)</SelectItem>
              <SelectItem value="Slow Moving">Slow Moving (271-365d)</SelectItem>
              <SelectItem value="Dead Stock">Dead Stock (366-540d)</SelectItem>
              <SelectItem value="Critical">Critical (&gt;540d)</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex items-center gap-2">
            <Switch
              id="show-depleted-batches"
              checked={includeDepleted}
              onCheckedChange={setIncludeDepleted}
            />
            <Label htmlFor="show-depleted-batches" className="text-xs text-muted-foreground cursor-pointer">
              Show sold-out batches
            </Label>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-6 text-center text-xs text-muted-foreground">Loading batch records...</div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            No batches match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[420px]">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-xs">Batch #</TableHead>
                  <TableHead className="text-xs">Product</TableHead>
                  <TableHead className="text-xs">Source</TableHead>
                  <TableHead className="text-xs">Received Date</TableHead>
                  <TableHead className="text-xs">Age</TableHead>
                  <TableHead className="text-xs text-right">Initial</TableHead>
                  <TableHead className="text-xs text-right">Remaining</TableHead>
                  <TableHead className="text-xs text-right">Unit Cost</TableHead>
                  <TableHead className="text-xs text-right">Remaining Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((batch) => (
                  <TableRow
                    key={batch.batch_id}
                    className={onSelectItemId ? 'cursor-pointer hover:bg-muted/50' : 'hover:bg-muted/50'}
                    onClick={() => onSelectItemId?.(batch.item_id)}
                  >
                    <TableCell className="text-xs font-mono text-muted-foreground">
                      {batch.batch_number}
                    </TableCell>
                    <TableCell className="text-xs font-medium">
                      <div>{batch.item_name}</div>
                      {batch.variant_name && (
                        <div className="text-[11px] text-muted-foreground">{batch.variant_name}</div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      <Badge variant="outline" className="text-[11px] font-normal">
                        {SOURCE_LABELS[batch.source_type] || batch.source_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs whitespace-nowrap">{batch.received_date}</TableCell>
                    <TableCell className="text-xs whitespace-nowrap">
                      <Badge
                        variant="outline"
                        className={`text-[11px] font-normal ${AGE_BUCKET_BADGES[batch.age_bucket] || ''}`}
                      >
                        {batch.age_days}d • {batch.age_bucket}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-right text-muted-foreground">
                      {batch.initial_quantity}
                    </TableCell>
                    <TableCell className="text-xs text-right font-semibold">
                      {batch.quantity_remaining}
                    </TableCell>
                    <TableCell className="text-xs text-right">
                      ₹{Number(batch.unit_cost || 0).toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell className="text-xs text-right font-semibold">
                      {formatCurrency(batch.remaining_cost_value)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
