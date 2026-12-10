import { useState, useId } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MapPin, FileSignature, Receipt, Wrench, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type StudioTab = 'spatial' | 'leases' | 'ledger' | 'maintenance';

const TABS: { id: StudioTab; label: string; tag: string; icon: typeof MapPin }[] = [
  { id: 'spatial', label: 'Spatial Discovery', tag: 'GIS 27.7°N', icon: MapPin },
  { id: 'leases', label: 'Lease & KYC', tag: 'Muluki § 386', icon: FileSignature },
  { id: 'ledger', label: 'Rent Settlement', tag: 'NPR Ledger', icon: Receipt },
  { id: 'maintenance', label: 'Facility SLA', tag: 'Work Orders', icon: Wrench },
];

/**
 * Interactive 4-tab RentHub architectural workspace preview inspired by Watermelon UI.
 */
export function WatermelonShowcase({ className }: { className?: string }) {
  const [active, setActive] = useState<StudioTab>('spatial');
  const id = useId();

  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card',
        className
      )}
    >
      {/* Top browser / telemetry chrome */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#F8FAFC] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#2196F3]" />
          <span className="ml-2 font-mono text-[11px] font-medium text-slate-500">
            renthub.np / studio-workspace
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = active === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActive(tab.id)}
                className={cn(
                  'relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-heading text-xs font-semibold transition-colors cursor-pointer',
                  isSelected ? 'text-white' : 'text-slate-600 hover:text-[#0B1B2B]'
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId={`wm-tab-${id}`}
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-[#0B1B2B]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Preview canvas */}
      <div className="p-5 sm:p-6 bg-white">
        <AnimatePresence mode="wait">
          {active === 'spatial' && (
            <motion.div
              key="spatial"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="grid gap-5 md:grid-cols-12 items-center"
            >
              <div className="md:col-span-5 space-y-2.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#1565C0]">
                  PostGIS Proximity Engine
                </span>
                <h3 className="font-serif text-xl font-semibold text-[#0B1B2B]">
                  Radius-indexed residences across Kathmandu Valley
                </h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  Live distance sorting from Jhamsikhel, Lazimpat, Patan, and Baneshwor with transparent unit counts and verified ownership deeds.
                </p>
              </div>
              <div className="md:col-span-7 grid sm:grid-cols-2 gap-3">
                {[
                  { name: 'Sanepa Courtyard Flat', loc: 'Lalitpur · 1.2 km', rent: 'NPR 38,000', tag: 'Available Now' },
                  { name: 'Lazimpat Residence 3B', loc: 'Kathmandu · 0.8 km', rent: 'NPR 52,000', tag: 'KYC Verified' },
                ].map((item) => (
                  <div key={item.name} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wide text-[#1565C0]">
                        {item.tag}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500">{item.loc}</span>
                    </div>
                    <p className="font-heading text-sm font-bold text-[#0B1B2B]">{item.name}</p>
                    <p className="font-mono text-xs font-semibold text-[#132d45]">{item.rent} / mo</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {active === 'leases' && (
            <motion.div
              key="leases"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="grid gap-5 md:grid-cols-12 items-center"
            >
              <div className="md:col-span-5 space-y-2.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#1565C0]">
                  Muluki Civil Code 2074
                </span>
                <h3 className="font-serif text-xl font-semibold text-[#0B1B2B]">
                  Dual-party compulsory digital lease execution
                </h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  Admin-verified citizenship & ownership KYC flows directly into signature-locked contracts under Electronic Transactions Act 2063.
                </p>
              </div>
              <div className="md:col-span-7 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 grid sm:grid-cols-2 gap-3">
                <div className="rounded-lg border border-emerald-200 bg-white p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-emerald-700 text-xs font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Landlord Signature Sealed
                  </div>
                  <p className="font-mono text-[10px] text-slate-500">Signature + Lalpurja Verified</p>
                </div>
                <div className="rounded-lg border border-blue-200 bg-white p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-[#1565C0] text-xs font-semibold">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Tenant Counter-Sign Required
                  </div>
                  <p className="font-mono text-[10px] text-slate-500">Drawn / PNG Signature Gate</p>
                </div>
              </div>
            </motion.div>
          )}

          {active === 'ledger' && (
            <motion.div
              key="ledger"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="grid gap-5 md:grid-cols-12 items-center"
            >
              <div className="md:col-span-5 space-y-2.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#1565C0]">
                  Audit-Grade Accounting
                </span>
                <h3 className="font-serif text-xl font-semibold text-[#0B1B2B]">
                  Receipt-backed monthly NPR settlement
                </h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  Track rent due dates, security deposits, eSewa/Khalti/ConnectIPS confirmations, and downloadable tax receipts cleanly.
                </p>
              </div>
              <div className="md:col-span-7 grid grid-cols-3 gap-3">
                {[
                  { label: 'On-time Rate', value: '98.4%' },
                  { label: 'Escrow Deposits', value: 'Protected' },
                  { label: 'Receipts', value: 'Instant PDF' },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">{stat.label}</p>
                    <p className="mt-1 font-heading text-sm font-bold text-[#0B1B2B]">{stat.value}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {active === 'maintenance' && (
            <motion.div
              key="maintenance"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="grid gap-5 md:grid-cols-12 items-center"
            >
              <div className="md:col-span-5 space-y-2.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#1565C0]">
                  Structured Facility SLA
                </span>
                <h3 className="font-serif text-xl font-semibold text-[#0B1B2B]">
                  Four-stage transparent maintenance resolution
                </h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  Emergency triage from plumbing and electrical faults directly to contractor scheduling and signed work completion.
                </p>
              </div>
              <div className="md:col-span-7 grid grid-cols-4 gap-2 text-center">
                {['Reported', 'Scheduled', 'In Progress', 'Resolved'].map((stage, i) => (
                  <div
                    key={stage}
                    className={cn(
                      'rounded-xl border p-3',
                      i < 2
                        ? 'border-[#1565C0]/30 bg-blue-50/70 text-[#0B1B2B]'
                        : 'border-slate-200 bg-[#F8FAFC] text-slate-600'
                    )}
                  >
                    <span className="font-mono text-[10px] text-[#1565C0]">0{i + 1}</span>
                    <p className="mt-0.5 font-heading text-[11px] font-bold">{stage}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
