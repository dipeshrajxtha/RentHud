/**
 * MaintenanceBoardView — Clean Light Modern Portal
 *
 * Work order tracking & contractor dispatch hub:
 *  - Filter by category and urgency (Emergency / High / Normal / Low)
 *  - Status pipeline: Reported → Scheduled → In Progress → Resolved
 *  - Slide-over detail panel with contractor assignment and schedule date
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Wrench, AlertTriangle, Clock, CheckCircle2,
  User, Building,
  Zap, Droplets, Wind, Lock,
  ArrowRight, Check,
} from 'lucide-react';
import { ShimmerButton, StatusPill, FormInput, FormTextarea, ModernModal } from '@/components/ui';
import type { StatusPillVariant } from '@/components/ui';
import type { LandlordMaintenanceTicket } from '@/types/landlord';

interface MaintenanceBoardViewProps {
  tickets: LandlordMaintenanceTicket[];
  showToast: (msg: string, type?: 'success' | 'error') => void;
  onUpdateTicket?: (
    id: string,
    update: {
      status?: LandlordMaintenanceTicket['status'];
      assignedContractor?: string;
      scheduledDate?: string;
      landlordNotes?: string;
    }
  ) => Promise<void>;
}

const URGENCY_CONFIG: Record<
  LandlordMaintenanceTicket['urgency'],
  { variant: StatusPillVariant; icon: React.ElementType; dot: string }
> = {
  Emergency: { variant: 'danger', icon: AlertTriangle, dot: 'bg-rose-500' },
  High: { variant: 'warning', icon: Zap, dot: 'bg-amber-500' },
  Normal: { variant: 'info', icon: Clock, dot: 'bg-blue-500' },
  Low: { variant: 'neutral', icon: Clock, dot: 'bg-slate-400' },
};

const STATUS_CONFIG: Record<
  LandlordMaintenanceTicket['status'],
  { variant: StatusPillVariant; label: string }
> = {
  Reported: { variant: 'warning', label: 'Reported' },
  Scheduled: { variant: 'info', label: 'Scheduled' },
  'In Progress': { variant: 'info', label: 'In Progress' },
  Resolved: { variant: 'success', label: 'Resolved' },
};

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  Plumbing: Droplets,
  Electrical: Zap,
  HVAC: Wind,
  Appliances: Wrench,
  'Carpentry & Locks': Lock,
  Structural: Building,
};

const STATUS_PIPELINE: LandlordMaintenanceTicket['status'][] = ['Reported', 'Scheduled', 'In Progress', 'Resolved'];

type FilterUrgency = 'ALL' | LandlordMaintenanceTicket['urgency'];
type FilterStatus = 'ALL' | LandlordMaintenanceTicket['status'];

export function MaintenanceBoardView({ tickets, showToast, onUpdateTicket }: MaintenanceBoardViewProps) {
  const [filterUrgency, setFilterUrgency] = useState<FilterUrgency>('ALL');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('ALL');
  const [selected, setSelected] = useState<LandlordMaintenanceTicket | null>(null);
  const [localTickets, setLocalTickets] = useState<LandlordMaintenanceTicket[]>(tickets);
  const [contractorInput, setContractorInput] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [landlordNotes, setLandlordNotes] = useState('');

  React.useEffect(() => {
    setLocalTickets(tickets);
  }, [tickets]);

  const filtered = localTickets.filter((t) => {
    if (filterUrgency !== 'ALL' && t.urgency !== filterUrgency) return false;
    if (filterStatus !== 'ALL' && t.status !== filterStatus) return false;
    return true;
  });

  const openCount = localTickets.filter((t) => t.status !== 'Resolved').length;
  const emergencyCount = localTickets.filter((t) => t.urgency === 'Emergency' && t.status !== 'Resolved').length;

  async function handleAdvanceStatus(ticketId: string) {
    const t = localTickets.find((item) => item.id === ticketId);
    if (!t) return;
    const idx = STATUS_PIPELINE.indexOf(t.status);
    if (idx >= STATUS_PIPELINE.length - 1) return;
    const newStatus = STATUS_PIPELINE[idx + 1];

    setLocalTickets((prev) => prev.map((item) => (item.id === ticketId ? { ...item, status: newStatus } : item)));
    showToast('✓ Status progressed to ' + newStatus);

    if (onUpdateTicket) {
      try {
        await onUpdateTicket(ticketId, { status: newStatus });
      } catch (err: any) {
        showToast(err.message || 'Failed to update ticket on server', 'error');
      }
    }
  }

  async function handleSaveDetail() {
    if (!selected) return;
    const update = {
      assignedContractor: contractorInput || selected.assignedContractor,
      scheduledDate: scheduledDate || selected.scheduledDate,
      landlordNotes: landlordNotes || selected.landlordNotes,
    };

    setLocalTickets((prev) =>
      prev.map((t) =>
        t.id === selected.id
          ? {
              ...t,
              ...update,
            }
          : t
      )
    );
    showToast('✓ Work order updated');
    setSelected(null);

    if (onUpdateTicket) {
      try {
        await onUpdateTicket(selected.id, update);
      } catch (err: any) {
        showToast(err.message || 'Failed to sync with server', 'error');
      }
    }
  }

  function openDetail(ticket: LandlordMaintenanceTicket) {
    setSelected(ticket);
    setContractorInput(ticket.assignedContractor ?? '');
    setScheduledDate(ticket.scheduledDate ?? '');
    setLandlordNotes(ticket.landlordNotes ?? '');
  }

  return (
    <div className="space-y-6">
      {/* Editorial SLA Work Order Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-end sm:p-6">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
            <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Property Facility SLA</span>
          </div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#0B1B2B] sm:text-3xl">
            Maintenance &amp; work orders
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            {openCount} active work order(s)
            {emergencyCount > 0 && (
              <span className="font-semibold text-rose-700"> · {emergencyCount} emergency dispatch</span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <span className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 font-semibold text-[#0B1B2B]">
            Total: {localTickets.length}
          </span>
          <span className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 font-semibold text-[#1565C0]">
            Open: {openCount}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="flex gap-1.5 flex-wrap">
          {(['ALL', 'Emergency', 'High', 'Normal', 'Low'] as FilterUrgency[]).map((u) => (
            <button
              key={u}
              onClick={() => setFilterUrgency(u)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                filterUrgency === u
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {u !== 'ALL' && <span className={`w-2 h-2 rounded-full ${URGENCY_CONFIG[u].dot}`} />}
              <span>{u === 'ALL' ? 'All Urgency' : u}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {(['ALL', 'Reported', 'Scheduled', 'In Progress', 'Resolved'] as FilterStatus[]).map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                filterStatus === s
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {s === 'ALL' ? 'All Status' : s}
            </button>
          ))}
        </div>
      </div>

      {/* Ticket list */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl text-center py-20 px-6">
          <Wrench className="w-12 h-12 text-slate-500 mx-auto mb-3" />
          <p className="font-semibold text-base text-slate-800 font-display">
            No maintenance work orders found
          </p>
          <p className="text-xs mt-1 text-slate-500">
            When tenants submit repair or maintenance tickets, they will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((ticket) => {
            const safeUrgency = (ticket.urgency === ('Medium' as any) ? 'Normal' : ticket.urgency) as LandlordMaintenanceTicket['urgency'];
            const urgCfg = URGENCY_CONFIG[safeUrgency] ?? URGENCY_CONFIG.Normal;
            const staCfg = STATUS_CONFIG[ticket.status] ?? STATUS_CONFIG.Reported;
            const CatIcon = CATEGORY_ICONS[ticket.category] ?? Wrench;
            const createdParsed = ticket.createdAt ? new Date(ticket.createdAt) : null;
            const scheduledParsed = ticket.scheduledDate ? new Date(ticket.scheduledDate) : null;

            return (
              <motion.article
                key={ticket.id}
                layout
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-colors hover:border-slate-300"
              >
                {/* Urgency accent bar */}
                <div className={`h-1 w-full ${urgCfg.dot}`} aria-hidden="true" />
                <div className="p-5 flex items-start gap-4">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-blue-50 border border-blue-100 text-blue-600">
                    <CatIcon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1.5">
                      <StatusPill variant={urgCfg.variant} size="sm">
                        {ticket.urgency}
                      </StatusPill>
                      <StatusPill variant={staCfg.variant} size="sm">
                        {staCfg.label}
                      </StatusPill>
                      <StatusPill variant="neutral" size="sm">
                        {ticket.category}
                      </StatusPill>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 font-display">
                      {ticket.title}
                    </h3>
                    <p className="text-xs mt-1 line-clamp-1 text-slate-500">
                      {ticket.description}
                    </p>
                    <div className="flex items-center gap-4 mt-2.5 flex-wrap">
                      <span className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Building className="w-3.5 h-3.5 text-blue-600" />
                        {ticket.propertyTitle} · {ticket.unitIdentifier}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-slate-500">
                        <User className="w-3.5 h-3.5 text-blue-600" />
                        {ticket.reportedBy}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock className="w-3.5 h-3.5 text-blue-600" />
                        {createdParsed && !Number.isNaN(createdParsed.getTime())
                          ? createdParsed.toLocaleDateString()
                          : 'Recently'}
                      </span>
                    </div>
                    {ticket.assignedContractor && (
                      <p className="text-xs text-blue-800 bg-blue-50 border border-blue-200/80 rounded-lg px-2.5 py-1 mt-2 font-medium inline-flex items-center gap-1.5">
                        <Wrench className="w-3 h-3 text-blue-600" />
                        Contractor: <strong className="text-blue-950 font-semibold">{ticket.assignedContractor}</strong>
                        {scheduledParsed &&
                          !Number.isNaN(scheduledParsed.getTime()) &&
                          ` · Scheduled: ${scheduledParsed.toLocaleDateString()}`}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                    <ShimmerButton
                      variant="ghost"
                      size="sm"
                      onClick={() => openDetail(ticket)}
                    >
                      Details
                    </ShimmerButton>
                    {ticket.status !== 'Resolved' && (
                      <ShimmerButton
                        variant="outline"
                        size="sm"
                        onClick={() => handleAdvanceStatus(ticket.id)}
                        rightIcon={<ArrowRight className="h-3 w-3" aria-hidden="true" />}
                      >
                        Advance
                      </ShimmerButton>
                    )}
                    {ticket.status === 'Resolved' && (
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700">
                        <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* ── Work order detail dialog ─────────────────────────────────────── */}
      <ModernModal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        maxWidth="md"
        title={
          <span className="font-display text-lg font-bold text-slate-950">Work order details</span>
        }
        subtitle={selected ? `${selected.category} · ${selected.urgency}` : undefined}
        footer={
          selected ? (
            <>
              <button type="button" onClick={() => setSelected(null)} className="btn-secondary justify-center">
                Close
              </button>
              {selected.status !== 'Resolved' && (
                <ShimmerButton
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    handleAdvanceStatus(selected.id);
                    setSelected(null);
                  }}
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Advance status
                </ShimmerButton>
              )}
              <ShimmerButton variant="primary" size="md" onClick={handleSaveDetail}>
                Save dispatch
              </ShimmerButton>
            </>
          ) : undefined
        }
      >
        {selected && (
          <div className="space-y-5">
                {/* Status stepper */}
                <div>
                  <p className="mb-3 font-display text-[11px] font-semibold uppercase tracking-wider text-slate-600">Resolution pipeline</p>
                  <div className="flex items-center gap-1">
                    {STATUS_PIPELINE.map((step, idx) => {
                      const isActive = selected.status === step;
                      const isDone = STATUS_PIPELINE.indexOf(selected.status) > idx;
                      return (
                        <React.Fragment key={step}>
                          <div className="flex flex-1 flex-col items-center">
                            <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${
                              isDone ? 'bg-emerald-700 text-white' :
                              isActive ? 'bg-blue-700 text-white' :
                              'border border-slate-200 bg-slate-100 text-slate-600'
                            }`}>
                              {isDone ? <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" /> : idx + 1}
                            </div>
                            <span className={`mt-1.5 text-center text-[11px] font-medium ${isActive ? 'font-semibold text-blue-800' : 'text-slate-600'}`}>
                              {step}
                            </span>
                          </div>
                          {idx < STATUS_PIPELINE.length - 1 && (
                            <div className={`h-0.5 flex-1 ${isDone ? 'bg-emerald-600' : 'bg-slate-200'}`} aria-hidden="true" />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <p className="mb-2 font-display text-[11px] font-semibold uppercase tracking-wider text-slate-600">Tenant issue description</p>
                  <p className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-700">
                    {selected.description}
                  </p>
                </div>

                {/* Contractor assignment */}
                <FormInput
                  label="Assign technician or contractor"
                  type="text"
                  value={contractorInput}
                  onChange={(e) => setContractorInput(e.target.value)}
                  placeholder="e.g. Bijay Electricals, Ram Plumber"
                  leftIcon={<User className="h-4 w-4" aria-hidden="true" />}
                />

                {/* Schedule date */}
                <FormInput
                  label="Inspection or repair date"
                  type="date"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  leftIcon={<Clock className="h-4 w-4" aria-hidden="true" />}
                />

                {/* Landlord notes */}
                <FormTextarea
                  label="Landlord internal resolution notes"
                  rows={3}
                  maxChars={500}
                  value={landlordNotes}
                  onChange={(e) => setLandlordNotes(e.target.value)}
                  placeholder="Document parts replaced, contractor invoices, or follow-up notes…"
                />
          </div>
        )}
      </ModernModal>
    </div>
  );
}
