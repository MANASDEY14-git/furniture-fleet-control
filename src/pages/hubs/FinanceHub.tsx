import React from 'react';
import { HubPage, TabOption } from '@/components/layout/HubPage';

const FinancialStatements = React.lazy(() => import('../FinancialStatements'));
const GeneralLedger = React.lazy(() => import('../GeneralLedger'));
const GSTCompliance = React.lazy(() => import('../GSTCompliance'));
const Payments = React.lazy(() => import('../Payments'));
const BankBook = React.lazy(() => import('../BankBook'));
const Reports = React.lazy(() => import('../Reports'));

const tabs: TabOption[] = [
  {
    id: 'financial-statements',
    label: 'Statutory Statements (P&L & BS)',
    component: FinancialStatements,
  },
  {
    id: 'general-ledger',
    label: 'Double-Entry GL & Day Book',
    component: GeneralLedger,
  },
  {
    id: 'gst-compliance',
    label: 'GST Compliance & Returns',
    component: GSTCompliance,
  },
  {
    id: 'payments',
    label: 'Expenses & Payments',
    component: Payments,
  },
  {
    id: 'bank-book',
    label: 'Cash & Bank Book',
    component: BankBook,
  },
  {
    id: 'reports',
    label: 'Reports',
    component: Reports,
  },
];

export default function FinanceHub() {
  return (
    <HubPage
      title="Finance Hub"
      description="Statutory Schedule III statements, general ledger, GST returns, payments, bank reconciliation, and cash flow"
      tabs={tabs}
      defaultTab="financial-statements"
    />
  );
}
