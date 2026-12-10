import { motion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import {
  Building,
  TrendingUp,
  FileText,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  Plus,
  Home,
  CheckCircle2,
} from 'lucide-react';
import { ShimmerButton, StatusPill, SpotlightCard } from '@/components/ui';
import { WebGLDaylightMesh, LottieStatusBadge, ActionPill } from '@/components/creative';
import type {
  LandlordProperty,
  LandlordApplication,
  LandlordLease,
  LandlordMaintenanceTicket,
} from '@/types/landlord';

interface LandlordOverviewViewProps {
  properties: LandlordProperty[];
  applications: LandlordApplication[];
  leases: LandlordLease[];
  maintenanceTickets: LandlordMaintenanceTicket[];
  onNavigateTab: (tab: any) => void;
  onOpenAddProperty: () => void;
  onReviewApplication: (app: LandlordApplication) => void;
  onOpenLeaseModal: (lease: LandlordLease) => void;
}

const NPR = new Intl.NumberFormat('en-NP', { maximumFractionDigits: 0 });

export function LandlordOverviewView({
  properties,
  applications,
  leases,
  maintenanceTickets,
  onNavigateTab,
  onOpenAddProperty,
  onReviewApplication,
  onOpenLeaseModal,
}: LandlordOverviewViewProps) {
  const pendingApps = applications.filter((a) => a.status === 'pending');
  const activeLeases = leases.filter((l) => l.status === 'active');
  const unsignedLeases = leases.filter(
    (l) => l.status === 'pending_signature' && !l.landlordSignedAt
  );
  const openMaintenance = maintenanceTickets.filter((m) => m.status !== 'Resolved');
  const emergencyMaintenance = openMaintenance.filter(
    (m) => m.urgency === 'Emergency' || m.urgency === 'High'
  );

  // Compute real metrics
  const totalUnits = properties.reduce((acc, p) => acc + (p.unitsCount || p.units?.length || 0), 0);
  const availableUnits = properties.reduce(
    (acc, p) =>
      acc + (p.availableUnitsCount ?? p.units?.filter((u) => u.availabilityStatus === 'AVAILABLE').length ?? 0),
    0
  );
  const occupiedUnits = Math.max(0, totalUnits - availableUnits);
  const occupancyRate = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;

  // Monthly income from active leases
  const monthlyGrossRent = activeLeases.reduce((acc, l) => acc + Number(l.agreedMonthlyRent || 0), 0);

  const METRIC_CARDS = [
    {
      label: 'Portfolio',
      value: `${properties.length} ${properties.length === 1 ? 'property' : 'properties'}`,
      sub: `${totalUnits} units · ${occupiedUnits} occupied · ${availableUnits} vacant`,
      icon: Building,
      iconClass: 'bg-blue-50 text-blue-700',
      onClick: () => onNavigateTab('properties'),
    },
    {
      label: 'Monthly gross rent',
      value: `NPR ${NPR.format(monthlyGrossRent)}`,
      sub: `From ${activeLeases.length} active ${activeLeases.length === 1 ? 'lease' : 'leases'}`,
      icon: TrendingUp,
      iconClass: 'bg-emerald-50 text-emerald-700',
      onClick: () => onNavigateTab('financials'),
    },
    {
      label: 'Occupancy',
      value: `${occupancyRate}%`,
      sub: `${availableUnits} ${availableUnits === 1 ? 'unit' : 'units'} currently available`,
      icon: Home,
      iconClass: 'bg-slate-100 text-slate-700',
      onClick: () => onNavigateTab('properties'),
    },
    {
      label: 'Action queue',
      value: `${pendingApps.length} ${pendingApps.length === 1 ? 'application' : 'applications'}`,
      sub: `${unsignedLeases.length} unsigned leases · ${openMaintenance.length} work orders`,
      icon: FileText,
      iconClass: 'bg-amber-50 text-amber-800',
      onClick: () => onNavigateTab('applications'),
    },
  ];

  const attentionCount =
    pendingApps.length + unsignedLeases.length + emergencyMaintenance.length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Editorial Portfolio Command Hero */}
      <SpotlightCard className="overflow-hidden border-slate-200 p-0">
        <div className="relative px-5 py-6 sm:px-7 sm:py-7">
          <WebGLDaylightMesh intensity={0.48} />
          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <LottieStatusBadge label="Asset Ledger Synchronized" />
                <span className="font-mono text-[11px] font-medium uppercase tracking-widest text-slate-500">
                  {occupancyRate}% Portfolio Yield
                </span>
              </div>
              <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#0B1B2B] sm:text-3xl lg:text-[2rem]">
                Portfolio command &amp; revenue overview
              </h1>
              <p className="max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm">
                Monitor unit availability, verify resident screening applications, execute statutory leases, and track monthly rent settlement across Kathmandu Valley.
              </p>
            </div>
            <ActionPill
              variant="navy"
              size="lg"
              onClick={onOpenAddProperty}
              icon={<Plus className="h-4 w-4" />}
              className="shrink-0 self-start sm:self-auto"
            >
              List a property
            </ActionPill>
          </div>
        </div>
      </SpotlightCard>

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {METRIC_CARDS.map((stat, index) => {
          const Icon = stat.icon;
          const numericVal =
            index === 0 ? properties.length : index === 1 ? monthlyGrossRent : index === 2 ? occupancyRate : pendingApps.length;
          const suffix = index === 0 ? ` ${properties.length === 1 ? 'property' : 'properties'}` : index === 2 ? '%' : index === 3 ? ` ${pendingApps.length === 1 ? 'application' : 'applications'}` : '';
          const prefix = index === 1 ? 'NPR ' : '';

          return (
            <motion.button
              key={stat.label}
              type="button"
              onClick={stat.onClick}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.04 }}
              className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-[#2196F3]/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2196F3] focus-visible:ring-offset-2 sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  {stat.label}
                </span>
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.iconClass}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 font-serif text-2xl font-semibold tabular-nums tracking-tight text-[#0B1B2B]">
                {prefix}
                <NumberFlow value={numericVal} />
                {suffix}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{stat.sub}</p>
            </motion.button>
          );
        })}
      </div>

      {/* Needs attention */}
      {attentionCount > 0 && (
        <section
          aria-labelledby="landlord-attention"
          className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 sm:p-5"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-200 bg-white text-amber-700">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id="landlord-attention" className="font-display text-sm font-bold text-slate-950">
                Needs your attention
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                {attentionCount} {attentionCount === 1 ? 'item is' : 'items are'} waiting on you.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {unsignedLeases.map((lease) => (
              <div
                key={lease.id}
                className="flex flex-col justify-between rounded-lg border border-amber-200 bg-white p-4"
              >
                <div>
                  <StatusPill variant="warning" size="sm">
                    Lease needs signature
                  </StatusPill>
                  <p className="mt-2.5 text-sm font-semibold text-slate-900">
                    {lease.propertyTitle || 'Property unit'}
                    <span className="font-normal text-slate-500"> · {lease.unitIdentifier || 'Unit'}</span>
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {lease.tenantName || 'Applicant'} · NPR {NPR.format(lease.agreedMonthlyRent || 0)} per month
                  </p>
                </div>
                <ShimmerButton
                  variant="primary"
                  size="sm"
                  onClick={() => onOpenLeaseModal(lease)}
                  leftIcon={<ShieldCheck className="h-3.5 w-3.5" />}
                  className="mt-3 w-full"
                >
                  Review and sign
                </ShimmerButton>
              </div>
            ))}

            {pendingApps.slice(0, 3).map((app) => (
              <div
                key={app.id}
                className="flex flex-col justify-between rounded-lg border border-blue-200 bg-white p-4"
              >
                <div>
                  <StatusPill variant="info" size="sm">
                    New application
                  </StatusPill>
                  <p className="mt-2.5 text-sm font-semibold text-slate-900">
                    {app.tenant?.name || 'Applicant'}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {app.property?.title} ({app.unit?.unitIdentifier}) · move-in{' '}
                    {app.proposedMoveIn || 'immediate'}
                  </p>
                </div>
                <ShimmerButton
                  variant="primary"
                  size="sm"
                  onClick={() => onReviewApplication(app)}
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  className="mt-3 w-full"
                >
                  Review application
                </ShimmerButton>
              </div>
            ))}

            {emergencyMaintenance.slice(0, 2).map((ticket) => (
              <div
                key={ticket.id}
                className="flex flex-col justify-between rounded-lg border border-rose-200 bg-white p-4"
              >
                <div>
                  <StatusPill variant="danger" size="sm">
                    {ticket.urgency} maintenance
                  </StatusPill>
                  <p className="mt-2.5 text-sm font-semibold text-slate-900">{ticket.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {ticket.propertyTitle || 'Property'} · {ticket.unitIdentifier || 'Unit'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('maintenance')}
                  className="btn-secondary btn-sm mt-3 w-full justify-center"
                >
                  Open work order
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Active tenancies */}
      {activeLeases.length > 0 && (
        <section
          aria-labelledby="active-tenancies"
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
        >
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="active-tenancies" className="font-display text-base font-bold text-slate-950">
                Active tenancies
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {activeLeases.length} signed {activeLeases.length === 1 ? 'agreement' : 'agreements'} in force
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('leases')}
              className="btn-secondary btn-sm self-start sm:self-auto"
            >
              All leases
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {activeLeases.map((lease) => (
              <div
                key={lease.id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50/60 p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <StatusPill variant="success" size="sm" icon={<CheckCircle2 className="h-3 w-3" />}>
                      Active
                    </StatusPill>
                    <span className="font-mono text-[11px] text-slate-500">#{lease.id.slice(0, 8)}</span>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-700 text-xs font-semibold text-white">
                      {lease.tenantName?.[0] ?? 'T'}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{lease.tenantName}</p>
                      <p className="truncate text-xs text-slate-500">
                        {lease.propertyTitle} · {lease.unitIdentifier}
                      </p>
                    </div>
                  </div>

                  <p className="mt-2 text-sm font-semibold tabular-nums text-slate-900">
                    NPR {NPR.format(lease.agreedMonthlyRent || 0)}
                    <span className="text-xs font-normal text-slate-500"> / month</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenLeaseModal(lease)}
                  className="btn-secondary btn-sm mt-3 w-full justify-center"
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  View lease
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Portfolio + shortcuts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section
          aria-labelledby="portfolio-heading"
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 lg:col-span-2"
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 id="portfolio-heading" className="font-display text-base font-bold text-slate-950">
                Property portfolio
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">Occupancy across your valley properties</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('properties')}
              className="btn-ghost btn-sm shrink-0"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {properties.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center">
              <Building className="mx-auto h-8 w-8 text-slate-500" aria-hidden="true" />
              <p className="mt-2 font-display text-sm font-semibold text-slate-900">
                No properties listed yet
              </p>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                Add your first residential building or apartment complex to start receiving tenant
                applications.
              </p>
              <ShimmerButton
                variant="primary"
                size="sm"
                onClick={onOpenAddProperty}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                className="mt-3"
              >
                Add property
              </ShimmerButton>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {properties.slice(0, 4).map((prop) => {
                const totalU = prop.unitsCount || prop.units?.length || 0;
                const availU =
                  prop.availableUnitsCount ??
                  prop.units?.filter((u) => u.availabilityStatus === 'AVAILABLE').length ??
                  0;
                const occU = Math.max(0, totalU - availU);
                const rate = totalU > 0 ? Math.round((occU / totalU) * 100) : 0;

                return (
                  <li key={prop.id}>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('properties')}
                      className="flex w-full items-center justify-between gap-4 rounded-lg py-3 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        {prop.coverPhotoUrl ? (
                          <img
                            src={prop.coverPhotoUrl}
                            alt=""
                            className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                            <Building className="h-5 w-5" aria-hidden="true" />
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-slate-900">
                            {prop.title}
                          </span>
                          <span className="block truncate text-xs text-slate-500">
                            {prop.address}, {prop.city}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-slate-500">
                            {totalU} units · {occU} occupied · {availU} vacant
                          </span>
                        </span>
                      </span>

                      <StatusPill
                        size="sm"
                        variant={rate === 100 ? 'success' : rate > 0 ? 'info' : 'warning'}
                      >
                        {rate}% occupied
                      </StatusPill>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="space-y-4">
          <section
            aria-labelledby="shortcuts-heading"
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
          >
            <h2 id="shortcuts-heading" className="font-display text-sm font-bold text-slate-950">
              Quick actions
            </h2>
            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={onOpenAddProperty}
                className="flex w-full items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-3 text-left transition-colors hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <span>
                  <span className="block text-xs font-semibold text-blue-900">Add a property</span>
                  <span className="mt-0.5 block text-[11px] text-blue-800">
                    Building, map pin, and units
                  </span>
                </span>
                <Plus className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
              </button>

              {[
                {
                  label: 'Review applications',
                  hint: `${pendingApps.length} pending`,
                  tab: 'applications' as const,
                },
                {
                  label: 'Leases hub',
                  hint: `${activeLeases.length} active`,
                  tab: 'leases' as const,
                },
                {
                  label: 'Rent roll and invoices',
                  hint: 'Record payments',
                  tab: 'financials' as const,
                },
              ].map((shortcut) => (
                <button
                  key={shortcut.tab}
                  type="button"
                  onClick={() => onNavigateTab(shortcut.tab)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <span>
                    <span className="block text-xs font-semibold text-slate-900">{shortcut.label}</span>
                    <span className="mt-0.5 block text-[11px] text-slate-500">{shortcut.hint}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-slate-900">
              <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <h2 className="font-display text-xs font-semibold">Muluki Civil Code 2074</h2>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
              Lease agreements generated on RentHub follow Nepal&apos;s tenancy provisions (§§ 379–403).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
