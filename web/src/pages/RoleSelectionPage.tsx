/**
 * RoleSelectionPage — Editorial Asymmetric Onboarding & Preference Studio
 *
 * Distinct asymmetric workspace architecture in strict light mode:
 *   - Step 1: Asymmetric split Role Selection (Storytelling Preview Rail + Tactile Portal Selector)
 *   - Step 2: Live Resident Feed Calibration Studio (Real-time Matching Brief + MCQ / City / Amenities)
 *   - Step 3: Reviewed Dossier Summary & Workspace Launchpad
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import gsap from 'gsap';
import { useAuth } from '@/features/auth/AuthContext';
import { RentHubLogo } from '@/components/common/RentHubLogo';
import { tenantService } from '@/features/tenant/tenant.service';
import { SpotlightCard } from '@/components/ui';
import { ActionPill, KineticText, WebGLDaylightMesh, LottieStatusBadge } from '@/components/creative';
import type { TenantPreferences } from '@/types/tenant';
import { Buildings, Key, Scales, ShieldCheck } from '@phosphor-icons/react';
import {
  Home,
  Check,
  ArrowRight,
  ArrowLeft,
  DollarSign,
  Calendar,
  Users,
  Droplet,
  Car,
  Wifi,
  Zap,
  Heart,
  Sun,
  AlertCircle,
  MapPin,
} from 'lucide-react';

type RoleOption = 'tenant' | 'landlord';

const ROLE_META = {
  tenant: {
    code: '01 / RESIDENT PORTAL',
    label: 'Tenant Workspace',
    subtitle: 'Verified homes & digital leases across Kathmandu Valley',
    description:
      'Explore PostGIS-indexed residences tailored to your budget, execute compulsory electronic leases under ETA 2063, settle rent digitally, and manage maintenance tickets.',
    icon: Key,
    badgeText: 'Renter Account',
    visualTitle: 'Daylight Residency Discovery',
    visualMeta: 'PostGIS Search · Compulsory E-Sign · eSewa / Khalti Ledger',
    perks: [
      'Verified Lalpurja title-deed properties across Nepal',
      'Four-step transparent lease execution & biometric vault',
      'Instant NPR receipts & four-stage Facility SLA ticketing',
      'Statutory dispute mediation under Muluki Civil Code § 398',
    ],
  },
  landlord: {
    code: '02 / PORTFOLIO STEWARDSHIP',
    label: 'Landlord Portfolio',
    subtitle: 'Manage multi-unit buildings, KYC applicants & rent roll',
    description:
      'Publish residential properties with floorplans & geo-pins, screen applicant KYC dossiers, execute binding tenancy agreements, and track deposits in escrow.',
    icon: Buildings,
    badgeText: 'Owner Account',
    visualTitle: 'Multi-Unit Asset Command',
    visualMeta: 'Geo-Indexed Listings · Applicant KYC · Escrow Accounting',
    perks: [
      'Multi-unit inventory management with floor & photo controls',
      'KYC-verified applicant screening before lease generation',
      'Statutory agreements aligned with Muluki Civil Code § 379',
      'Real-time occupancy yield & eSewa / ConnectIPS ledger',
    ],
  },
} as const;

const MCQ_QUESTIONS = [
  {
    id: 'housingType' as const,
    title: 'What type of home are you looking for?',
    subtitle: 'Calibrates your spatial discovery feed around your preferred building layout.',
    icon: Home,
    options: [
      { id: 'apartment', label: 'Apartment / Flat', desc: 'Self-contained residential unit in a managed building' },
      { id: 'independent_house', label: 'Independent Floor', desc: 'Private floor inside a residential house' },
      { id: 'studio', label: 'Studio / 1-BHK', desc: 'Efficient compact space for solo professionals' },
      { id: 'shared', label: 'Co-Living / Shared', desc: 'Private bedroom with shared living commons' },
    ],
  },
  {
    id: 'budgetBracket' as const,
    title: 'What is your target monthly rent budget?',
    subtitle: 'All rentals are quoted in NPR. Standard security deposits range 1–2 months.',
    icon: DollarSign,
    options: [
      { id: 'economy', label: 'Under NPR 15,000 / mo', desc: 'Cost-effective flats & studio units' },
      { id: 'standard', label: 'NPR 15,000 – 30,000 / mo', desc: 'Modern 1–2 BHK flats in primary corridors' },
      { id: 'mid', label: 'NPR 30,000 – 50,000 / mo', desc: 'Spacious 2–3 BHK in prime neighborhoods' },
      { id: 'premium', label: 'NPR 50,000+ / mo', desc: 'Full-amenity suites & diplomatic residences' },
    ],
  },
  {
    id: 'moveInTimeline' as const,
    title: 'When do you plan to move in?',
    subtitle: 'Prioritizes residences available for immediate inspection and handover.',
    icon: Calendar,
    options: [
      { id: 'immediate', label: 'Immediately (within 14 days)', desc: 'Ready to inspect & sign lease this month' },
      { id: 'next_month', label: 'Next Month (within 30 days)', desc: 'Preparing for upcoming tenancy transition' },
      { id: 'flexible', label: 'Flexible / Exploring Market', desc: 'Comparing fair rental benchmarks across neighborhoods' },
    ],
  },
  {
    id: 'householdSize' as const,
    title: 'Who will be residing in the home?',
    subtitle: 'Helps landlords evaluate household fit cleanly during screening.',
    icon: Users,
    options: [
      { id: 'solo', label: 'Just me (Individual)', desc: 'Working professional or university researcher' },
      { id: 'couple', label: 'Couple (2 Persons)', desc: 'Partners or married household' },
      { id: 'family', label: 'Family with Children', desc: 'Multi-member family home' },
      { id: 'roommates', label: 'Group of Roommates', desc: 'Colleagues or friends co-renting' },
    ],
  },
];

const CITY_ZONES = [
  { id: 'Kathmandu', label: 'Kathmandu', note: 'Lazimpat, Baneshwor, Baluwatar, Kalanki' },
  { id: 'Lalitpur', label: 'Lalitpur', note: 'Sanepa, Jhamsikhel, Patan, Kupondole' },
  { id: 'Bhaktapur', label: 'Bhaktapur', note: 'Suryabinayak, Thimi, Durbar Square' },
  { id: 'All Valley', label: 'Any Valley City', note: 'Across Kathmandu, Lalitpur & Bhaktapur' },
];

const AMENITY_OPTIONS = [
  { id: 'water', label: '24/7 Treated Water', icon: Droplet, desc: 'Deep boring or filtered municipal reserve' },
  { id: 'parking', label: 'Dedicated Parking', icon: Car, desc: 'Covered two-wheeler or car bay' },
  { id: 'wifi', label: 'High-Speed Fiber', icon: Wifi, desc: 'Pre-installed Wi-Fi connectivity' },
  { id: 'backup', label: 'Power Backup', icon: Zap, desc: 'Solar inverter or generator switchover' },
  { id: 'pet', label: 'Pet-Friendly', icon: Heart, desc: 'Officially permitted in building rules' },
  { id: 'balcony', label: 'Sunlit Balcony', icon: Sun, desc: 'Daylight terrace & cross ventilation' },
];

const PREFERENCE_LABELS: Record<string, Record<string, string>> = {
  housingType: {
    apartment: 'Apartment / flat',
    independent_house: 'Independent floor',
    studio: 'Studio / 1-BHK',
    shared: 'Co-living / shared',
  },
  budgetBracket: {
    economy: 'Under NPR 15,000 / mo',
    standard: 'NPR 15,000 – 30,000 / mo',
    mid: 'NPR 30,000 – 50,000 / mo',
    premium: 'NPR 50,000+ / mo',
  },
  moveInTimeline: {
    immediate: 'Within 14 days',
    next_month: 'Within 30 days',
    flexible: 'Flexible / exploring',
  },
  householdSize: {
    solo: 'Individual',
    couple: 'Couple',
    family: 'Family',
    roommates: 'Roommates',
  },
};

export function RoleSelectionPage() {
  const { user, completeOnboarding, error, clearError, accessToken } = useAuth();
  const [selectedRole, setSelectedRole] = useState<RoleOption>('tenant');
  const [currentStep, setCurrentStep] = useState<'role' | 'mcq' | 'summary'>('role');
  const [mcqIndex, setMcqIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const cardsContainerRef = useRef<HTMLFieldSetElement>(null);

  const [preferences, setPreferences] = useState<TenantPreferences>({
    housingType: 'apartment',
    budgetBracket: 'standard',
    moveInTimeline: 'immediate',
    householdSize: 'solo',
    priorityAmenities: ['water', 'parking', 'wifi'],
    preferredCity: 'Kathmandu',
  });

  useEffect(() => {
    if (currentStep !== 'role' || !cardsContainerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.role-card-animate', {
        y: 16,
        opacity: 0,
        duration: 0.45,
        stagger: 0.1,
        ease: 'power2.out',
        clearProps: 'transform',
      });
    }, cardsContainerRef);
    return () => ctx.revert();
  }, [currentStep]);

  const selectRole = useCallback(
    (role: RoleOption) => {
      clearError();
      setSelectedRole(role);
    },
    [clearError]
  );

  const handleFinishOnboarding = async () => {
    if (!selectedRole || isSubmitting) return;
    setIsSubmitting(true);
    try {
      if (selectedRole === 'tenant') {
        tenantService.savePreferences(
          {
            ...preferences,
            completedAt: new Date().toISOString(),
          },
          accessToken
        );
      }
      await completeOnboarding(selectedRole);
    } catch {
      // Error surfaced via AuthContext
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRoleContinue = () => {
    if (selectedRole === 'tenant') {
      setCurrentStep('mcq');
    } else {
      void handleFinishOnboarding();
    }
  };

  const toggleAmenity = (id: string) => {
    setPreferences((prev) => ({
      ...prev,
      priorityAmenities: prev.priorityAmenities.includes(id)
        ? prev.priorityAmenities.filter((a) => a !== id)
        : [...prev.priorityAmenities, id],
    }));
  };

  const totalMCQSteps = MCQ_QUESTIONS.length + 1;
  const progressPercent =
    currentStep === 'mcq' ? ((mcqIndex + 1) / totalMCQSteps) * 100 : currentStep === 'summary' ? 100 : 0;

  const activeMeta = ROLE_META[selectedRole];

  return (
    <div className="relative min-h-screen flex flex-col justify-between bg-[#F8FAFC] text-[#0B1B2B]">
      <WebGLDaylightMesh intensity={0.48} />

      {/* Architectural Top Bar */}
      <header className="relative z-10 w-full border-b border-slate-200/90 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between px-4 py-3.5 sm:px-8 lg:px-10">
          <div className="flex items-center gap-4">
            <RentHubLogo variant="original" size="md" />
            <span className="hidden h-4 w-px bg-slate-200 sm:inline-block" aria-hidden="true" />
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500 sm:inline-block">
              Workspace Setup · Step {currentStep === 'role' ? '01' : currentStep === 'mcq' ? '02' : '03'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <LottieStatusBadge label="Account Ready" className="hidden sm:inline-flex" />
            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 shadow-xs">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="h-7 w-7 rounded-full border border-blue-200 object-cover" />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B1B2B] font-heading text-xs font-bold text-white">
                  {user?.name?.[0] ?? 'U'}
                </div>
              )}
              <span className="font-heading text-xs font-semibold text-[#0B1B2B]">
                {user?.name ?? 'RentHub Member'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="relative z-10 mx-auto flex w-full max-w-[1360px] flex-1 flex-col justify-center px-4 py-8 sm:px-8 lg:px-10">
        <AnimatePresence mode="wait">
          {/* ── STEP 1: ASYMMETRIC SPLIT ROLE SELECTION ─────────────────────── */}
          {currentStep === 'role' && (
            <motion.div
              key="step-role"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12"
            >
              {/* Left Editorial Storytelling Column */}
              <div className="space-y-6 lg:col-span-5">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
                    <Scales className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Onboarding · Role Architecture</span>
                  </div>

                  <KineticText
                    as="h1"
                    text="Choose how you inhabit or steward RentHub."
                    className="font-serif text-3xl font-semibold leading-[1.08] tracking-[-0.025em] text-[#0B1B2B] sm:text-4xl lg:text-[2.65rem]"
                  />

                  <p className="text-sm leading-relaxed text-slate-600">
                    Your selection configures your workspace navigation, KYC documentation requirements,
                    and legal contract permissions under Nepal&apos;s Muluki Civil Code 2074.
                  </p>
                </div>

                {/* Daylight Visual Context Card updating with chosen role */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
                  <div className="relative">
                    <img
                      src="/images/login-hero.jpg"
                      alt="Daylight interior architecture representing verified RentHub properties"
                      className="aspect-[16/9] w-full object-cover"
                    />
                    <div className="border-t border-slate-200 bg-white px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#1565C0]">
                          {activeMeta.badgeText} Selected
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-emerald-700 font-semibold">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                          ETA 2063 Audited
                        </span>
                      </div>
                      <p className="mt-1 font-serif text-base font-semibold text-[#0B1B2B]">
                        {activeMeta.visualTitle}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                        {activeMeta.visualMeta}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white/80 px-4 py-3 text-xs text-slate-600">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#1565C0]" weight="duotone" aria-hidden="true" />
                  <span>
                    All executed tenancy leases, KYC dossiers, and NPR settlement receipts retain permanent
                    cryptographic continuity.
                  </span>
                </div>
              </div>

              {/* Right Tactile Portal Selector Column */}
              <div className="space-y-5 lg:col-span-7">
                <fieldset ref={cardsContainerRef} className="space-y-4">
                  <legend className="sr-only">Choose your primary RentHub workspace role</legend>

                  {(['tenant', 'landlord'] as const).map((role) => {
                    const meta = ROLE_META[role];
                    const isSelected = selectedRole === role;
                    const Icon = meta.icon;

                    return (
                      <label
                        key={role}
                        className="role-card-animate block cursor-pointer rounded-2xl focus-within:ring-2 focus-within:ring-[#2196F3] focus-within:ring-offset-2"
                      >
                        <input
                          type="radio"
                          name="primary-role"
                          value={role}
                          checked={isSelected}
                          onChange={() => selectRole(role)}
                          className="sr-only"
                        />

                        <SpotlightCard
                          className={`border-2 p-5 sm:p-6 transition-all duration-200 ${
                            isSelected
                              ? 'border-[#1565C0] bg-white shadow-[0_14px_34px_-16px_rgba(21,101,192,0.28)]'
                              : 'border-slate-200 bg-white/90 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <div className="flex items-start gap-4">
                              <div
                                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-colors ${
                                  isSelected
                                    ? 'bg-[#0B1B2B] text-white'
                                    : 'border border-slate-200 bg-[#F8FAFC] text-[#0B1B2B]'
                                }`}
                              >
                                <Icon className="h-6 w-6" weight="duotone" aria-hidden="true" />
                              </div>

                              <div className="space-y-1">
                                <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
                                  {meta.code}
                                </span>
                                <h2 className="font-serif text-xl font-semibold text-[#0B1B2B] sm:text-2xl">
                                  {meta.label}
                                </h2>
                                <p className="font-heading text-xs font-semibold text-[#132d45]">
                                  {meta.subtitle}
                                </p>
                                <p className="pt-1 text-xs leading-relaxed text-slate-600">
                                  {meta.description}
                                </p>
                              </div>
                            </div>

                            <span
                              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                                isSelected
                                  ? 'border-[#0B1B2B] bg-[#0B1B2B] text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                              aria-hidden="true"
                            >
                              {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                            </span>
                          </div>

                          <div className="mt-4 grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-2">
                            {meta.perks.map((perk) => (
                              <div key={perk} className="flex items-start gap-2 text-xs text-slate-600">
                                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1565C0]" aria-hidden="true" />
                                <span>{perk}</span>
                              </div>
                            ))}
                          </div>
                        </SpotlightCard>
                      </label>
                    );
                  })}
                </fieldset>

                {error && (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex flex-col-reverse gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs text-slate-600">
                    Selected workspace:{' '}
                    <strong className="font-heading font-semibold text-[#0B1B2B]">
                      {activeMeta.label}
                    </strong>
                    <span className="block text-[11px] text-slate-500">
                      {selectedRole === 'tenant'
                        ? 'Next: 5 quick questions to tailor your Kathmandu Valley feed.'
                        : 'Enters landlord asset registry & identity KYC verification directly.'}
                    </span>
                  </div>

                  <ActionPill
                    type="button"
                    size="lg"
                    variant="navy"
                    disabled={isSubmitting}
                    onClick={handleRoleContinue}
                    className="w-full sm:w-auto px-7 shrink-0"
                  >
                    {selectedRole === 'tenant'
                      ? 'Personalize Resident Feed'
                      : isSubmitting
                      ? 'Launching Portfolio…'
                      : 'Launch Landlord Portfolio'}
                  </ActionPill>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── STEP 2: LIVE RESIDENT CALIBRATION STUDIO ────────────────────── */}
          {currentStep === 'mcq' && (
            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              {/* Left Sticky Live Profile Brief */}
              <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card lg:sticky lg:top-8 lg:col-span-4 space-y-5">
                <div className="space-y-1.5 border-b border-slate-100 pb-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
                      Live Resident Brief
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#0B1B2B]">
                      {mcqIndex + 1} / {totalMCQSteps}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-[#1565C0] transition-all duration-300 ease-out"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                {/* Preferred City Selector inside Live Brief */}
                <div className="space-y-2">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    <MapPin className="h-3 w-3 text-[#1565C0]" aria-hidden="true" />
                    Preferred Zone
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {CITY_ZONES.map((z) => {
                      const activeZone = preferences.preferredCity === z.id;
                      return (
                        <button
                          key={z.id}
                          type="button"
                          onClick={() => setPreferences((p) => ({ ...p, preferredCity: z.id }))}
                          className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-semibold transition-colors ${
                            activeZone
                              ? 'border-[#0B1B2B] bg-[#0B1B2B] text-white'
                              : 'border-slate-200 bg-[#F8FAFC] text-[#132d45] hover:border-blue-300'
                          }`}
                        >
                          {z.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-xs">
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-slate-500">Layout</dt>
                    <dd className="font-semibold text-[#0B1B2B]">
                      {PREFERENCE_LABELS.housingType[preferences.housingType]}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-slate-500">Budget</dt>
                    <dd className="font-mono text-[11px] font-semibold text-[#1565C0]">
                      {PREFERENCE_LABELS.budgetBracket[preferences.budgetBracket]}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-slate-500">Timeline</dt>
                    <dd className="font-semibold text-[#0B1B2B]">
                      {PREFERENCE_LABELS.moveInTimeline[preferences.moveInTimeline]}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-slate-500">Household</dt>
                    <dd className="font-semibold text-[#0B1B2B]">
                      {PREFERENCE_LABELS.householdSize[preferences.householdSize]}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-slate-500">Essentials</dt>
                    <dd className="font-mono text-[11px] font-semibold text-[#0B1B2B]">
                      {preferences.priorityAmenities.length} selected
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => setCurrentStep('summary')}
                  className="w-full text-center font-mono text-[11px] font-semibold text-slate-500 underline-offset-4 hover:text-[#1565C0] hover:underline"
                >
                  Skip straight to review summary
                </button>
              </aside>

              {/* Right Calibration Question Stage */}
              <motion.div
                key={`step-mcq-${mcqIndex}`}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8 lg:col-span-8"
              >
                {mcqIndex < MCQ_QUESTIONS.length ? (
                  <>
                    <div className="space-y-1.5 border-b border-slate-100 pb-4">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
                        Question 0{mcqIndex + 1} · Discovery Filter
                      </span>
                      <h2
                        id={`question-${MCQ_QUESTIONS[mcqIndex].id}`}
                        className="font-serif text-2xl font-semibold tracking-tight text-[#0B1B2B]"
                      >
                        {MCQ_QUESTIONS[mcqIndex].title}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500">
                        {MCQ_QUESTIONS[mcqIndex].subtitle}
                      </p>
                    </div>

                    <div
                      className="grid gap-3 sm:grid-cols-2"
                      role="radiogroup"
                      aria-labelledby={`question-${MCQ_QUESTIONS[mcqIndex].id}`}
                    >
                      {MCQ_QUESTIONS[mcqIndex].options.map((opt) => {
                        const questionId = MCQ_QUESTIONS[mcqIndex].id;
                        const isChosen = preferences[questionId] === opt.id;

                        return (
                          <label
                            key={opt.id}
                            className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition-all focus-within:ring-2 focus-within:ring-[#2196F3] focus-within:ring-offset-2 ${
                              isChosen
                                ? 'border-[#1565C0] bg-blue-50/45 shadow-xs'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`question-${questionId}`}
                              value={opt.id}
                              checked={isChosen}
                              onChange={() =>
                                setPreferences((previous) => ({ ...previous, [questionId]: opt.id }))
                              }
                              className="sr-only"
                            />
                            <span
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                                isChosen ? 'border-[#1565C0] bg-[#1565C0]' : 'border-slate-300'
                              }`}
                              aria-hidden="true"
                            >
                              {isChosen && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                            </span>
                            <span className="min-w-0">
                              <span className="block font-heading text-sm font-semibold text-[#0B1B2B]">
                                {opt.label}
                              </span>
                              <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                                {opt.desc}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-1.5 border-b border-slate-100 pb-4">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
                        Question 05 · Utilities &amp; Lifestyle
                      </span>
                      <h2 id="amenities-heading" className="font-serif text-2xl font-semibold tracking-tight text-[#0B1B2B]">
                        Which amenities are non-negotiable for your daily routine?
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500">
                        Matches listings equipped with your selected infrastructure.
                      </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2" role="group" aria-labelledby="amenities-heading">
                      {AMENITY_OPTIONS.map((amenity) => {
                        const Icon = amenity.icon;
                        const isChecked = preferences.priorityAmenities.includes(amenity.id);

                        return (
                          <label
                            key={amenity.id}
                            className={`flex cursor-pointer items-center gap-3.5 rounded-xl border-2 p-4 transition-all focus-within:ring-2 focus-within:ring-[#2196F3] focus-within:ring-offset-2 ${
                              isChecked
                                ? 'border-[#1565C0] bg-blue-50/45 shadow-xs'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleAmenity(amenity.id)}
                              className="sr-only"
                            />
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                                isChecked ? 'bg-[#0B1B2B] text-white' : 'bg-slate-100 text-slate-600'
                              }`}
                              aria-hidden="true"
                            >
                              <Icon className="h-4 w-4" />
                            </span>

                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-heading text-xs font-semibold text-[#0B1B2B]">
                                {amenity.label}
                              </span>
                              <span className="block truncate text-[11px] text-slate-500">
                                {amenity.desc}
                              </span>
                            </span>

                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 ${
                                isChecked ? 'border-[#1565C0] bg-[#1565C0]' : 'border-slate-300'
                              }`}
                              aria-hidden="true"
                            >
                              {isChecked && <Check className="h-3 w-3 stroke-[3] text-white" />}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </>
                )}

                <div className="flex items-center justify-between border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    onClick={() => {
                      if (mcqIndex === 0) setCurrentStep('role');
                      else setMcqIndex((i) => i - 1);
                    }}
                    className="btn-secondary btn-md flex items-center gap-2 font-heading"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>

                  <ActionPill
                    type="button"
                    variant="navy"
                    size="md"
                    onClick={() => {
                      if (mcqIndex < totalMCQSteps - 1) setMcqIndex((i) => i + 1);
                      else setCurrentStep('summary');
                    }}
                  >
                    {mcqIndex < totalMCQSteps - 1 ? 'Next Step' : 'Review Brief'}
                  </ActionPill>
                </div>
              </motion.div>
            </div>
          )}

          {/* ── STEP 3: REVIEWED BRIEF & LAUNCHPAD ─────────────────────────── */}
          {currentStep === 'summary' && (
            <motion.div
              key="step-summary"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="mx-auto w-full max-w-2xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-9"
            >
              <div className="space-y-2 border-b border-slate-100 pb-5 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-700">
                  <Check className="h-6 w-6 stroke-[3]" />
                </div>
                <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
                  Resident Brief Calibrated
                </span>
                <h2 className="font-serif text-2xl font-semibold text-[#0B1B2B] sm:text-3xl">
                  Ready to enter your Tenant Workspace
                </h2>
                <p className="mx-auto max-w-md text-xs text-slate-500 sm:text-sm">
                  Your Spatial Discovery feed will prioritize listings matching these criteria. You can adjust preferences anytime from Settings.
                </p>
              </div>

              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 text-xs">
                <div className="flex justify-between gap-4 py-3">
                  <span className="text-slate-500">Preferred City</span>
                  <span className="text-right font-semibold text-[#0B1B2B]">
                    {preferences.preferredCity || 'Kathmandu'}
                  </span>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <span className="text-slate-500">Home Type</span>
                  <span className="text-right font-semibold text-[#0B1B2B]">
                    {PREFERENCE_LABELS.housingType[preferences.housingType]}
                  </span>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <span className="text-slate-500">Monthly Budget</span>
                  <span className="text-right font-mono font-semibold text-[#1565C0]">
                    {PREFERENCE_LABELS.budgetBracket[preferences.budgetBracket]}
                  </span>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <span className="text-slate-500">Move-in Window</span>
                  <span className="text-right font-semibold text-[#0B1B2B]">
                    {PREFERENCE_LABELS.moveInTimeline[preferences.moveInTimeline]}
                  </span>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <span className="text-slate-500">Household</span>
                  <span className="text-right font-semibold text-[#0B1B2B]">
                    {PREFERENCE_LABELS.householdSize[preferences.householdSize]}
                  </span>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <span className="text-slate-500">Priority Amenities</span>
                  <span className="max-w-[60%] text-right font-semibold text-[#0B1B2B]">
                    {preferences.priorityAmenities.length > 0
                      ? preferences.priorityAmenities
                          .map((id) => AMENITY_OPTIONS.find((option) => option.id === id)?.label ?? id)
                          .join(', ')
                      : 'None selected'}
                  </span>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setCurrentStep('mcq')}
                  className="btn-secondary flex-1 justify-center font-heading"
                >
                  Adjust Preferences
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleFinishOnboarding}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0B1B2B] px-6 font-heading text-xs font-semibold text-white transition-colors hover:bg-[#132d45] disabled:opacity-50"
                >
                  <span>{isSubmitting ? 'Launching Portal…' : 'Enter Tenant Portal'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="relative z-10 w-full border-t border-slate-200/80 bg-white/90 py-4 text-center font-mono text-[11px] text-slate-500">
        RentHub · Digital Tenancy Contracts under Muluki Civil Code 2074 · Kathmandu, Nepal
      </footer>
    </div>
  );
}
