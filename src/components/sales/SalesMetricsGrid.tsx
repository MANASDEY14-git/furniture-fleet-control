
import { Card, CardContent } from '@/components/ui/card';
import { formatCurrency } from '@/utils/currencyUtils';
import { useIsMobile } from '@/hooks/use-mobile';
import { isCountableOrder, KPI_DEFINITIONS } from '@/utils/orderFilters';

interface SalesMetricsGridProps {
  filteredOrders: any[];
}

export default function SalesMetricsGrid({ filteredOrders }: SalesMetricsGridProps) {
  const isMobile = useIsMobile();

  // Exclude cancelled orders entirely so their revenue, partial payments,
  // and outstanding balances don't distort the KPIs.
  const activeOrders = filteredOrders.filter(isCountableOrder);

  const totalRevenue = activeOrders.reduce((sum, o) => sum + Number(o.total_price || 0), 0);
  const totalCollected = activeOrders.reduce((sum, o) => sum + Number(o.total_paid || 0), 0);
  const totalOutstanding = activeOrders.reduce((sum, o) => sum + Number(o.balance_due || 0), 0);

  const metrics = [
    { label: "Total Revenue", value: formatCurrency(totalRevenue), color: "text-foreground", hint: KPI_DEFINITIONS.revenue },
    { label: "Total Collected", value: formatCurrency(totalCollected), color: "text-green-600", hint: KPI_DEFINITIONS.collected },
    { label: "Outstanding", value: formatCurrency(totalOutstanding), color: "text-amber-600", hint: KPI_DEFINITIONS.outstanding },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
      {metrics.map((metric, index) => (
        <Card key={index} title={metric.hint}>
          <CardContent className="p-3 sm:p-4 sm:pt-6">
            <div className={isMobile ? "flex items-center justify-between gap-2" : "text-center"}>
              <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-muted-foreground ${isMobile ? '' : 'mb-1'}`}>{metric.label}</p>
              <p className={`${isMobile ? 'text-base' : 'text-2xl'} font-bold tabular-nums ${metric.color}`}>
                {metric.value}
              </p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
