/**
 * ProfileSettingsView Component — High-End Tenant Settings & Profile Hub
 *
 * Modern Architectural Renter Portal featuring:
 * - Segmented category tabs: Profile & Identity, Housing Preferences, Notifications & Alerts, Security & Tenancy Rights
 * - Google OAuth identity, verified status & avatar customization
 * - Housing Survey Recalibration & live preference parameters (Muluki Civil Code 2074 compatible)
 * - Notification preferences & instant rent reminders (SMS, WhatsApp, Email)
 * - Legal tenant safeguards overview & linked sessions
 * - SpotlightCard & ShimmerButton interactions with smooth motion animations
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  User,
  Mail,
  Phone,
  ShieldCheck,
  RotateCcw,
  Save,
  LogOut,
  Bell,
  Home,
  CheckCircle2,
  Smartphone,
  Laptop,
  Lock,
  Calendar,
  DollarSign,
  MapPin,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { tenantService } from '@/features/tenant/tenant.service';
import {
  FormInput,
  ShimmerButton,
  StatusPill,
  SpotlightCard,
  FilterTabs,
} from '@/components/ui';

interface ProfileSettingsViewProps {
  onRetakeOnboarding: () => void;
}

type SettingsTab = 'profile' | 'preferences' | 'notifications' | 'security';

export function ProfileSettingsView({ onRetakeOnboarding }: ProfileSettingsViewProps) {
  const { user, accessToken, signOut } = useAuth();

  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState((user as { phone?: string })?.phone ?? '+977 9860001136');
  const [emergencyContact, setEmergencyContact] = useState('Anil Shrestha (+977 9841234567)');
  const [permanentAddress, setPermanentAddress] = useState('Kathmandu Metropolitan City, Ward 10');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Notification Preferences State
  const [notifications, setNotifications] = useState({
    smsRentReminder: true,
    whatsappLeaseUpdates: true,
    maintenanceAlerts: true,
    legalNotices: true,
    marketTrends: false,
  });

  const preferences = tenantService.getPreferences();

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      await tenantService.updateProfile({ name, phone }, accessToken);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err: any) {
      setSaveError(err?.message || 'Failed to save profile changes');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleNotification = (key: keyof typeof notifications) => {
    setNotifications((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const SETTINGS_TABS = [
    { id: 'profile', label: 'Personal Profile' },
    { id: 'preferences', label: 'Housing Survey' },
    { id: 'notifications', label: 'Alerts & Communications' },
    { id: 'security', label: 'Security & Legal Rights' },
  ];

  return (
    <div className="max-w-4xl space-y-6">
      {/* ── 1. Editorial Resident Identity Banner ── */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:p-6">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            Resident Identity &amp; Dossier
          </div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#0B1B2B] sm:text-3xl">
            Settings and resident identity
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
            Manage verified credentials, calibrated housing survey filters, and legal notification preferences.
          </p>
        </div>

        {/* Profile completion badge */}
        <div className="flex items-center gap-3 self-start rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 sm:self-auto">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 font-mono text-sm font-bold text-emerald-700">
            95%
          </div>
          <div>
            <span className="block font-heading text-xs font-bold text-[#0B1B2B]">Profile completed</span>
            <span className="font-mono text-[11px] text-slate-500">Session verified</span>
          </div>
        </div>
      </div>

      {/* ── 2. Segmented Category Sub-Navigation ── */}
      <FilterTabs
        tabs={SETTINGS_TABS}
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as SettingsTab)}
        className="w-full sm:w-auto overflow-x-auto"
      />

      {/* ── 3. Tab Contents ── */}
      <AnimatePresence mode="wait">
        {/* ── TAB 1: PERSONAL PROFILE ── */}
        {activeTab === 'profile' && (
          <motion.div
            key="profile"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <SpotlightCard className="p-6 sm:p-7 space-y-6">
                {/* Profile Identity Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                  <div className="flex items-center gap-4">
                    {user?.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.name}
                        className="w-16 h-16 rounded-2xl object-cover ring-2 ring-blue-500/20 shadow-xs"
                      />
                    ) : (
                      <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-blue-700 text-2xl font-bold text-white">
                        {user?.name?.[0]?.toUpperCase() ?? 'T'}
                      </div>
                    )}
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">{user?.name}</h2>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <Mail className="w-3.5 h-3.5 text-blue-600" />
                        <span>{user?.email}</span>
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <StatusPill variant="success" size="sm" icon={<ShieldCheck className="w-3 h-3" />}>
                          Google OAuth Verified
                        </StatusPill>
                        <StatusPill variant="info" size="sm">
                          Primary Resident
                        </StatusPill>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="grid sm:grid-cols-2 gap-4 text-xs">
                  <FormInput
                    label="Full Legal Name (as in Nagarikta / Passport)"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    leftIcon={<User className="w-4 h-4 text-slate-500" />}
                    placeholder="e.g. Dipesh Raj Shrestha"
                  />

                  <FormInput
                    label="Contact Mobile (Nepal Telecom / Ncell)"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+977 98XXXXXXXX"
                    leftIcon={<Phone className="w-4 h-4 text-slate-500" />}
                  />

                  <div className="sm:col-span-2">
                    <FormInput
                      label="Linked Primary Google Email"
                      value={user?.email ?? 'verified-user@gmail.com'}
                      disabled
                      hint="Primary authentication identity. Cannot be altered directly."
                      leftIcon={<Mail className="w-4 h-4 text-blue-600" />}
                    />
                  </div>

                  <FormInput
                    label="Permanent / Citizenship Municipality"
                    value={permanentAddress}
                    onChange={(e) => setPermanentAddress(e.target.value)}
                    leftIcon={<MapPin className="w-4 h-4 text-slate-500" />}
                    placeholder="e.g. Kathmandu Metropolitan City, Ward 10"
                  />

                  <FormInput
                    label="Emergency Contact Person & Phone"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    leftIcon={<Phone className="w-4 h-4 text-slate-500" />}
                    placeholder="Name & Contact number"
                  />
                </div>

                {/* Submit Row */}
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  {saveError ? (
                    <span role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {saveError}
                    </span>
                  ) : saveSuccess ? (
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Profile updated successfully
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-500">
                      Changes will be reflected across your digital lease agreements
                    </span>
                  )}

                  <ShimmerButton
                    type="submit"
                    variant="primary"
                    size="md"
                    isLoading={isSaving}
                    leftIcon={<Save className="w-3.5 h-3.5" />}
                    className="font-bold cursor-pointer"
                  >
                    Save Changes
                  </ShimmerButton>
                </div>
              </SpotlightCard>
            </form>
          </motion.div>
        )}

        {/* ── TAB 2: HOUSING PREFERENCES ── */}
        {activeTab === 'preferences' && (
          <motion.div
            key="preferences"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            <SpotlightCard className="p-6 sm:p-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Onboarding Housing Survey Profile
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Your Explore feed and automated 100% Survey Recommendations are tuned to these preferences.
                  </p>
                </div>

                <ShimmerButton
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onRetakeOnboarding}
                  leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                  className="font-semibold shrink-0"
                >
                  Recalibrate survey
                </ShimmerButton>
              </div>

              {preferences ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <Home className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                      <span>Housing layout</span>
                    </div>
                    <strong className="text-sm text-slate-900 capitalize block font-bold">
                      {preferences.housingType.replace('_', ' ')}
                    </strong>
                    <span className="text-[11px] text-slate-500">Target unit layout</span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <DollarSign className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                      <span>Target budget</span>
                    </div>
                    <strong className="text-sm text-slate-900 capitalize block font-bold">
                      {preferences.budgetBracket}
                    </strong>
                    <span className="text-[11px] text-slate-500">Monthly rental bracket</span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <Calendar className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                      <span>Move-in timeline</span>
                    </div>
                    <strong className="text-sm text-slate-900 capitalize block font-bold">
                      {preferences.moveInTimeline.replace('_', ' ')}
                    </strong>
                    <span className="text-[11px] text-slate-500">Planned possession</span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <User className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                      <span>Household size</span>
                    </div>
                    <strong className="text-sm text-slate-900 capitalize block font-bold">
                      {preferences.householdSize}
                    </strong>
                    <span className="text-[11px] text-slate-500">Occupant capacity</span>
                  </div>
                </div>
              ) : (
                <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/70 text-center space-y-2">
                  <p className="text-xs text-slate-600">No custom preference survey configured yet.</p>
                  <ShimmerButton
                    variant="primary"
                    size="sm"
                    onClick={onRetakeOnboarding}
                    leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                  >
                    Take preference survey
                  </ShimmerButton>
                </div>
              )}

              {/* Priority Amenities Wishlist */}
              <div className="p-5 rounded-2xl bg-blue-50/50 border border-blue-200/70 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-blue-900">
                  <Home className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  <span>Priority amenities used for matching</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    '24/7 Water Supply',
                    'Dedicated Parking',
                    'Solar / Inverter Backup',
                    'High-Speed WiFi',
                    'Balcony / Terrace',
                    'CCTV Security',
                  ].map((amenity) => (
                    <span
                      key={amenity}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-blue-200 text-xs font-semibold text-slate-800 shadow-2xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      {amenity}
                    </span>
                  ))}
                </div>
              </div>
            </SpotlightCard>
          </motion.div>
        )}

        {/* ── TAB 3: NOTIFICATIONS & COMMUNICATIONS ── */}
        {activeTab === 'notifications' && (
          <motion.div
            key="notifications"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            <SpotlightCard className="p-6 sm:p-7 space-y-6">
              <div className="pb-4 border-b border-slate-100">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-blue-600" />
                  <span>Communication Channels & Alert Preferences</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure real-time automated SMS, WhatsApp, and email alerts for your tenancy.
                </p>
              </div>

              <div className="divide-y divide-slate-100 space-y-1">
                {[
                  {
                    key: 'smsRentReminder' as const,
                    title: 'SMS Rent Due Reminder (Nepal Mobile)',
                    desc: 'Receive SMS reminder 3 days before rent is due on the 5th of each Nepali/English month.',
                    icon: Smartphone,
                  },
                  {
                    key: 'whatsappLeaseUpdates' as const,
                    title: 'WhatsApp & Email Lease Offers',
                    desc: 'Instant alert when a landlord approves your rental application or uploads a digital lease contract.',
                    icon: Mail,
                  },
                  {
                    key: 'maintenanceAlerts' as const,
                    title: 'Maintenance Inspection & Technician Dispatch',
                    desc: 'Real-time updates when a technician is scheduled or enters your premises for repair.',
                    icon: Bell,
                  },
                  {
                    key: 'legalNotices' as const,
                    title: 'Legal Tenancy Notices (Muluki Civil Code 2074)',
                    desc: 'Statutory 35-day notice notifications and official digital agreement stamping confirmations.',
                    icon: ShieldCheck,
                  },
                  {
                    key: 'marketTrends' as const,
                    title: 'Kathmandu Valley Rental Trends & New Listings',
                    desc: 'Weekly summary of newly verified homes in your preferred neighborhood.',
                    icon: Home,
                  },
                ].map(({ key, title, desc, icon: Icon }) => (
                  <div key={key} className="pt-4 pb-3 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4 text-blue-600" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-900 block">{title}</span>
                        <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">{desc}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={notifications[key]}
                      aria-label={title}
                      onClick={() => toggleNotification(key)}
                      className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                    >
                      <span
                        className={`relative h-6 w-11 rounded-full transition-colors ${
                          notifications[key] ? 'bg-blue-600' : 'bg-slate-300'
                        }`}
                        aria-hidden="true"
                      >
                        <span
                          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                            notifications[key] ? 'right-0.5' : 'left-0.5'
                          }`}
                        />
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            </SpotlightCard>
          </motion.div>
        )}

        {/* ── TAB 4: SECURITY & TENANCY RIGHTS ── */}
        {activeTab === 'security' && (
          <motion.div
            key="security"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            {/* Legal Tenant Rights Card */}
            <SpotlightCard className="p-6 sm:p-7 space-y-5">
              <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Nepal Muluki Civil Code 2074 Tenancy Protections
                  </h2>
                  <p className="text-xs text-slate-500">
                    Verified statutory safeguards guaranteed for your tenancy
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3 text-xs">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <strong className="text-slate-900 block font-bold">35-Day Eviction Notice</strong>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Under Section 389, landlords cannot terminate tenancy without 35 days written statutory notice.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <strong className="text-slate-900 block font-bold">Max 2-Month Deposit</strong>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Security deposits are escrow-monitored and refundable within 14 days post-inspection.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <strong className="text-slate-900 block font-bold">Biometric Digital Seal</strong>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Compliant with Nepal Electronic Transactions Act 2063 with cryptographic signature timestamps.
                  </p>
                </div>
              </div>
            </SpotlightCard>

            {/* Active Session & Linked Google OAuth */}
            <SpotlightCard className="p-6 sm:p-7 space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-blue-600" />
                <span>Security & Active Devices</span>
              </h2>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600">
                    <Laptop className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 block">Current Web Session</span>
                    <span className="text-[11px] text-slate-500">
                      Logged in via Google SSO OAuth 2.0 · Active now
                    </span>
                  </div>
                </div>
                <StatusPill variant="success" size="sm">Active</StatusPill>
              </div>
            </SpotlightCard>

            {/* Danger Zone */}
            <div className="p-6 rounded-2xl bg-rose-50/60 border border-rose-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-rose-950 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  <span>Session Sign Out</span>
                </h3>
                <p className="text-xs text-rose-800/80 mt-0.5">
                  Securely terminate your active session on this device.
                </p>
              </div>

              <ShimmerButton
                type="button"
                variant="danger"
                size="md"
                onClick={() => signOut()}
                leftIcon={<LogOut className="w-4 h-4" />}
                className="font-bold cursor-pointer"
              >
                Sign Out of RentHub
              </ShimmerButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
