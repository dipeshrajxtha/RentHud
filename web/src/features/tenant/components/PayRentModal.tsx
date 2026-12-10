/**
 * PayRentModal — Nepali payment gateway selection and rent settlement.
 *
 * Supports eSewa, Khalti, ConnectIPS, card, and manual bank deposit.
 * Presentation is light-only; all payment logic is unchanged.
 */

import { useState } from 'react';
import { CheckCircle2, ShieldCheck, ArrowRight, CreditCard } from 'lucide-react';
import type { PaymentRecord } from '@/types/tenant';
import { useAuth } from '@/features/auth/AuthContext';
import { tenantService } from '@/features/tenant/tenant.service';
import { ModernModal, ShimmerButton, StatusPill } from '@/components/ui';

interface PayRentModalProps {
  payment: PaymentRecord | null;
  onClose: () => void;
  onPaymentSuccess: (paidPayment: PaymentRecord) => void;
}

type PaymentMethodType = PaymentRecord['paymentMethod'];

const PAYMENT_METHODS: { id: PaymentMethodType; name: string; tag: string }[] = [
  { id: 'eSewa', name: 'eSewa mobile wallet', tag: 'Instant wallet settlement' },
  { id: 'Khalti', name: 'Khalti digital wallet', tag: 'Instant wallet settlement' },
  { id: 'ConnectIPS', name: 'ConnectIPS bank transfer', tag: 'Direct NCHL transfer' },
  { id: 'Card', name: 'Debit or credit card', tag: 'Visa and Mastercard' },
  { id: 'Bank Transfer', name: 'Manual bank deposit', tag: 'Upload a deposit voucher' },
];

export function PayRentModal({ payment, onClose, onPaymentSuccess }: PayRentModalProps) {
  const { accessToken } = useAuth();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType>('eSewa');
  const [isProcessing, setIsProcessing] = useState(false);
  const [completedPayment, setCompletedPayment] = useState<PaymentRecord | null>(null);

  if (!payment) return null;

  const handlePay = async () => {
    if (isProcessing) return;
    setIsProcessing(true);

    try {
      const txId = `TX-${Date.now().toString(36).toUpperCase()}-${Math.random()
        .toString(36)
        .substring(2, 6)
        .toUpperCase()}`;
      const res = await tenantService.payRent(payment.id, selectedMethod, txId, accessToken);
      setCompletedPayment(res);
      onPaymentSuccess(res);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <ModernModal
      isOpen={Boolean(payment)}
      onClose={onClose}
      maxWidth="md"
      title={
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-lg font-bold text-slate-950">Pay rent</span>
          <StatusPill variant="info" size="sm">
            Escrow protected
          </StatusPill>
        </div>
      }
      subtitle={
        <span className="font-mono text-[11px] text-slate-500">{payment.invoiceNumber}</span>
      }
      footer={
        completedPayment ? (
          <ShimmerButton variant="primary" size="md" onClick={onClose} className="w-full justify-center">
            View payments ledger
          </ShimmerButton>
        ) : (
          <>
            <button type="button" onClick={onClose} className="btn-secondary justify-center">
              Cancel
            </button>
            <ShimmerButton
              type="button"
              variant="primary"
              size="md"
              isLoading={isProcessing}
              loadingText="Processing…"
              onClick={handlePay}
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              Pay NPR {payment.amount.toLocaleString()}
            </ShimmerButton>
          </>
        )
      }
    >
      {completedPayment ? (
        <div className="space-y-4 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50">
            <CheckCircle2 className="h-7 w-7 text-emerald-700" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-lg font-bold text-slate-950">Payment recorded</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Your rent payment of{' '}
              <strong className="font-mono text-slate-900">
                NPR {completedPayment.amount.toLocaleString()}
              </strong>{' '}
              for {completedPayment.billingMonth} has been completed and verified.
            </p>
          </div>

          <dl className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-left text-xs">
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Transaction ID</dt>
              <dd className="truncate font-mono font-semibold text-slate-900">
                {completedPayment.transactionId}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Payment method</dt>
              <dd className="font-medium text-slate-800">{completedPayment.paymentMethod}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Date cleared</dt>
              <dd className="font-medium text-slate-800">{completedPayment.paidDate}</dd>
            </div>
          </dl>
        </div>
      ) : (
        <div className="space-y-4 text-xs">
          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-600">Base rent ({payment.billingMonth})</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                NPR {payment.amount.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-600">Platform escrow fee</span>
              <span className="font-mono font-semibold text-emerald-800">Free</span>
            </div>
            <div className="flex items-baseline justify-between gap-3 border-t border-slate-200 pt-2.5">
              <span className="font-display text-sm font-bold text-slate-950">Total payable</span>
              <span className="font-mono text-lg font-bold tabular-nums text-slate-950">
                NPR {payment.amount.toLocaleString()}
              </span>
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <CreditCard className="h-4 w-4 text-slate-500" aria-hidden="true" />
              Choose a payment method
            </legend>

            <div className="space-y-2">
              {PAYMENT_METHODS.map((method) => {
                const isSelected = selectedMethod === method.id;

                return (
                  <label
                    key={method.id}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border p-3 transition-colors focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-2 ${
                      isSelected
                        ? 'border-blue-300 bg-blue-50/60'
                        : 'border-slate-200 bg-white hover:border-slate-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment-method"
                      value={method.id}
                      checked={isSelected}
                      onChange={() => setSelectedMethod(method.id)}
                      className="sr-only"
                    />
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-[11px] font-bold ${
                          isSelected
                            ? 'border-blue-200 bg-blue-600 text-white'
                            : 'border-slate-200 bg-slate-100 text-slate-700'
                        }`}
                        aria-hidden="true"
                      >
                        {(method.id ?? 'Pay')[0]}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-slate-900">
                          {method.name}
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-slate-500">
                          {method.tag}
                        </span>
                      </span>
                    </span>

                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                        isSelected ? 'border-blue-600 bg-blue-600' : 'border-slate-300 bg-white'
                      }`}
                      aria-hidden="true"
                    >
                      {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>
              256-bit encrypted settlement with an instant, tax-compliant receipt. RentHub never asks
              for your bank PIN.
            </span>
          </p>
        </div>
      )}
    </ModernModal>
  );
}
