import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Menu, Package, ShoppingCart, Truck, Wallet } from 'lucide-react';
import { useSidebar } from '@/components/ui/sidebar';

export function MobileBottomNavigation() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { setOpenMobile } = useSidebar();
  const tab = searchParams.get('tab');

  const isSales = location.pathname === '/sales';
  const isStock = location.pathname === '/inventory';
  const isCollections = location.pathname === '/work' && tab === 'collections';
  const isDelivery = location.pathname === '/work' && (tab === 'dispatch' || tab === 'delivery');
  const isMore = !isSales && !isStock && !isCollections && !isDelivery;

  const items = [
    { label: 'Sales', to: '/sales', icon: ShoppingCart, active: isSales },
    { label: 'Stock', to: '/inventory', icon: Package, active: isStock },
    { label: 'Collect', to: '/work?tab=collections', icon: Wallet, active: isCollections },
    { label: 'Deliver', to: '/work?tab=dispatch', icon: Truck, active: isDelivery },
  ];

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="grid h-16 grid-cols-5">
        {items.map(({ label, to, icon: Icon, active }) => (
          <Link
            key={label}
            to={to}
            aria-current={active ? 'page' : undefined}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            <span>{label}</span>
          </Link>
        ))}
        <button
          type="button"
          onClick={() => setOpenMobile(true)}
          aria-current={isMore ? 'page' : undefined}
          aria-label="More pages and options"
          className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            isMore ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
          <span>More</span>
        </button>
      </div>
    </nav>
  );
}