/**
 * PaymentsView Component — Clean Light Financial Ledger
 *
 * Resident Financial Hub with:
 * - Upcoming billing cycle alert banner with direct payment CTA
 * - Segmented invoice filters (All, Pending, Completed)
 * - Crisp white card ledger table with status pills
 * - Instant digital receipt viewer trigger
 */

import { useState } from 'react';
import { CreditCard, CheckCircle2, FileText, ArrowUpRight } from 'lucide-react';
import { ShimmerButton, FilterTabs, StatusPill } from '@/components/ui';
import type { PaymentRecord } from '@/types/tenant';

interface PaymentsViewProps {
  payments: PaymentRecord[];
  onOpenPayModal: (payment: PaymentRecord) => void;
  onViewReceipt: (payment: PaymentRecord) => void;
}

export function PaymentsView({
  payments,
  onOpenPayModal,
  onViewReceipt,
}: PaymentsViewProps) {
  const [filter, setFilter] = useState<'ALL' | 'PAID' | 'PENDING'>('ALL');

  const pendingPayment = payments.find((p) => p.status === 'PENDING');
  const filtered = filter === 'ALL' ? payments : payments.filter((p) => p.status === filter);

  return (
    <div className="space-y-6">
      {/* Editorial Settlement Ledger Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-end sm:p-6">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
            Financial Settlement &amp; Receipts
          </span>
          <h2 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[#0B1B2B] sm:text-3xl">
            Rent and payments ledger
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Track monthly billing cycles, verified eSewa / Khalti digital receipts, and refundable deposits.
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
          <span className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 font-semibold text-[#0B1B2B]">
            eSewa · Khalti · ConnectIPS
          </span>
        </div>
      </div>

      {/* Top Banner: Upcoming Due */}
      {pendingPayment ? (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#2196F3]/30 bg-gradient-to-r from-[#EFF6FF] via-white to-[#F8FAFC] p-5 shadow-xs sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0B1B2B] text-white shadow-sm">
              <CreditCard className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <span className="block font-mono text-[11px] font-semibold uppercase tracking-widest text-[#1565C0]">
                Upcoming Rent Invoice · {pendingPayment.billingMonth}
              </span>
              <div className="mt-0.5 font-serif text-2xl font-bold tabular-nums tracking-tight text-[#0B1B2B] sm:text-3xl">
                NPR {pendingPayment.amount.toLocaleString()}
              </div>
              <p className="mt-0.5 font-mono text-[11px] text-slate-600">
                Due date: {pendingPayment.dueDate}
              </p>
            </div>
          </div>

          <ShimmerButton
            variant="primary"
            size="md"
            onClick={() => onOpenPayModal(pendingPayment)}
            rightIcon={<ArrowUpRight className="w-4 h-4" />}
            className="self-start sm:self-center"
          >
            Pay with eSewa / Khalti
          </ShimmerButton>
        </div>
      ) : (
        <div className="rounded-2xl p-5 flex items-center gap-3.5 bg-emerald-50 border border-emerald-200/90">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="text-xs">
            <span className="font-bold text-emerald-900 block text-sm">
              All Rent Invoices Settled
            </span>
            <span className="text-emerald-700">
              You have no pending dues for the current billing cycle.
            </span>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center justify-between pt-1">
        <FilterTabs
          tabs={[
            { id: 'ALL', label: 'All Invoices', count: payments.length },
            {
              id: 'PENDING',
              label: 'Pending',
              count: payments.filter((p) => p.status === 'PENDING').length,
            },
            {
              id: 'PAID',
              label: 'Completed',
              count: payments.filter((p) => p.status === 'PAID').length,
            },
          ]}
          activeId={filter}
          onChange={(id) => setFilter(id as 'ALL' | 'PAID' | 'PENDING')}
        />

        <span className="text-xs font-medium text-slate-600">
          {filtered.length} records
        </span>
      </div>

      {/* Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 bg-slate-50 border-b border-slate-200/80">
              <tr>
                <th className="py-3.5 px-5">Invoice Reference</th>
                <th className="py-3.5 px-4">Billing Month</th>
                <th className="py-3.5 px-4">Due Date</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Method</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/75 transition-colors">
                  <td className="py-3.5 px-5 font-mono font-semibold text-blue-700">
                    {item.invoiceNumber}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900">{item.billingMonth}</td>
                  <td className="py-3.5 px-4 text-slate-500">{item.dueDate}</td>
                  <td className="py-3.5 px-4 font-bold text-slate-900">
                    NPR {item.amount.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">{item.paymentMethod ?? '—'}</td>
                  <td className="py-3.5 px-4">
                    <StatusPill
                      size="sm"
                      variant={
                        item.status === 'PAID'
                          ? 'success'
                          : item.status === 'PENDING'
                          ? 'warning'
                          : 'danger'
                      }
                    >
                      {item.status}
                    </StatusPill>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    {item.status === 'PAID' ? (
                      <ShimmerButton
                        variant="ghost"
                        size="sm"
                        onClick={() => onViewReceipt(item)}
                        leftIcon={<FileText className="w-3.5 h-3.5" />}
                      >
                        Receipt
                      </ShimmerButton>
                    ) : (
                      <ShimmerButton
                        variant="primary"
                        size="sm"
                        onClick={() => onOpenPayModal(item)}
                      >
                        Pay Now
                      </ShimmerButton>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-xs text-slate-500">
                    No payments found matching this filter
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
