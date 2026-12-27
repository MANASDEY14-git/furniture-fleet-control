import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FileText, Package, Search, ShoppingCart, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { supabase } from '@/integrations/supabase/client';
import { useFinancialYear } from '@/contexts/FinancialYearContext';
import { useStoreContext } from '@/contexts/StoreContext';
import { useSecureSalesOrders } from '@/hooks/useSecureSalesOrders';
import type { Item } from '@/hooks/useItems';

type CustomerResult = {
  id: string;
  name: string;
  phone: string | null;
  store_id: string;
};

type PurchaseResult = {
  id: string;
  store_id: string | null;
  invoice_number: string | null;
  item_name: string;
  date: string;
};

function GlobalSearchResults({
  query,
  onChoose,
}: {
  query: string;
  onChoose: (path: string) => void;
}) {
  const searchTerm = query.trim();
  const pattern = `%${searchTerm}%`;
  const { activeStoreId, accessibleStores } = useStoreContext();
  const { selectedYear } = useFinancialYear();
  const { data: orders = [], isLoading: ordersLoading } = useSecureSalesOrders(
    activeStoreId === 'all' ? undefined : activeStoreId,
    'order',
  );

  const customersQuery = useQuery({
    queryKey: ['global-search-customers', activeStoreId, searchTerm],
    enabled: searchTerm.length >= 2,
    queryFn: async (): Promise<CustomerResult[]> => {
      const makeQuery = () => {
        let query = supabase.from('customers').select('id, name, phone, store_id');
        if (activeStoreId !== 'all') query = query.eq('store_id', activeStoreId);
        return query;
      };

      const [byName, byPhone] = await Promise.all([
        makeQuery().ilike('name', pattern).limit(5),
        makeQuery().ilike('phone', pattern).limit(5),
      ]);
      if (byName.error) throw byName.error;
      if (byPhone.error) throw byPhone.error;

      const unique = new Map<string, CustomerResult>();
      [...(byName.data || []), ...(byPhone.data || [])].forEach((customer) => {
        unique.set(customer.id, customer as CustomerResult);
      });
      return [...unique.values()].slice(0, 6);
    },
  });

  const itemsQuery = useQuery({
    queryKey: ['global-search-items', activeStoreId, searchTerm],
    enabled: searchTerm.length >= 2,
    queryFn: async (): Promise<Item[]> => {
      const { data, error } = await supabase.rpc('search_items_enhanced', {
        search_term: searchTerm,
        store_id_filter: activeStoreId === 'all' ? null : activeStoreId,
        page_size: 6,
      });
      if (error) throw error;
      return (data || []) as Item[];
    },
  });

  const ordersLoadingFromHook = ordersLoading;
  const orderResults = orders
    .filter((order) =>
      [order.order_number, order.customer_name, order.customer_phone]
        .some((value) => value?.toLowerCase().includes(searchTerm.toLowerCase())),
    )
    .slice(0, 6);

  const purchasesQuery = useQuery({
    queryKey: ['global-search-purchases', activeStoreId, selectedYear?.id, searchTerm],
    enabled: searchTerm.length >= 2 && !!selectedYear,
    queryFn: async (): Promise<PurchaseResult[]> => {
      const searchPurchases = async (field: 'invoice_number' | 'item_name') => {
        let query = supabase
          .from('purchases')
          .select('id, store_id, invoice_number, item_name, date')
          .ilike(field, pattern);
        if (activeStoreId !== 'all') query = query.eq('store_id', activeStoreId);
        if (selectedYear) {
          query = query.gte('date', selectedYear.start_date).lte('date', selectedYear.end_date);
        }
        const result = await query.order('date', { ascending: false }).limit(5);
        if (result.error) throw result.error;
        return (result.data || []) as PurchaseResult[];
      };

      const [byInvoice, byItem] = await Promise.all([
        searchPurchases('invoice_number'),
        searchPurchases('item_name'),
      ]);
      const unique = new Map<string, PurchaseResult>();
      [...byInvoice, ...byItem].forEach((purchase) => unique.set(purchase.id, purchase));
      return [...unique.values()]
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 6);
    },
  });

  const customers = customersQuery.data || [];
  const items = itemsQuery.data || [];
  const purchases = purchasesQuery.data || [];
  const isLoading = customersQuery.isLoading || itemsQuery.isLoading || purchasesQuery.isLoading || ordersLoadingFromHook;
  const hasResults = customers.length + orderResults.length + items.length + purchases.length > 0;
  const hasError = customersQuery.isError || itemsQuery.isError || purchasesQuery.isError;
  const storeName = (storeId: string | null) =>
    accessibleStores.find((store) => store.id === storeId)?.name;

  return (
    <CommandList className="max-h-[min(60vh,28rem)]">
      {isLoading ? (
        <div className="px-4 py-8 text-center text-sm text-muted-foreground" role="status">
          Searching your records…
        </div>
      ) : hasResults ? (
        <>
          {customers.length > 0 && (
            <CommandGroup heading="Customers">
              {customers.map((customer) => (
                <CommandItem
                  key={customer.id}
                  value={`${customer.name} ${customer.phone || ''}`}
                  onSelect={() => onChoose(`/customers/${customer.id}`)}
                  className="min-h-12"
                >
                  <UserRound className="mr-3 h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate font-medium">{customer.name}</span>
                  <span className="ml-2 truncate text-xs text-muted-foreground">{customer.phone || 'Customer'}</span>
                  {activeStoreId === 'all' && storeName(customer.store_id) && (
                    <span className="ml-2 hidden max-w-24 truncate text-xs text-muted-foreground sm:inline">
                      {storeName(customer.store_id)}
                    </span>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {orderResults.length > 0 && (
            <CommandGroup heading="Sales orders">
              {orderResults.map((order) => (
                <CommandItem
                  key={order.id}
                  value={`${order.order_number} ${order.customer_name || ''} ${order.customer_phone || ''}`}
                  onSelect={() => onChoose(`/sales?tab=orders&search=${encodeURIComponent(order.order_number)}`)}
                  className="min-h-12"
                >
                  <ShoppingCart className="mr-3 h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate font-medium">{order.order_number}</span>
                  <span className="ml-2 truncate text-xs text-muted-foreground">
                    {order.customer_name || 'Sales order'}
                  </span>
                  {activeStoreId === 'all' && storeName(order.store_id) && (
                    <span className="ml-2 hidden max-w-24 truncate text-xs text-muted-foreground sm:inline">
                      {storeName(order.store_id)}
                    </span>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {items.length > 0 && (
            <CommandGroup heading="Furniture & stock">
              {items.map((item) => (
                <CommandItem
                  key={item.id}
                  value={`${item.name} ${item.brand || ''}`}
                  onSelect={() => onChoose(`/inventory?tab=stock&search=${encodeURIComponent(item.name)}`)}
                  className="min-h-12"
                >
                  <Package className="mr-3 h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
                  <span className="ml-2 shrink-0 text-xs text-muted-foreground">
                    {Number(item.quantity_available || 0)} in stock
                  </span>
                  {activeStoreId === 'all' && storeName(item.store_id) && (
                    <span className="ml-2 hidden max-w-24 truncate text-xs text-muted-foreground sm:inline">
                      {storeName(item.store_id)}
                    </span>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {purchases.length > 0 && (
            <CommandGroup heading="Purchase bills">
              {purchases.map((purchase) => (
                <CommandItem
                  key={purchase.id}
                  value={`${purchase.invoice_number || ''} ${purchase.item_name}`}
                  onSelect={() => {
                    const purchaseSearch = purchase.invoice_number || purchase.item_name;
                    onChoose(`/purchasing?tab=purchases&search=${encodeURIComponent(purchaseSearch)}`);
                  }}
                  className="min-h-12"
                >
                  <FileText className="mr-3 h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {purchase.invoice_number || 'Purchase bill'}
                  </span>
                  <span className="ml-2 truncate text-xs text-muted-foreground">{purchase.item_name}</span>
                  {activeStoreId === 'all' && storeName(purchase.store_id) && (
                    <span className="ml-2 hidden max-w-24 truncate text-xs text-muted-foreground sm:inline">
                      {storeName(purchase.store_id)}
                    </span>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </>
      ) : (
        <CommandEmpty>{hasError ? 'Some records could not be searched. Try again.' : 'No matching customers, orders, stock, or purchase bills.'}</CommandEmpty>
      )}
    </CommandList>
  );
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) setQuery('');
  };

  const handleChoose = (path: string) => {
    setOpen(false);
    setQuery('');
    navigate(path);
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        className="hidden h-9 w-[min(30vw,20rem)] justify-start gap-2 rounded-lg text-muted-foreground sm:flex"
        aria-label="Search customers, orders, stock, and purchase bills"
      >
        <Search className="h-4 w-4 shrink-0" />
        <span className="flex-1 truncate text-left">Search customers, orders, stock…</span>
        <kbd className="pointer-events-none hidden rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground lg:inline-flex">
          Ctrl K
        </kbd>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        className="h-10 w-10 rounded-lg sm:hidden"
        aria-label="Search customers, orders, stock, and purchase bills"
      >
        <Search className="h-5 w-5" />
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={handleOpenChange}
        contentClassName="w-[calc(100vw-1rem)] rounded-2xl sm:max-w-xl"
      >
        <CommandInput
          autoFocus
          value={query}
          onValueChange={setQuery}
          placeholder="Search by customer, phone, order, bill, or furniture…"
          className="pr-12"
        />
        {query.trim().length < 2 ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            Type at least 2 characters to search your records.
          </div>
        ) : (
          <GlobalSearchResults query={query} onChoose={handleChoose} />
        )}
      </CommandDialog>
    </>
  );
}