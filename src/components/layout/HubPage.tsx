import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { cn } from '@/lib/utils';

export interface TabOption {
  id: string;
  label: string;
  component: React.ComponentType<any>;
}

interface HubPageProps {
  title: string;
  description?: string;
  tabs: TabOption[];
  defaultTab?: string;
  rightActions?: React.ReactNode;
  extraProps?: Record<string, any>;
}

export function HubPage({
  title,
  description,
  tabs,
  defaultTab,
  rightActions,
  extraProps = {},
}: HubPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  
  const currentTab = searchParams.get('tab') || defaultTab || tabs[0]?.id;
  
  const handleTabChange = (tabId: string) => {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set('tab', tabId);
      return next;
    }, { replace: true });
  };
  
  const activeTab = tabs.find((t) => t.id === currentTab) || tabs[0];
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">{title}</h1>
          {description && (
            <p className="text-sm text-muted-foreground mt-1">{description}</p>
          )}
        </div>
        {rightActions && (
          <div className="flex flex-wrap items-center gap-2">
            {rightActions}
          </div>
        )}
      </div>
      
      {/* Tab Navigation */}
      <div className="relative border-b border-border">
        <div className="flex overflow-x-auto whitespace-nowrap pb-px -mb-px gap-4 sm:gap-6 pr-6 sm:pr-0 scrollbar-none">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab?.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={cn(
                  "min-h-[44px] py-3 text-sm font-medium border-b-2 transition-all px-1 focus:outline-none",
                  isActive
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-card to-transparent sm:hidden"
        />
      </div>
      
      {/* Tab Content */}
      <div className="mt-4">
        {activeTab && (
          <React.Suspense fallback={<div className="py-8 text-center text-muted-foreground">Loading...</div>}>
            <activeTab.component hideHeader={true} {...extraProps} />
          </React.Suspense>
        )}
      </div>
    </div>
  );
}
