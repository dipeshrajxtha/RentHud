/**
 * LandlordDisputesView — Clean Light Modern Portal
 *
 * Legal Dispute Mediation Center (Muluki Civil Code 2074 § 398)
 * Connected to live tenancy dispute arbitration records.
 */

import React from 'react';
import { motion } from 'motion/react';
import {
  Scale, AlertCircle, Clock, CheckCircle2, XCircle,
  FileText, DollarSign, ExternalLink, ChevronRight, ShieldAlert,
} from 'lucide-react';
import type { LandlordDispute, TenancyDisputeStatus } from '@/types/landlord';
import { StatusPill, type StatusPillVariant } from '@/components/ui';

interface LandlordDisputesViewProps {
  disputes: LandlordDispute[];
  loading: boolean;
}

const DISPUTE_STATUS_CONFIG: Record<
  TenancyDisputeStatus,
  { label: string; variant: StatusPillVariant; icon: React.ElementType }
> = {
  OPEN: { label: 'Open Claim', variant: 'warning', icon: AlertCircle },
  IN_MEDIATION: { label: 'In Arbitration', variant: 'info', icon: Clock },
  RESOLVED_MUTUAL: { label: 'Mutual Settlement', variant: 'success', icon: CheckCircle2 },
  RESOLVED_ARBITRATED: { label: 'Tribunal Award', variant: 'success', icon: CheckCircle2 },
  ESCALATED: { label: 'Escalated to Court', variant: 'danger', icon: XCircle },
};

export function LandlordDisputesView({ disputes, loading }: LandlordDisputesViewProps) {
  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((i) => <div key={i} className="h-32 rounded-xl border border-slate-200 bg-white" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Editorial Tribunal Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-end sm:p-6">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muluki Civil Code 2074 § 398</span>
          </div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#0B1B2B] sm:text-3xl">
            Legal disputes and mediation
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
            Digital arbitration tribunal records and formal tenancy claims.
          </p>
        </div>
      </div>

      {/* Legal statutory banner */}
      <div className="flex gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-blue-900">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
        <div className="text-xs leading-relaxed">
          <strong className="font-semibold text-blue-950">§ 398 — Dispute resolution:</strong> Any dispute arising from a tenancy agreement shall first be referred to RentHub's structured digital mediation process. If mutual settlement is not reached within 30 days, both parties receive a certified claim statement for submission to the Kathmandu District Court.
        </div>
      </div>

      {/* Disputes list */}
      {disputes.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl text-center py-20 px-6">
          <Scale className="w-12 h-12 text-slate-500 mx-auto mb-3" />
          <p className="font-semibold text-base text-slate-800 font-display">
            No legal disputes on record
          </p>
          <p className="text-xs mt-1 max-w-sm mx-auto text-slate-500">
            All tenancy agreements are currently in good standing with zero active claims or arbitration notices.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {disputes.map((dispute) => {
            const cfg = DISPUTE_STATUS_CONFIG[dispute.status] ?? DISPUTE_STATUS_CONFIG['OPEN'];
            const StatusIcon = cfg.icon;

            return (
              <motion.div
                key={dispute.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md hover:border-slate-300 transition-all"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-700">
                    <StatusIcon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1.5">
                      <StatusPill variant={cfg.variant} size="sm">
                        {cfg.label}
                      </StatusPill>
                      <StatusPill variant="neutral" size="sm">
                        {dispute.category.replace(/_/g, ' ')}
                      </StatusPill>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 font-display">
                      {dispute.title}
                    </h3>
                    <p className="text-xs mt-1 leading-relaxed text-slate-500">
                      {dispute.description}
                    </p>

                    <div className="flex items-center gap-4 sm:gap-6 mt-3 flex-wrap">
                      {dispute.propertyTitle && (
                        <span className="flex items-center gap-1.5 text-xs text-slate-500">
                          <FileText className="w-3.5 h-3.5 text-blue-600" />
                          {dispute.propertyTitle}
                          {dispute.unitIdentifier && ` — ${dispute.unitIdentifier}`}
                        </span>
                      )}
                      {dispute.claimAmount > 0 && (
                        <span className="flex items-center gap-1.5 text-xs text-rose-600 font-semibold font-display">
                          <DollarSign className="w-3.5 h-3.5" />
                          Claimed Damages: NPR {dispute.claimAmount.toLocaleString()}
                        </span>
                      )}
                      <span className="text-xs text-slate-500">
                        Filed on {new Date(dispute.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    {dispute.resolutionSummary && (
                      <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 w-full">
                        <p className="text-xs">
                          <strong>Arbitration Settlement:</strong> {dispute.resolutionSummary}
                        </p>
                      </div>
                    )}

                    {dispute.evidenceUrls && dispute.evidenceUrls.length > 0 && (
                      <div className="mt-3 flex gap-2 flex-wrap">
                        {dispute.evidenceUrls.slice(0, 3).map((url, i) => (
                          <a
                            key={i}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                          >
                            Evidence Doc #{i + 1}
                            <ExternalLink className="w-3 h-3 text-blue-600" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Help card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 font-display">
            Need to file a formal claim under § 398?
          </h3>
          <p className="text-xs mt-1 text-slate-500">
            To dispute non-payment of rent, structural property damage, or unlawful subletting, initiate a claim from the Tenancies & Leases tab.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-blue-600 font-semibold shrink-0">
          <span>Navigate to Leases</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
}
