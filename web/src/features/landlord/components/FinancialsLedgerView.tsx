/**
 * FinancialsLedgerView — Clean Light Modern Portal
 *
 * Live rent roll, security deposit escrow, gateway status.
 * Computed directly from active lease & property portfolio data.
 */

import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  DollarSign, TrendingUp, Shield, AlertCircle, Building,
  Clock, CreditCard, Banknote, Download, CheckCircle2,
  Wallet, Landmark, Smartphone, type LucideIcon,
} from 'lucide-react';
import { ShimmerButton, StatusPill, FilterTabs } from '@/components/ui';
import type { StatusPillVariant } from '@/components/ui';
import type { LandlordProperty, LandlordLease } from '@/types/landlord';

interface FinancialsLedgerViewProps {
  properties: LandlordProperty[];
  leases: LandlordLease[];
  loading: boolean;
}

const GATEWAY_STATUS: {
  name: string;
  icon: LucideIcon;
  status: string;
  description: string;
  variant: StatusPillVariant;
}[] = [
  {
    name: 'eSewa Merchant',
    icon: Wallet,
    status: 'Ready for Integration',
    description: 'Accept instant rent settlement via eSewa digital wallet & QR.',
    variant: 'success',
  },
  {
    name: 'Khalti Merchant',
    icon: Smartphone,
    status: 'Ready for Integration',
    description: 'Direct Khalti checkout for tenant rent and security deposit collection.',
    variant: 'info',
  },
  {
    name: 'ConnectIPS (NCHL)',
    icon: Landmark,
    status: 'Bank Direct Clearing',
    description: 'National interbank direct account debits across all major Nepal commercial banks.',
    variant: 'warning',
  },
];

type LedgerTab = 'rent-roll' | 'deposits' | 'gateways';

