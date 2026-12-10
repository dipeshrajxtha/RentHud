/**
 * TenantDashboard — Modern Airbnb & Zillow Inspired Light Portal
 *
 * Design Language: Clean White + Soft Slate + Vibrant RentHub Blue
 *   - Intuitive top navigation tabs (Airbnb category-style navigation)
 *   - Quick status bar showing resident or house-hunting state
 *   - Live real-time stats overview
 *   - Responsive mobile navigation with bottom thumb bar
 *   - Zero dark mode: bright, airy, clean typography with high contrast
 *
 * Real-time data: Live from PostgreSQL via tenantService / API
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import NumberFlow from '@number-flow/react';
import { ModernModal, SpotlightCard } from '@/components/ui';
import {
  SpatialBlueprintSvg,
  WebGLDaylightMesh,
  LottieStatusBadge,
} from '@/components/creative';
import { useAuth } from '@/features/auth/AuthContext';
import { RentHubLogo } from '@/components/common/RentHubLogo';
import { tenantService } from '@/features/tenant/tenant.service';
import type {
  PropertyListing,
  UnitDetail,
  RentalApplication,
  LeaseAgreement,
  PaymentRecord,
  MaintenanceRequest,
  TenancyDispute,
  SearchFilters,
} from '@/types/tenant';

// Child components
import { PropertySearchBar, type ViewMode } from '@/features/tenant/components/PropertySearchBar';
import { PropertyMapView } from '@/features/tenant/components/PropertyMapView';
import { PropertyFiltersDrawer } from '@/features/tenant/components/PropertyFiltersDrawer';
import { PropertyCard } from '@/features/tenant/components/PropertyCard';
import { PropertyDetailsModal } from '@/features/tenant/components/PropertyDetailsModal';
import { evaluateSurveyMatch, type SurveyMatchResult } from '@/features/tenant/utils/surveyMatcher';
import { RentalApplicationModal } from '@/features/tenant/components/RentalApplicationModal';
import { ApplicationTrackingView } from '@/features/tenant/components/ApplicationTrackingView';
import { TenancyDashboardView } from '@/features/tenant/components/TenancyDashboardView';
import { LeaseAgreementModal } from '@/features/tenant/components/LeaseAgreementModal';
import { EarlyTerminationModal } from '@/features/tenant/components/EarlyTerminationModal';
import { PaymentsView } from '@/features/tenant/components/PaymentsView';
import { PayRentModal } from '@/features/tenant/components/PayRentModal';
import { ReceiptModal } from '@/features/tenant/components/ReceiptModal';
import { MaintenanceView } from '@/features/tenant/components/MaintenanceView';
import { NewMaintenanceModal } from '@/features/tenant/components/NewMaintenanceModal';
import { DisputesView } from '@/features/tenant/components/DisputesView';
import { NewDisputeModal } from '@/features/tenant/components/NewDisputeModal';
import { SavedPropertiesView } from '@/features/tenant/components/SavedPropertiesView';
import { ProfileSettingsView } from '@/features/tenant/components/ProfileSettingsView';
import { KycStatusBanner } from '@/components/common/KycStatusBanner';
import { KycSubmissionModal } from '@/components/common/KycSubmissionModal';
import { kycService, type KycSubmissionData } from '@/features/kyc/kyc.service';
import { RecommendedPropertiesPopup } from '@/features/tenant/components/RecommendedPropertiesPopup';

import { useNavigate } from 'react-router-dom';
import {
  Compass,
  Heart,
  FileText,
  Home,
  CreditCard,
  Wrench,
  Scale,
  Settings,
  Menu,
  LogOut,
  Bell,
  Building2,
  AlertTriangle,
  ShieldCheck,
  ChevronDown,
} from 'lucide-react';

export type TenantTab =
  | 'discover'
  | 'saved'
  | 'applications'
  | 'tenancy'
  | 'payments'
  | 'maintenance'
  | 'disputes'
  | 'settings';

interface StatCardProps {
  label: string;
  value: string | number;
  sub: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  onClick?: () => void;
}

function StatCard({ label, value, sub, icon: Icon, iconBg, iconColor, onClick }: StatCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-[#2196F3]/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2196F3] focus-visible:ring-offset-2 sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
          {label}
        </span>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${iconBg} ${iconColor}`}>
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>
      <div className="font-serif text-2xl font-semibold tabular-nums tracking-tight text-[#0B1B2B] sm:text-[1.7rem]">
        {typeof value === 'number' ? <NumberFlow value={value} /> : value}
      </div>
      <div className="mt-1 truncate text-xs leading-relaxed text-slate-500">
        {sub}
      </div>
    </button>
  );
}

export function TenantDashboard() {
  const { user, accessToken, signOut } = useAuth();
  const reduceMotion = useReducedMotion();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TenantTab>('discover');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  // Real-time Data
  const [properties, setProperties] = useState<PropertyListing[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [applications, setApplications] = useState<RentalApplication[]>([]);
  const [leases, setLeases] = useState<LeaseAgreement[]>([]);
  const [activeLease, setActiveLease] = useState<LeaseAgreement | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [maintenanceTickets, setMaintenanceTickets] = useState<MaintenanceRequest[]>([]);
  const [disputes, setDisputes] = useState<TenancyDispute[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTenancyWarning, setActiveTenancyWarning] = useState(false);

  // Filters
  const [filters, setFilters] = useState<SearchFilters>({
    searchQuery: '',
    city: 'All',
    minRent: 0,
    maxRent: 0,
    bedrooms: 'all',
    bathrooms: 'all',
    amenities: [],
    sortBy: 'recommended',
    verifiedOnly: false,
    radiusKm: undefined,
    centerCoords: { latitude: 27.708, longitude: 85.32 },
  });
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);

  // Modals
  const [selectedPropertyDetails, setSelectedPropertyDetails] = useState<PropertyListing | null>(null);
  const [applyModalData, setApplyModalData] = useState<{ property: PropertyListing; unit: UnitDetail } | null>(null);
  const [isLeaseModalOpen, setIsLeaseModalOpen] = useState(false);
  const [selectedLeaseForModal, setSelectedLeaseForModal] = useState<LeaseAgreement | null>(null);
  const [isEarlyTerminationModalOpen, setIsEarlyTerminationModalOpen] = useState(false);
  const [selectedPaymentForPay, setSelectedPaymentForPay] = useState<PaymentRecord | null>(null);
  const [selectedPaymentForReceipt, setSelectedPaymentForReceipt] = useState<PaymentRecord | null>(null);
  const [isNewMaintenanceModalOpen, setIsNewMaintenanceModalOpen] = useState(false);
  const [isNewDisputeModalOpen, setIsNewDisputeModalOpen] = useState(false);

  // KYC & Recommendations State
  const [myKyc, setMyKyc] = useState<KycSubmissionData | null>(null);
  const [isKycModalOpen, setIsKycModalOpen] = useState(false);
  const [kycWarningOpen, setKycWarningOpen] = useState(false);
  const [isRecommendationsOpen, setIsRecommendationsOpen] = useState(false);

  const loadKyc = useCallback(async () => {
    if (!accessToken) return;
    try {
      const kyc = await kycService.getMyKyc(accessToken);
      setMyKyc(kyc);
    } catch (err) {
      console.error('Failed to load KYC:', err);
    }
  }, [accessToken]);

  useEffect(() => {
    void loadKyc();
  }, [loadKyc]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [props, saved, apps, leases, pmts, maint, disps] = await Promise.all([
        tenantService.getProperties(filters),
        Promise.resolve(tenantService.getSavedPropertyIds()),
        tenantService.getApplications(accessToken),
        tenantService.getLeases(accessToken),
        tenantService.getPayments(accessToken),
        tenantService.getMaintenanceRequests(accessToken),
        tenantService.getDisputes(accessToken),
      ]);
      setProperties(props);
      setSavedIds(saved);
      setApplications(apps);
      setLeases(leases);
      // Prioritize active tenancy first, then pending signature (never stale historical leases)
      const active =
        leases.find((l) => l.status === 'active') ||
        leases.find((l) => l.status === 'pending_signature') ||
        null;
      setActiveLease(active);
      setPayments(pmts);
      setMaintenanceTickets(maint);
      setDisputes(disps);
    } finally {
      setIsLoading(false);
    }
  }, [filters, accessToken]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const hasActiveRental = Boolean(
    (activeLease && activeLease.status === 'active') ||
    leases.some((l) => l.status === 'active')
  );

  // If tenant already rented a house, ensure recommendations popup stays closed
  useEffect(() => {
    if (hasActiveRental) {
      setIsRecommendationsOpen(false);
    }
  }, [hasActiveRental]);

  const handleToggleSave = (id: string) => {
    const isNowSaved = tenantService.toggleSaveProperty(id);
    setSavedIds((prev) => (isNowSaved ? [id, ...prev] : prev.filter((p) => p !== id)));
  };

  const savedProperties = useMemo(
    () => properties.filter((p) => savedIds.includes(p.id)),
    [properties, savedIds]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.city !== 'All') count++;
    if (filters.minRent > 0) count++;
    if (filters.maxRent > 0) count++;
    if (filters.bedrooms !== 'all') count++;
    if (filters.bathrooms !== 'all') count++;
    if (filters.amenities.length > 0) count += filters.amenities.length;
    if (filters.verifiedOnly) count++;
    if (filters.radiusKm) count++;
    return count;
  }, [filters]);

  const handleResetFilters = () =>
    setFilters({
      searchQuery: '',
      city: 'All',
      minRent: 0,
      maxRent: 0,
      bedrooms: 'all',
      bathrooms: 'all',
      amenities: [],
      sortBy: 'recommended',
      verifiedOnly: false,
      radiusKm: undefined,
      centerCoords: { latitude: 27.708, longitude: 85.32 },
    });

  const handleInitiateApply = (property: PropertyListing, unit?: UnitDetail) => {
    // KYC Verification Guard: Unverified tenants cannot apply for properties
    if (!myKyc || myKyc.status !== 'approved') {
      setKycWarningOpen(true);
      return;
    }
    // Prevent duplicate booking if tenant already has an active or pending tenancy
    const blockingLease = leases.find(
      (l) => l.status === 'active' || l.status === 'pending_signature'
    );
    if (blockingLease) {
      setActiveTenancyWarning(true);
      return;
    }
    const targetUnit =
      unit ||
      property.units.find((u) => u.availabilityStatus === 'AVAILABLE') ||
      property.units[0];
    if (targetUnit) {
      setApplyModalData({ property, unit: targetUnit });
    }
  };

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      navigate('/login', { replace: true });
    }
  }

  useEffect(() => {
    if ((user as any)?.preferences) {
      tenantService.syncPreferencesFromUser((user as any).preferences);
    }
  }, [user]);

  const userPreferences = tenantService.getPreferences();

  const surveyMatches = useMemo(() => {
    const map = new Map<string, SurveyMatchResult>();
    for (const p of properties) {
      map.set(p.id, evaluateSurveyMatch(p, userPreferences));
    }
    return map;
  }, [properties, userPreferences]);

  const recommendedProperties = useMemo(() => {
    if (!userPreferences || hasActiveRental) return [];
    // Prioritize properties matching at least 60%, sorted descending by match score
    return properties
      .map((p) => ({ property: p, score: surveyMatches.get(p.id)?.matchScore ?? 0 }))
      .filter((item) => item.score >= 60)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.property);
  }, [properties, surveyMatches, userPreferences, hasActiveRental]);

  const pendingPayments = payments.filter((p) => p.status === 'PENDING').length;
  const pendingApps = applications.filter((a) => a.status === 'pending').length;
  const openMaintenance = maintenanceTickets.filter((m) => m.status !== 'RESOLVED').length;
  const totalAlerts = pendingPayments + pendingApps + openMaintenance;

  const NAV_TABS: {
    id: TenantTab;
    label: string;
    icon: React.ElementType;
    badge?: number;
    badgeVariant?: 'blue' | 'rose' | 'amber' | 'emerald';
  }[] = [
    { id: 'discover', label: 'Explore', icon: Compass },
    { id: 'saved', label: 'Saved', icon: Heart, badge: savedIds.length, badgeVariant: 'rose' },
    { id: 'applications', label: 'Applications', icon: FileText, badge: pendingApps, badgeVariant: 'amber' },
    { id: 'tenancy', label: 'Resident Hub', icon: Home },
    { id: 'payments', label: 'Rent & Payments', icon: CreditCard, badge: pendingPayments, badgeVariant: 'blue' },
    { id: 'maintenance', label: 'Maintenance', icon: Wrench, badge: openMaintenance, badgeVariant: 'amber' },
    { id: 'disputes', label: 'Disputes', icon: Scale },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const PRIMARY_TAB_IDS: TenantTab[] = ['discover', 'saved', 'applications', 'tenancy', 'payments'];
  const primaryTabs = NAV_TABS.filter((tab) => PRIMARY_TAB_IDS.includes(tab.id));
  const secondaryTabs = NAV_TABS.filter((tab) => !PRIMARY_TAB_IDS.includes(tab.id));
  const activeSecondaryTab = secondaryTabs.find((tab) => tab.id === activeTab);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      {/* ── TOP GLOBAL HEADER BAR (Airbnb-grade) ────────────────────────── */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90 h-16">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Brand logo & portal badge */}
          <div className="flex items-center gap-3">
            <RentHubLogo variant="original" className="h-7" />
            <span className="hidden sm:inline-flex items-center rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#132d45]">
              Resident Portal
            </span>
          </div>

          {/* Center: current context */}
          <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-700 md:flex">
            {activeLease?.status === 'active' ? (
              <>
                <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
                <span>
                  Resident at <strong className="text-slate-900">{activeLease.propertyTitle}</strong> ({activeLease.unitIdentifier})
                </span>
              </>
            ) : activeLease?.status === 'pending_signature' ? (
              <>
                <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
                <span>
                  Lease awaiting signature at <strong className="text-slate-900">{activeLease.propertyTitle}</strong>
                </span>
              </>
            ) : (
              <>
                <Compass className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                <span>Exploring rentals in Kathmandu Valley</span>
              </>
            )}
          </div>

          {/* Right: quick actions, profile, sign out */}
          <div className="flex items-center gap-2 sm:gap-3">
            {totalAlerts > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (pendingPayments > 0) setActiveTab('payments');
                  else if (openMaintenance > 0) setActiveTab('maintenance');
                  else if (pendingApps > 0) setActiveTab('applications');
                }}
                className="relative flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                aria-label={`${totalAlerts} pending action${totalAlerts === 1 ? '' : 's'}`}
              >
                <Bell className="h-5 w-5" aria-hidden="true" />
                <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[11px] font-bold text-white">
                  {totalAlerts > 9 ? '9+' : totalAlerts}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="flex min-h-11 items-center gap-2 rounded-full py-1 pl-1 pr-2.5 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:pr-3"
              aria-label="Open profile and settings"
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt=""
                  className="h-8 w-8 rounded-full object-cover ring-2 ring-blue-500/20"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                  {user?.name?.[0] ?? 'T'}
                </div>
              )}
              <div className="hidden text-left sm:block">
                <span className="block max-w-[120px] truncate text-xs font-semibold leading-tight text-slate-900">
                  {user?.name}
                </span>
                <span className="text-[11px] font-medium text-slate-500">Tenant</span>
              </div>
            </button>

            {!hasActiveRental && (
              <button
                type="button"
                onClick={() => setIsRecommendationsOpen(true)}
                className="hidden min-h-10 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 lg:inline-flex"
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Recommended</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="hidden min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-60 sm:px-3 md:inline-flex"
              aria-label="Sign out of RentHub"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{signingOut ? 'Signing out…' : 'Sign out'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 md:hidden"
              aria-label="Open more sections"
              aria-expanded={mobileMenuOpen}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* ── PRIMARY NAVIGATION (desktop) ─────────────────────────────────── */}
      <nav aria-label="Tenant portal sections" className="sticky top-16 z-20 hidden border-b border-slate-200 bg-white shadow-xs md:block">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-1.5 py-2">
            {primaryTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative inline-flex min-h-9 items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 font-heading text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2196F3] ${
                    isActive
                      ? 'text-[#0B1B2B]'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B1B2B]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="tenant-desktop-nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-lg border border-blue-200 bg-blue-50/90"
                      aria-hidden="true"
                    />
                  )}
                  <Icon className={`relative z-10 h-4 w-4 ${isActive ? 'text-[#1565C0]' : 'text-slate-500'}`} aria-hidden="true" />
                  <span className="relative z-10">{tab.label}</span>

                  {tab.badge !== undefined && tab.badge > 0 && (
                    <span
                      className={`relative z-10 rounded-full px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                        isActive
                          ? 'bg-[#0B1B2B] text-white'
                          : tab.badgeVariant === 'rose'
                          ? 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200'
                          : tab.badgeVariant === 'amber'
                          ? 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200'
                          : 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="relative ml-auto">
              <button
                type="button"
                onClick={() => setMoreMenuOpen((open) => !open)}
                aria-expanded={moreMenuOpen}
                aria-haspopup="true"
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  activeSecondaryTab
                    ? 'bg-blue-50 text-blue-800 ring-1 ring-inset ring-blue-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>{activeSecondaryTab ? activeSecondaryTab.label : 'More'}</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${moreMenuOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>

              {moreMenuOpen && (
                <>
                  <button
                    type="button"
                    className="fixed inset-0 z-30 cursor-default"
                    tabIndex={-1}
                    aria-label="Close more menu"
                    onClick={() => setMoreMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-40 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                    {secondaryTabs.map((tab) => {
                      const Icon = tab.icon;
                      const isActive = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setActiveTab(tab.id);
                            setMoreMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                            isActive
                              ? 'bg-blue-50 text-blue-800'
                              : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                            {tab.label}
                          </span>
                          {tab.badge !== undefined && tab.badge > 0 && (
                            <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-inset ring-amber-200">
                              {tab.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* ── MOBILE "MORE" SHEET ──────────────────────────────────────────── */}
      <ModernModal
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="More sections"
        subtitle="Applications, maintenance, disputes, and account settings"
        maxWidth="md"
        footer={
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex w-full min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        }
      >
        <div className="space-y-1">
          {NAV_TABS.filter(
            (tab) => !['discover', 'saved', 'tenancy', 'payments'].includes(tab.id)
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setMobileMenuOpen(false);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3.5 py-3 text-left text-sm font-semibold transition-colors ${
                  isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {tab.label}
                </span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </ModernModal>

      {/* ── LOADING PROGRESS SHIMMER ────────────────────────────────────── */}
      {isLoading && (
        <div
          className="h-0.5 overflow-hidden bg-slate-200"
          role="progressbar"
          aria-label="Loading dashboard data"
        >
          {reduceMotion ? (
            <div className="h-full w-1/3 bg-blue-600" />
          ) : (
            <motion.div
              className="h-full bg-blue-600"
              initial={{ x: '-100%' }}
              animate={{ x: '100%' }}
              transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
            />
          )}
        </div>
      )}

      {/* ── MAIN CONTENT WORKSPACE ───────────────────────────────────────── */}
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 pb-24 sm:px-6 sm:py-8 md:pb-8 lg:px-8">
        {/* KYC Verification Status Banner */}
        <KycStatusBanner
          kycStatus={myKyc ? myKyc.status : 'none'}
          rejectionReason={myKyc?.rejectionReason}
          onStartKyc={() => setIsKycModalOpen(true)}
          isLandlord={false}
        />
        {/* STATS OVERVIEW CARDS (Visible on Explore & Resident Hub) */}
        {(activeTab === 'discover' || activeTab === 'tenancy') && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Available Listings"
              value={properties.length}
              sub="Across Kathmandu Valley"
              icon={Building2}
              iconBg="bg-blue-50"
              iconColor="text-blue-600"
              onClick={() => setActiveTab('discover')}
            />
            <StatCard
              label="Saved Wishlist"
              value={savedIds.length}
              sub="Saved for instant apply"
              icon={Heart}
              iconBg="bg-rose-50"
              iconColor="text-rose-600"
              onClick={() => setActiveTab('saved')}
            />
            <StatCard
              label="My Applications"
              value={applications.length}
              sub={`${pendingApps} pending landlord review`}
              icon={FileText}
              iconBg="bg-amber-50"
              iconColor="text-amber-600"
              onClick={() => setActiveTab('applications')}
            />
            <StatCard
              label="Resident Tenancy"
              value={activeLease ? 'Active' : 'No Lease'}
              sub={activeLease ? `${activeLease.propertyTitle} (#${activeLease.unitIdentifier})` : 'Explore available units'}
              icon={Home}
              iconBg="bg-emerald-50"
              iconColor="text-emerald-600"
              onClick={() => setActiveTab('tenancy')}
            />
          </div>
        )}

        {/* Personalization note (user-initiated actions only) */}
        {activeTab === 'discover' && userPreferences && !hasActiveRental && (
          <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
                <Compass className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Your feed follows your saved preferences</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  Homes that match your budget, household, and priority amenities appear first. You can change these any time.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3 pl-12 sm:pl-0">
              <button
                type="button"
                onClick={() => setIsRecommendationsOpen(true)}
                className="btn-secondary btn-sm"
              >
                View matches
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="text-xs font-semibold text-blue-800 underline decoration-blue-300 underline-offset-2 hover:text-blue-900"
              >
                Edit preferences
              </button>
            </div>
          </div>
        )}

        {/* ── TAB VIEWS SWITCHER ─────────────────────────────────────────── */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {/* 1. DISCOVER / EXPLORE TAB */}
            {activeTab === 'discover' && (
              <div className="space-y-6">
                {/* Editorial Spatial Discovery Hero */}
                <SpotlightCard className="overflow-hidden border-slate-200 p-0">
                  <div className="relative px-5 py-6 sm:px-7 sm:py-7">
                    <WebGLDaylightMesh intensity={0.42} />
                    <div className="relative z-10 grid gap-6 lg:grid-cols-12 lg:items-center">
                      <div className="space-y-3 lg:col-span-7">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <LottieStatusBadge label="Live PostGIS Registry" />
                          <span className="font-mono text-[11px] font-medium uppercase tracking-widest text-slate-500">
                            Kathmandu · Lalitpur · Bhaktapur
                          </span>
                        </div>
                        <h1 className="font-serif text-2xl font-semibold leading-tight tracking-tight text-[#0B1B2B] sm:text-3xl">
                          Verified homes ready for long-term living.
                        </h1>
                        <p className="max-w-xl text-xs leading-relaxed text-slate-600 sm:text-sm">
                          Browse properties inspected against ownership deeds, indexed by live PostGIS proximity, and governed under Muluki Civil Code 2074 lease protections.
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {(['All', 'Kathmandu', 'Lalitpur', 'Bhaktapur'] as const).map((cityName) => {
                            const selected = (filters.city || 'All') === cityName;
                            return (
                              <button
                                key={cityName}
                                type="button"
                                onClick={() => setFilters((prev) => ({ ...prev, city: cityName }))}
                                className={`rounded-lg border px-3 py-1.5 font-heading text-xs font-semibold transition-colors ${
                                  selected
                                    ? 'border-[#0B1B2B] bg-[#0B1B2B] text-white'
                                    : 'border-slate-200 bg-white/90 text-[#132d45] hover:border-[#2196F3] hover:text-[#1565C0]'
                                }`}
                              >
                                {cityName === 'All' ? 'All Valley' : cityName}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="hidden lg:block lg:col-span-5">
                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white/95 p-2 shadow-xs">
                          <SpatialBlueprintSvg className="h-36 w-full" />
                        </div>
                      </div>
                    </div>
                  </div>
                </SpotlightCard>

                <PropertySearchBar
                  filters={filters}
                  onChange={(updated) => setFilters((prev) => ({ ...prev, ...updated }))}
                  onOpenFilters={() => setIsFiltersOpen(true)}
                  activeFilterCount={activeFilterCount}
                  viewMode={viewMode}
                  onViewModeChange={(mode) => setViewMode(mode)}
                />

                {/* Results count header */}
                <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                  <span>
                    Showing <strong className="font-mono text-[#0B1B2B] font-bold">{properties.length}</strong> verified listings
                    {filters.city && filters.city !== 'All' ? ` in ${filters.city}` : ' across Kathmandu Valley'}
                  </span>
                  <span className="font-mono text-[11px]">Transparent NPR Monthly Rates</span>
                </div>

                {/* View Mode: Map / Split / Grid */}
                {viewMode === 'map' ? (
                  <PropertyMapView
                    properties={properties}
                    selectedPropertyId={selectedPropertyDetails?.id}
                    onSelectProperty={(p) => setSelectedPropertyDetails(p)}
                    onApplyProperty={(p) => handleInitiateApply(p)}
                    radiusKm={filters.radiusKm ?? 10}
                    onRadiusChange={(km) =>
                      setFilters((prev) => ({
                        ...prev,
                        radiusKm: km,
                        centerCoords: prev.centerCoords ?? { latitude: 27.708, longitude: 85.32 },
                      }))
                    }
                    centerCoords={filters.centerCoords}
                    onCenterChange={(coords) => setFilters((prev) => ({ ...prev, centerCoords: coords }))}
                  />
                ) : viewMode === 'split' ? (
                  <div className="grid lg:grid-cols-12 gap-6 items-start">
                    <div className="lg:col-span-6 space-y-4 max-h-[800px] overflow-y-auto pr-1">
                      {properties.map((property) => (
                        <PropertyCard
                          key={property.id}
                          property={property}
                          isSaved={savedIds.includes(property.id)}
                          onToggleSave={handleToggleSave}
                          onSelect={(p) => setSelectedPropertyDetails(p)}
                          onApply={(p) => handleInitiateApply(p)}
                          surveyMatch={surveyMatches.get(property.id)}
                        />
                      ))}
                    </div>
                    <div className="lg:col-span-6 sticky top-28">
                      <PropertyMapView
                        properties={properties}
                        selectedPropertyId={selectedPropertyDetails?.id}
                        onSelectProperty={(p) => setSelectedPropertyDetails(p)}
                        onApplyProperty={(p) => handleInitiateApply(p)}
                        radiusKm={filters.radiusKm ?? 10}
                        onRadiusChange={(km) =>
                          setFilters((prev) => ({
                            ...prev,
                            radiusKm: km,
                            centerCoords: prev.centerCoords ?? { latitude: 27.708, longitude: 85.32 },
                          }))
                        }
                        centerCoords={filters.centerCoords}
                        onCenterChange={(coords) => setFilters((prev) => ({ ...prev, centerCoords: coords }))}
                      />
                    </div>
                  </div>
                ) : properties.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-16 text-center max-w-md mx-auto space-y-4">
                    <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-100">
                      <Compass className="w-7 h-7" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">No Listings Match Filters</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Try broadening your budget range, changing the selected city, or resetting filters.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <div className="space-y-8">
                    {/* Recommended matches */}
                    {recommendedProperties.length > 0 && (
                      <section className="space-y-4 rounded-2xl border border-blue-200 bg-blue-50/50 p-5 sm:p-6">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
                              <Compass className="h-5 w-5" aria-hidden="true" />
                            </div>
                            <div>
                              <h2 className="font-display text-base font-bold text-slate-950">
                                Recommended for your preferences
                              </h2>
                              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                                Verified homes ordered by how well they match the choices you saved.
                              </p>
                            </div>
                          </div>
                          <span className="self-start rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-blue-800 sm:self-center">
                            {recommendedProperties.length} {recommendedProperties.length === 1 ? 'home' : 'homes'}
                          </span>
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                          {recommendedProperties.map((property) => (
                            <PropertyCard
                              key={`rec-${property.id}`}
                              property={property}
                              isSaved={savedIds.includes(property.id)}
                              onToggleSave={handleToggleSave}
                              onSelect={(p) => setSelectedPropertyDetails(p)}
                              onApply={(p) => handleInitiateApply(p)}
                              surveyMatch={surveyMatches.get(property.id)}
                            />
                          ))}
                        </div>
                      </section>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-base font-display font-bold text-slate-900">
                          All Available Rentals
                        </h3>
                        <span className="text-xs text-slate-500">
                          {properties.length} listings
                        </span>
                      </div>
                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {properties.map((property) => (
                          <PropertyCard
                            key={property.id}
                            property={property}
                            isSaved={savedIds.includes(property.id)}
                            onToggleSave={handleToggleSave}
                            onSelect={(p) => setSelectedPropertyDetails(p)}
                            onApply={(p) => handleInitiateApply(p)}
                            surveyMatch={surveyMatches.get(property.id)}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. SAVED HOMES / WISHLIST */}
            {activeTab === 'saved' && (
              <SavedPropertiesView
                savedProperties={savedProperties}
                onToggleSave={handleToggleSave}
                onSelectProperty={(p) => setSelectedPropertyDetails(p)}
                onApplyProperty={(p) => handleInitiateApply(p)}
                onBrowseMore={() => setActiveTab('discover')}
              />
            )}

            {/* 3. APPLICATIONS TRACKING */}
            {activeTab === 'applications' && (
              <ApplicationTrackingView
                applications={applications}
                leases={leases}
                activeLease={activeLease}
                onRefresh={loadData}
                onOpenLeaseModal={(leaseToOpen) => {
                  setSelectedLeaseForModal(leaseToOpen ?? activeLease);
                  setIsLeaseModalOpen(true);
                }}
                onNavigateToResidentHub={() => setActiveTab('tenancy')}
                onBrowseMore={() => setActiveTab('discover')}
              />
            )}

            {/* 4. RESIDENT HUB (ACTIVE LEASE) */}
            {activeTab === 'tenancy' && (
              <TenancyDashboardView
                lease={activeLease}
                payments={payments}
                maintenanceTickets={maintenanceTickets}
                onOpenLeaseModal={() => {
                  setSelectedLeaseForModal(activeLease);
                  setIsLeaseModalOpen(true);
                }}
                onOpenPayRentModal={() => {
                  const pending = payments.find((p) => p.status === 'PENDING') || payments[0];
                  if (pending) setSelectedPaymentForPay(pending);
                }}
                onOpenMaintenanceModal={() => setIsNewMaintenanceModalOpen(true)}
                onOpenDisputeModal={() => setIsNewDisputeModalOpen(true)}
                onOpenEarlyTerminationModal={() => setIsEarlyTerminationModalOpen(true)}
                onBrowseListings={() => setActiveTab('discover')}
                accessToken={accessToken}
                onReviewSubmitted={() => loadData()}
              />
            )}

            {/* 5. RENT & PAYMENTS */}
            {activeTab === 'payments' && (
              <PaymentsView
                payments={payments}
                onOpenPayModal={(pmt) => setSelectedPaymentForPay(pmt)}
                onViewReceipt={(pmt) => setSelectedPaymentForReceipt(pmt)}
              />
            )}

            {/* 6. MAINTENANCE REQUESTS */}
            {activeTab === 'maintenance' && (
              <MaintenanceView
                tickets={maintenanceTickets}
                lease={activeLease}
                onOpenNewTicketModal={() => setIsNewMaintenanceModalOpen(true)}
              />
            )}

            {/* 7. DISPUTES & RESOLUTION */}
            {activeTab === 'disputes' && (
              <DisputesView
                disputes={disputes}
                lease={activeLease}
                onOpenNewDisputeModal={() => setIsNewDisputeModalOpen(true)}
              />
            )}

            {/* 8. SETTINGS & PROFILE */}
            {activeTab === 'settings' && (
              <ProfileSettingsView
                onRetakeOnboarding={() => {
                  window.location.href = '/onboarding/role';
                }}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ── MOBILE BOTTOM NAVIGATION ─────────────────────────────────────── */}
      <nav
        aria-label="Tenant quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-4px_20px_-12px_rgba(15,23,42,0.25)] backdrop-blur md:hidden"
      >
        {[
          { id: 'discover' as TenantTab, label: 'Explore', icon: Compass },
          { id: 'saved' as TenantTab, label: 'Saved', icon: Heart, badge: savedIds.length },
          { id: 'tenancy' as TenantTab, label: 'Resident', icon: Home },
          { id: 'payments' as TenantTab, label: 'Pay rent', icon: CreditCard, badge: pendingPayments },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-w-14 flex-col items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isActive ? 'font-bold text-blue-700' : 'font-medium text-slate-500 hover:text-slate-800'
              }`}
            >
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute right-1 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[11px] font-bold text-white">
                  {item.badge > 9 ? '9+' : item.badge}
                </span>
              )}
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="leading-tight">{item.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-expanded={mobileMenuOpen}
          className={`flex min-w-14 flex-col items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
            !['discover', 'saved', 'tenancy', 'payments'].includes(activeTab)
              ? 'font-bold text-blue-700'
              : 'font-medium text-slate-500 hover:text-slate-800'
          }`}
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
          <span className="leading-tight">More</span>
        </button>
      </nav>

      {/* ── ALL MODALS ──────────────────────────────────────────────────── */}
      <PropertyFiltersDrawer
        isOpen={isFiltersOpen}
        onClose={() => setIsFiltersOpen(false)}
        filters={filters}
        onChange={(updated) => setFilters((prev) => ({ ...prev, ...updated }))}
        onReset={handleResetFilters}
      />
      <PropertyDetailsModal
        property={selectedPropertyDetails}
        onClose={() => setSelectedPropertyDetails(null)}
        isSaved={selectedPropertyDetails ? savedIds.includes(selectedPropertyDetails.id) : false}
        onToggleSave={handleToggleSave}
        surveyMatch={selectedPropertyDetails ? surveyMatches.get(selectedPropertyDetails.id) : undefined}
        onSelectUnitToApply={(property, unit) => {
          setSelectedPropertyDetails(null);
          handleInitiateApply(property, unit);
        }}
      />
      {applyModalData && (
        <RentalApplicationModal
          property={applyModalData.property}
          selectedUnit={applyModalData.unit}
          accessToken={accessToken}
          onClose={() => setApplyModalData(null)}
          onApplicationSubmitted={(newApp) => {
            setApplications((prev) => [newApp, ...prev.filter((a) => a.id !== newApp.id)]);
          }}
        />
      )}
      {isLeaseModalOpen && (
        <LeaseAgreementModal
          lease={selectedLeaseForModal ?? activeLease}
          onClose={() => {
            setIsLeaseModalOpen(false);
            setSelectedLeaseForModal(null);
          }}
          onSigned={(updated) => {
            setSelectedLeaseForModal(updated);
            if (updated.status === 'active' || updated.status === 'pending_signature') {
              setActiveLease(updated);
            }
            void loadData();
          }}
        />
      )}

      {/* ── Active Tenancy Concurrent Application Warning Modal ─── */}
      <ModernModal
        isOpen={Boolean(activeTenancyWarning && activeLease)}
        onClose={() => setActiveTenancyWarning(false)}
        maxWidth="md"
        title={
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold text-slate-950">
              Active tenancy in progress
            </span>
          </div>
        }
        subtitle="Muluki Civil Code 2074 (§§ 379–403) · single primary tenancy rule"
        footer={
          <>
            <button
              type="button"
              onClick={() => setActiveTenancyWarning(false)}
              className="btn-secondary justify-center"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTenancyWarning(false);
                setActiveTab('tenancy');
              }}
              className="btn-primary justify-center"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Go to Resident Hub
            </button>
          </>
        }
      >
        {activeLease && (
          <div className="space-y-4 text-xs">
            <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <p className="font-medium leading-relaxed text-amber-950">
                You already have an active, binding lease in Kathmandu Valley. Under Nepal tenancy regulations and RentHub policy, you cannot hold concurrent residential leases without terminating your existing tenancy.
              </p>
              <div className="space-y-1 border-t border-amber-200 pt-2 text-[11px] text-amber-900">
                <div>
                  <strong>Current home:</strong> {activeLease.propertyTitle} ({activeLease.unitIdentifier})
                </div>
                <div>
                  <strong>Monthly rent:</strong> NPR {activeLease.agreedMonthlyRent.toLocaleString()} per month
                </div>
                <div>
                  <strong>Landlord:</strong> {activeLease.landlordName}
                </div>
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-slate-600">
              To lease a new property, please first submit an early termination request in your Resident Hub or coordinate with your landlord.
            </p>
          </div>
        )}
      </ModernModal>
      {isEarlyTerminationModalOpen && (
        <EarlyTerminationModal
          lease={activeLease}
          onClose={() => setIsEarlyTerminationModalOpen(false)}
          onTerminated={() => {
            setActiveLease(null);
            void loadData();
          }}
        />
      )}
      {selectedPaymentForPay && (
        <PayRentModal
          payment={selectedPaymentForPay}
          onClose={() => setSelectedPaymentForPay(null)}
          onPaymentSuccess={(paid) => {
            setPayments((prev) => prev.map((p) => (p.id === paid.id ? paid : p)));
          }}
        />
      )}
      {selectedPaymentForReceipt && (
        <ReceiptModal
          payment={selectedPaymentForReceipt}
          lease={activeLease}
          onClose={() => setSelectedPaymentForReceipt(null)}
        />
      )}
      {isNewMaintenanceModalOpen && (
        <NewMaintenanceModal
          lease={activeLease}
          onClose={() => setIsNewMaintenanceModalOpen(false)}
          onCreated={(ticket) => {
            setMaintenanceTickets((prev) => [ticket, ...prev]);
          }}
        />
      )}
      {isNewDisputeModalOpen && (
        <NewDisputeModal
          lease={activeLease}
          onClose={() => setIsNewDisputeModalOpen(false)}
          onCreated={(dispute) => {
            setDisputes((prev) => [dispute, ...prev]);
          }}
        />
      )}
      {/* ── KYC Verification Modal ── */}
      <KycSubmissionModal
        isOpen={isKycModalOpen}
        onClose={() => setIsKycModalOpen(false)}
        currentKyc={myKyc}
        onSubmitted={() => {
          setIsKycModalOpen(false);
          void loadKyc();
        }}
      />

      {/* ── KYC Unverified Application Guard Modal ── */}
      <ModernModal
        isOpen={kycWarningOpen}
        onClose={() => setKycWarningOpen(false)}
        maxWidth="md"
        title={
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold text-slate-950">
              Identity verification required
            </span>
          </div>
        }
        subtitle="Muluki Civil Code 2074 · verified tenant trust policy"
        footer={
          <>
            <button
              type="button"
              onClick={() => setKycWarningOpen(false)}
              className="btn-secondary justify-center"
            >
              Dismiss
            </button>
            <button
              type="button"
              onClick={() => {
                setKycWarningOpen(false);
                setIsKycModalOpen(true);
              }}
              className="btn-primary justify-center"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Verify identity
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="space-y-2 rounded-lg border border-blue-200 bg-blue-50 p-4">
            <p className="font-medium leading-relaxed text-blue-950">
              To protect landlords and ensure safe tenancies across Kathmandu Valley, RentHub requires identity verification before applying for rental properties.
            </p>
            <ul className="space-y-1 border-t border-blue-200 pt-2 text-[11px] text-blue-900">
              <li>Upload the front and back of your citizenship certificate</li>
              <li>Upload a recent police clearance report</li>
              <li>Admin verification is usually completed within 24 hours</li>
            </ul>
          </div>
        </div>
      </ModernModal>

      {/* ── Event-Search Style Recommended Properties Popup (only for prospective tenants without active rental) ── */}
      {!hasActiveRental && (
        <RecommendedPropertiesPopup
          isOpen={isRecommendationsOpen}
          onClose={() => setIsRecommendationsOpen(false)}
          properties={properties}
          preferences={userPreferences}
          savedPropertyIds={savedIds}
          onToggleSave={handleToggleSave}
          onSelectProperty={setSelectedPropertyDetails}
          onApplyProperty={handleInitiateApply}
          onOpenPreferences={() => setActiveTab('settings')}
        />
      )}
    </div>
  );
}
