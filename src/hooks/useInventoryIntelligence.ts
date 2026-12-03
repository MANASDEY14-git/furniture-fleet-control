import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface InventoryIntelligenceRow {
  item_id: string;
  /** Alias of item_id for UI convenience */
  id: string;
  item_name: string;
  /** Alias of item_name for UI convenience */
  name: string;
  category_id: string | null;
  category_name: string | null;
  supplier_id: string | null;
  supplier_name: string | null;
  store_id: string;
  store_name: string | null;
  brand: string | null;
  warehouse: string | null;
  image_url: string | null;
  stock_receive_date: string | null;
  quantity_available: number;
  cost_price: number;
  selling_price: number;
  inventory_value: number;
  inventory_cost: number;
  units_sold_period: number;
  revenue_period: number;
  gross_profit_period: number;
  last_sold_date: string | null;
  days_since_last_sale: number | null;
  stock_age_days: number | null;
  stock_age_bucket:
    | 'Healthy'
    | 'Watch'
    | 'Slow Moving'
    | 'Dead Stock'
    | 'Critical'
    | 'Unknown';
  monthly_velocity: number;
  days_to_sell: number | null;
  reorder_status: 'Reorder Soon' | 'Healthy' | 'Overstocked' | 'Stale';
  hero_score: number;
  cash_locked: number;
  recommended_action:
    | 'Keep Normal'
    | 'Increase Marketing'
    | 'Bundle Product'
    | 'Discount'
    | 'Clearance Sale';
}

export interface InventoryFiltersState {
  storeId?: string | null;
  dateFrom?: string;
  dateTo?: string;
  categoryId?: string | null;
  supplierId?: string | null;
  brand?: string | null;
  warehouse?: string | null;
  ageMinDays?: number | null;
  ageMaxDays?: number | null;
  priceMin?: number | null;
  priceMax?: number | null;
  /** UI-only bucket filter (Healthy/Watch/Slow Moving/Dead Stock/Critical/all) */
  ageBucket?: string | null;
}

export interface InventoryFiltersState {
  storeId?: string | null;
  dateFrom?: string;
  dateTo?: string;
  categoryId?: string | null;
  supplierId?: string | null;
  brand?: string | null;
  warehouse?: string | null;
  ageMinDays?: number | null;
  ageMaxDays?: number | null;
  priceMin?: number | null;
  priceMax?: number | null;
}

// Aliases used by the inventory-intelligence UI components
export type InventoryIntelligenceItem = InventoryIntelligenceRow;
export type InventoryIntelligenceFilters = InventoryFiltersState;

const isoDate = (d: Date) => d.toISOString().slice(0, 10);

import { useFinancialYear } from '@/contexts/FinancialYearContext';

export function useInventoryIntelligence(filters: InventoryFiltersState) {
  const { selectedYear } = useFinancialYear();
  const today = new Date();
  const defaultFrom = new Date();
  defaultFrom.setDate(today.getDate() - 180);

  let dateFrom = filters.dateFrom ?? (selectedYear ? selectedYear.start_date : isoDate(defaultFrom));
  let dateTo = filters.dateTo ?? (selectedYear ? selectedYear.end_date : isoDate(today));
  
  if (selectedYear) {
    const fyStartDate = selectedYear.start_date;
    const fyEndDate = selectedYear.end_date;
    
    // Clamp if past closed year, or if it exceeds boundaries
    const isClosedOrPast = selectedYear.is_closed || !selectedYear.is_active;
    if (isClosedOrPast) {
      dateFrom = fyStartDate;
      dateTo = fyEndDate;
    } else {
      if (dateFrom < fyStartDate) dateFrom = fyStartDate;
      if (dateFrom > fyEndDate) dateFrom = fyEndDate;
      if (dateTo < fyStartDate) dateTo = fyStartDate;
      if (dateTo > fyEndDate) dateTo = fyEndDate;
    }
  }

  const storeId = filters.storeId && filters.storeId !== 'all' ? filters.storeId : null;

  return useQuery({
    queryKey: [
      'inventory-intelligence',
      storeId,
      dateFrom,
      dateTo,
      filters.categoryId,
      filters.supplierId,
      filters.brand,
      filters.warehouse,
      filters.ageMinDays,
      filters.ageMaxDays,
      filters.priceMin,
      filters.priceMax,
      selectedYear?.id,
    ],
    enabled: !!selectedYear,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_inventory_intelligence' as never, {
        p_store_id: storeId,
        p_start_date: dateFrom,
        p_end_date: dateTo,
        p_category_id: filters.categoryId || null,
        p_supplier_id: filters.supplierId || null,
        p_brand: filters.brand || null,
        p_warehouse: filters.warehouse || null,
        p_age_min_days: filters.ageMinDays ?? null,
        p_age_max_days: filters.ageMaxDays ?? null,
        p_price_min: filters.priceMin ?? null,
        p_price_max: filters.priceMax ?? null,
      } as never);

      if (error) {
        console.error('[inventory-intelligence]', error);
        throw error;
      }

      const rows = (data ?? []) as unknown as Array<
        Omit<InventoryIntelligenceRow, 'id' | 'name'>
      >;
      // Populate id/name aliases for UI convenience
      let filtered = rows.map((r) => ({
        ...r,
        id: r.item_id,
        name: r.item_name,
      })) as InventoryIntelligenceRow[];

      if (filters.ageBucket && filters.ageBucket !== 'all') {
        filtered = filtered.filter((r) => r.stock_age_bucket === filters.ageBucket);
      }

      return filtered;
    },
    staleTime: 60 * 1000,
  });
}

export interface StockBatchRow {
  batch_id: string;
  batch_number: string;
  store_id: string;
  store_name: string | null;
  item_id: string;
  item_name: string;
  variant_id: string | null;
  variant_name: string | null;
  category_name: string | null;
  source_type: 'purchase' | 'production' | 'opening_balance' | 'adjustment' | 'transfer_in' | 'backfill';
  received_date: string;
  age_days: number;
  age_bucket: 'Healthy' | 'Watch' | 'Slow Moving' | 'Dead Stock' | 'Critical';
  initial_quantity: number;
  quantity_remaining: number;
  quantity_sold: number;
  unit_cost: number;
  selling_price: number;
  remaining_cost_value: number;
  remaining_selling_value: number;
  notes: string | null;
}

export function useBatchAnalysis(params: {
  storeId?: string | null;
  itemId?: string | null;
  includeDepleted?: boolean;
  enabled?: boolean;
}) {
  const storeId = params.storeId && params.storeId !== 'all' ? params.storeId : null;

  return useQuery({
    queryKey: ['batch-analysis', storeId, params.itemId ?? null, Boolean(params.includeDepleted)],
    enabled: params.enabled ?? true,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_batch_analysis' as never, {
        p_store_id: storeId,
        p_item_id: params.itemId ?? null,
        p_include_depleted: Boolean(params.includeDepleted),
      } as never);

      if (error) {
        console.error('[batch-analysis]', error);
        throw error;
      }

      return (data ?? []) as unknown as StockBatchRow[];
    },
    staleTime: 60 * 1000,
  });
}