export function FinancialsLedgerView({ properties, leases, loading }: FinancialsLedgerViewProps) {
  const [tab, setTab] = useState<LedgerTab>('rent-roll');

  /* ── Computed metrics ─────────────────────────────────────────────────── */
  const metrics = useMemo(() => {
    const activeLeases = leases.filter((l) => l.status === 'active');
    const pendingSignLeases = leases.filter((l) => l.status === 'pending_signature');
    const grossMonthlyRent = activeLeases.reduce((s, l) => s + l.agreedMonthlyRent, 0);
    const totalDepositsHeld = activeLeases.reduce((s, l) => s + l.agreedDeposit, 0);
    const totalUnits = properties.reduce((s, p) => s + (p.unitsCount ?? p.units?.length ?? 0), 0);
    const occupiedUnits = properties.reduce(
      (s, p) => s + (p.units?.filter((u) => u.availabilityStatus === 'ON_RENT').length ?? 0), 0
    );
    const occupancyRate = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;

    return { activeLeases, pendingSignLeases, grossMonthlyRent, totalDepositsHeld, totalUnits, occupiedUnits, occupancyRate };
  }, [leases, properties]);

  const SUMMARY_CARDS = [
    {
      label: 'Gross Monthly Revenue',
      value: `NPR ${metrics.grossMonthlyRent.toLocaleString()}`,
      sub: `${metrics.activeLeases.length} active tenancy lease(s)`,
      icon: TrendingUp,
      color: 'text-blue-700',
      iconBg: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      label: 'Deposits in Escrow',
      value: `NPR ${metrics.totalDepositsHeld.toLocaleString()}`,
      sub: 'Statutory custody (§ 385)',
      icon: Shield,
      color: 'text-blue-700',
      iconBg: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      label: 'Portfolio Occupancy',
      value: `${metrics.occupancyRate}%`,
      sub: `${metrics.occupiedUnits} / ${metrics.totalUnits} units rented`,
      icon: Building,
      color: 'text-slate-700',
      iconBg: 'bg-slate-100 text-slate-700 border-slate-200',
    },
    {
      label: 'Pending Activation',
      value: `${metrics.pendingSignLeases.length}`,
      sub: 'Contracts awaiting countersign',
      icon: Clock,
      color: 'text-amber-700',
      iconBg: 'bg-amber-50 text-amber-700 border-amber-200',
    },
  ];

  const TABS: { key: LedgerTab; label: string }[] = [
    { key: 'rent-roll', label: 'Rent Roll Ledger' },
    { key: 'deposits', label: 'Deposit Escrow (§ 385)' },
    { key: 'gateways', label: 'Settlement Gateways' },
  ];

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-28 rounded-xl border border-slate-200 bg-white" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Editorial Financials Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-end sm:p-6">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Statutory Escrow &amp; Revenue</span>
          </div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#0B1B2B] sm:text-3xl">
            Financials and rent ledger
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
            Real-time rent roll aggregation and Muluki Civil Code § 385 security deposit escrow accounting.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 font-mono text-[11px] font-semibold text-[#0B1B2B] self-start sm:self-auto">
          {metrics.activeLeases.length} Active Leases
        </div>
      </div>

      {/* Summary Bento Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {SUMMARY_CARDS.map((c, i) => {
          const Icon = c.icon;
          return (
            <motion.div
              key={c.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 relative shadow-xs hover:shadow-md hover:border-slate-300 transition-all"
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 border ${c.iconBg}`}>
                <Icon className="w-4 h-4" />
              </div>
              <p className="text-xs font-semibold text-slate-600">{c.label}</p>
              <p className="mt-1 font-display text-lg font-bold tracking-tight text-slate-950 sm:text-xl">{c.value}</p>
              <p className="mt-1 text-[11px] text-slate-500">{c.sub}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="pb-2 border-b border-slate-200">
        <FilterTabs
          tabs={TABS.map((t) => ({ id: t.key, label: t.label }))}
          activeId={tab}
          onChange={(id) => setTab(id as LedgerTab)}
        />
      </div>

      {/* ── Rent Roll Tab ──────────────────────────────────────────────── */}
      {tab === 'rent-roll' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
          {metrics.activeLeases.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-300 rounded-2xl text-center py-16 px-6">
              <DollarSign className="w-10 h-10 text-slate-500 mx-auto mb-3" />
              <p className="font-semibold text-base text-slate-800 font-display">
                No active leases in the rent roll
              </p>
              <p className="text-xs mt-1 max-w-sm mx-auto text-slate-500">
                Approve applications and complete digital signing to populate the automated monthly rent ledger.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50/75">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider font-display">
                  Active Rent Ledger
                </span>
                <ShimmerButton
                  variant="outline"
                  size="sm"
                  onClick={() => window.print()}
                  leftIcon={<Download className="w-3.5 h-3.5" />}
                >
                  Export Statement
                </ShimmerButton>
              </div>
              <div className="divide-y divide-slate-100">
                {metrics.activeLeases.map((lease) => (
                  <div key={lease.id} className="flex items-center justify-between px-5 py-4 hover:bg-slate-50/60 transition-colors">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate font-display">
                        {lease.propertyTitle ?? 'Property'} — <span className="text-blue-600 font-semibold">{lease.unitIdentifier ?? 'Unit'}</span>
                      </p>
                      <p className="text-xs mt-0.5 text-slate-500">
                        Tenant: <span className="text-slate-800 font-medium">{lease.tenantName ?? '—'}</span> · Active since {new Date(lease.startDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-emerald-600 font-display">
                        NPR {lease.agreedMonthlyRent.toLocaleString()}
                      </p>
                      <span className="mt-1 inline-block">
                        <StatusPill variant="success" size="sm">
                          Active Tenancy
                        </StatusPill>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              {/* Total row */}
              <div className="flex items-center justify-between px-5 py-4 border-t border-blue-100 bg-blue-50/50">
                <span className="text-sm font-bold text-slate-800 font-display">
                  Aggregated Monthly Gross
                </span>
                <span className="text-base font-bold text-emerald-600 font-display">
                  NPR {metrics.grossMonthlyRent.toLocaleString()} / mo
                </span>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* ── Deposit Escrow Tab ──────────────────────────────────────────── */}
      {tab === 'deposits' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="space-y-4">
          {metrics.activeLeases.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-300 rounded-2xl text-center py-16 px-6">
              <Shield className="w-10 h-10 text-slate-500 mx-auto mb-3" />
              <p className="font-semibold text-base text-slate-800 font-display">
                No security deposits recorded
              </p>
              <p className="text-xs mt-1 text-slate-500">
                Security deposits recorded in signed leases will appear in this ledger.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/75">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider font-display">
                  Security Deposits in Escrow (§ 385)
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {metrics.activeLeases.map((lease) => (
                  <div key={lease.id} className="flex items-center justify-between px-5 py-4 hover:bg-slate-50/60 transition-colors">
                    <div>
                      <p className="text-sm font-bold text-slate-900 font-display">
                        {lease.propertyTitle ?? 'Property'} — <span className="text-blue-600 font-semibold">{lease.unitIdentifier ?? 'Unit'}</span>
                      </p>
                      <p className="text-xs mt-0.5 text-slate-500">
                        Tenant Custody: <span className="text-slate-800 font-medium">{lease.tenantName ?? '—'}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-blue-600 font-display">
                        NPR {lease.agreedDeposit.toLocaleString()}
                      </p>
                      <p className="text-[11px] text-slate-500">Refundable on move-out</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between px-5 py-4 border-t border-blue-100 bg-blue-50/50">
                <span className="text-sm font-bold text-slate-800 font-display">
                  Total Escrow Liabilities Held
                </span>
                <span className="text-base font-bold text-blue-600 font-display">
                  NPR {metrics.totalDepositsHeld.toLocaleString()}
                </span>
              </div>
            </div>
          )}

          <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 flex gap-3">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed text-amber-900">
              <strong className="text-amber-950 font-bold">Muluki Civil Code 2074 § 385:</strong> Security deposits must be refunded within 30 days of tenancy completion, minus lawful deductions for damages beyond normal wear and tear. All escrow amounts remain property of the tenant until formal handover.
            </p>
          </div>
        </motion.div>
      )}

      {/* ── Payment Gateways Tab ────────────────────────────────────────── */}
      {tab === 'gateways' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="space-y-4">
          <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-4 flex gap-3">
            <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed text-blue-900">
              Nepali payment gateway integrations allow tenants to pay with 1-click through eSewa, Khalti, or ConnectIPS, settling directly to your designated bank account with automated digital receipts.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            {GATEWAY_STATUS.map((gw) => (
              <div key={gw.name} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs hover:border-slate-300 hover:shadow-md transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
                      <gw.icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <StatusPill variant={gw.variant} size="sm">{gw.status}</StatusPill>
                  </div>
                  <h3 className="font-display text-sm font-bold text-slate-950">
                    {gw.name}
                  </h3>
                  <p className="text-xs mt-1.5 leading-relaxed text-slate-500">
                    {gw.description}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Protocol Ready
                  </span>
                  <ShimmerButton variant="outline" size="sm">
                    Configure
                  </ShimmerButton>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 font-display">
                <Banknote className="w-4 h-4 text-blue-600" />
                Manual Payment & Cash Receipt Recording
              </h3>
              <p className="text-xs mt-1 max-w-xl text-slate-500">
                For bank counter deposits, cheques, or direct cash payments (e.g. Nabil Bank, NIC Asia, Global IME), log receipts to update the ledger in real-time.
              </p>
            </div>
            <ShimmerButton
              variant="primary"
              size="sm"
              leftIcon={<CreditCard className="w-3.5 h-3.5" />}
              className="shrink-0"
            >
              Record Manual Payment
            </ShimmerButton>
          </div>
        </motion.div>
      )}
    </div>
  );
}
