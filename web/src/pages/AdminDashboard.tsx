/**
 * AdminDashboard - Real-Time Governance Deck for RentHub
 *
 * Fetches all data from real API endpoints:
 *   GET /api/admin/stats           → Overview metrics
 *   GET /api/admin/users           → User directory
 *   GET /api/admin/disputes        → Dispute arbitration
 *   GET /api/admin/verifications   → KYC/Verification desk
 */

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { RentHubLogo } from '@/components/common/RentHubLogo';
import {
  StatusPill,
  ShimmerButton,
  FormInput,
  FormTextarea,
  ModernModal,
} from '@/components/ui';
import { AdminKycReviewView } from '@/features/kyc/components/AdminKycReviewView';
import {
  Users,
  Building,
  Scale,
  FileCheck2,
  DollarSign,
  Activity,
  Search,
  CheckCircle2,
  Clock,
  RefreshCw,
  LogOut,
  Server,
  AlertTriangle,
  LayoutDashboard,
  TrendingUp,
} from 'lucide-react';

/* ── Types for API responses ── */
interface PlatformStats {
  users: { total: number; active: number; tenants: number; landlords: number; admins: number };
  properties: { total: number };
  tenancies: { total: number; active: number };
  disputes: { total: number; open: number };
  payments: { totalPaid: number; totalPending: number; totalOverdue: number };
  maintenance: { total: number; open: number };
  verifications: { pending: number };
  kyc?: { pending: number };
}

interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  roles: string[];
  status: 'active' | 'suspended';
  verified: boolean;
  joinedAt: string;
  propertiesCount: number;
  tenanciesCount: number;
}

interface AdminDisputeCase {
  id: string;
  tenancy_id: string;
  tenant_name: string;
  landlord_name: string;
  property_title: string;
  grounds: string;
  claim_amount: number;
  status: string;
  created_at: string;
  category: string;
  resolution_summary: string | null;
}

interface AdminVerification {
  id: string;
  user_id: string | null;
  property_id: string | null;
  status: string;
  document_url: string | null;
  created_at: string;
  user_name: string | null;
  user_email: string | null;
  badge_name: string | null;
  badge_code: string | null;
}

/* ── Authenticated fetch helper ── */
async function adminFetch<T>(path: string, accessToken: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...(options?.headers ?? {}),
    },
    credentials: 'include',
  });
  const json = await res.json();
  if (!res.ok || !json.success) throw new Error(json.error?.message || 'Request failed');
  return json.data as T;
}

export function AdminDashboard() {
  const { user, accessToken, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'kyc' | 'disputes' | 'escrow'>('overview');

  // Data states
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [disputes, setDisputes] = useState<AdminDisputeCase[]>([]);
  const [verifications, setVerifications] = useState<AdminVerification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [pendingKycCount, setPendingKycCount] = useState<number>(0);

  // Filters & Modals
  const [userSearch, setUserSearch] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<'all' | 'tenant' | 'landlord' | 'admin'>('all');
  const [selectedDispute, setSelectedDispute] = useState<AdminDisputeCase | null>(null);
  const [arbitrationDecision, setArbitrationDecision] = useState<'tenant' | 'landlord' | 'split'>('tenant');
  const [arbitrationNotes, setArbitrationNotes] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  /* ── Fetch all data from real API ── */
  const fetchAllData = useCallback(async () => {
    if (!accessToken) return;
    setIsRefreshing(true);
    setLoadError(null);
    try {
      const [statsData, usersData, disputesData, verificationsData] = await Promise.all([
        adminFetch<PlatformStats>('/api/admin/stats', accessToken),
        adminFetch<AdminUserRecord[]>('/api/admin/users', accessToken),
        adminFetch<AdminDisputeCase[]>('/api/admin/disputes', accessToken),
        adminFetch<AdminVerification[]>('/api/admin/verifications', accessToken),
      ]);
      setStats(statsData);
      setUsers(usersData);
      setDisputes(disputesData);
      setVerifications(verificationsData);
      setPendingKycCount(statsData.kyc?.pending ?? verificationsData.filter(v => v.status === 'PENDING').length);
    } catch (err: any) {
      setLoadError(err.message || 'Failed to load admin data');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [accessToken]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  /* ── Action Handlers (real API calls) ── */
  const handleToggleUserStatus = async (userId: string) => {
    if (!accessToken) return;
    try {
      await adminFetch(`/api/admin/users/${userId}/toggle-status`, accessToken, { method: 'PATCH' });
      const usersData = await adminFetch<AdminUserRecord[]>('/api/admin/users', accessToken);
      setUsers(usersData);
    } catch {}
  };

  const handleResolveDispute = async () => {
    if (!selectedDispute || !accessToken) return;
    try {
      await adminFetch(`/api/admin/disputes/${selectedDispute.id}/resolve`, accessToken, {
        method: 'PATCH',
        body: JSON.stringify({ decision: arbitrationDecision, notes: arbitrationNotes }),
      });
      const disputesData = await adminFetch<AdminDisputeCase[]>('/api/admin/disputes', accessToken);
      setDisputes(disputesData);
      const statsData = await adminFetch<PlatformStats>('/api/admin/stats', accessToken);
      setStats(statsData);
      setSelectedDispute(null);
      setArbitrationNotes('');
    } catch {}
  };

  // Filtered Users
  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole =
      selectedRoleFilter === 'all' || u.roles.includes(selectedRoleFilter);
    return matchesSearch && matchesRole;
  });

  // Pending verifications
  const pendingVerifications = verifications.filter(v => v.status === 'PENDING');

  /* ── Navigation items ── */
  const navItems = [
    { id: 'overview' as const, label: 'Overview', icon: LayoutDashboard, count: null },
    { id: 'users' as const, label: 'Users', icon: Users, count: users.length },
    { id: 'kyc' as const, label: 'Identity KYC', icon: FileCheck2, count: pendingKycCount },
    { id: 'disputes' as const, label: 'Disputes', icon: Scale, count: stats?.disputes.open ?? 0 },
    { id: 'escrow' as const, label: 'Financials', icon: DollarSign, count: null },
  ];

  /* ── Loading state ── */
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <span className="block h-9 w-9 animate-spin rounded-full border-[3px] border-slate-200 border-t-blue-600" />
          <span className="text-sm font-medium text-slate-500">Loading dashboard…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 font-sans text-slate-800">
      {/* ── Top Header ── */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="flex items-center gap-4">
          <RentHubLogo variant="original" size="md" />
          <div className="hidden h-5 w-px bg-slate-200 sm:block" />
          <div className="hidden items-center gap-2.5 sm:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
              Admin console
            </span>
            <span className="font-mono text-[11px] tracking-tight text-slate-500">Live API</span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={fetchAllData}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            aria-label="Refresh admin data"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span className="hidden md:inline">Refresh</span>
          </button>

          <div className="hidden h-5 w-px bg-slate-200 sm:block" />

          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-700 text-xs font-semibold text-white">
              {(user?.name || 'A')[0].toUpperCase()}
            </div>
            <div className="hidden text-left lg:block">
              <span className="block max-w-[130px] truncate text-xs font-semibold text-slate-900">
                {user?.name || 'Platform admin'}
              </span>
              <span className="block max-w-[150px] truncate font-mono text-[11px] text-slate-500">
                {user?.email}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => signOut()}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            aria-label="Sign out of RentHub"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* ── Main Body ── */}
      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Sidebar Navigation */}
        <aside className="w-full border-b border-slate-200 bg-white p-3 lg:min-h-[calc(100vh-57px)] lg:w-60 lg:border-b-0 lg:border-r lg:p-4">
          <nav aria-label="Admin sections" className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              Navigation
            </p>
            <div className="flex gap-1 overflow-x-auto pt-1.5 scrollbar-none lg:flex-col lg:gap-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex min-h-10 shrink-0 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 lg:w-full ${
                      isActive
                        ? 'border-blue-200 bg-blue-50 text-blue-800'
                        : 'border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 ${isActive ? 'text-blue-700' : 'text-slate-500'}`}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.count !== null && item.count > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                          isActive
                            ? 'bg-blue-600 text-white'
                            : 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* System status */}
          <div className="mt-5 hidden space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs lg:block">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                <Server className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                System
              </span>
              <span
                className={`font-mono text-[11px] font-semibold ${
                  loadError ? 'text-rose-700' : 'text-emerald-700'
                }`}
              >
                {loadError ? 'Error' : 'Healthy'}
              </span>
            </div>
            <div className="space-y-1 font-mono text-[11px] text-slate-500">
              <div className="flex justify-between">
                <span>Database</span>
                <span className="font-semibold text-slate-700">{loadError ? 'Error' : 'Connected'}</span>
              </div>
              <div className="flex justify-between">
                <span>Records</span>
                <span className="font-semibold text-slate-700">{users.length} users</span>
              </div>
              <div className="flex justify-between">
                <span>Source</span>
                <span className="font-semibold text-emerald-700">Live API</span>
              </div>
            </div>
          </div>
        </aside>

        {/* ── Content Area ── */}
        <main className="max-h-[calc(100vh-57px)] flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {/* Error Banner */}
          {loadError && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
              <div className="min-w-0">
                <span className="block text-sm font-semibold text-rose-900">Data load error</span>
                <span className="text-xs leading-relaxed text-rose-700">{loadError}</span>
              </div>
              <ShimmerButton size="sm" variant="secondary" onClick={fetchAllData} className="ml-auto shrink-0">
                Retry
              </ShimmerButton>
            </div>
          )}

          {/* ── VIEW 1: OVERVIEW ── */}
          {activeTab === 'overview' && stats && (
            <div className="space-y-6">
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-end sm:p-6">
                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
                    Platform Governance &amp; Audit
                  </p>
                  <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[#0B1B2B] sm:text-3xl">
                    Platform oversight &amp; live telemetry
                  </h1>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    Live verification queues, arbitration dockets, and directory metrics across Nepal.
                  </p>
                </div>
                <span className="self-start rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-mono text-[11px] font-semibold text-emerald-800 sm:self-auto">
                  Live PostgreSQL Connected
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs md:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                      <Users className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <StatusPill variant="success" size="sm">
                      Live
                    </StatusPill>
                  </div>
                  <h2 className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Platform users
                  </h2>
                  <p className="mt-1 font-display text-3xl font-bold tabular-nums tracking-tight text-slate-950">
                    {stats.users.total}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium">
                    <span className="text-blue-800">{stats.users.tenants} tenants</span>
                    <span className="text-emerald-800">{stats.users.landlords} landlords</span>
                    <span className="text-slate-700">{stats.users.admins} admins</span>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">
                    {stats.users.active} active · {stats.users.total - stats.users.active} suspended
                  </p>
                </section>

                <button
                  type="button"
                  onClick={() => setActiveTab('disputes')}
                  className="rounded-xl border border-slate-200 bg-white p-5 text-left shadow-xs transition-[border-color,box-shadow] hover:border-slate-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
                      <Scale className="h-4 w-4" aria-hidden="true" />
                    </span>
                    {stats.disputes.open > 0 ? (
                      <StatusPill variant="danger" size="sm">
                        Action needed
                      </StatusPill>
                    ) : (
                      <StatusPill variant="success" size="sm">
                        Clear
                      </StatusPill>
                    )}
                  </div>
                  <h2 className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Open disputes
                  </h2>
                  <p className="mt-1 font-display text-3xl font-bold tabular-nums tracking-tight text-slate-950">
                    {stats.disputes.open}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">of {stats.disputes.total} total</p>
                </button>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                    <Building className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h2 className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Active tenancies
                  </h2>
                  <p className="mt-1 font-display text-3xl font-bold tabular-nums tracking-tight text-slate-950">
                    {stats.tenancies.active}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">of {stats.tenancies.total} total</p>
                </section>

                <button
                  type="button"
                  onClick={() => setActiveTab('kyc')}
                  className="rounded-xl border border-slate-200 bg-white p-5 text-left shadow-xs transition-[border-color,box-shadow] hover:border-slate-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-800">
                      <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                    </span>
                    {pendingVerifications.length > 0 && (
                      <StatusPill variant="warning" size="sm">
                        {pendingVerifications.length} pending
                      </StatusPill>
                    )}
                  </div>
                  <h2 className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Verification queue
                  </h2>
                  <p className="mt-1 font-display text-3xl font-bold tabular-nums tracking-tight text-slate-950">
                    {pendingVerifications.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">awaiting review</p>
                </button>

                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                    <Activity className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h2 className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Properties and maintenance
                  </h2>
                  <div className="mt-2 space-y-1.5 text-sm">
                    <p className="flex items-baseline gap-2">
                      <span className="font-display text-2xl font-bold tabular-nums text-slate-950">
                        {stats.properties.total}
                      </span>
                      <span className="text-xs text-slate-500">properties</span>
                    </p>
                    <p className="flex items-baseline gap-2">
                      <span className="font-display text-2xl font-bold tabular-nums text-amber-800">
                        {stats.maintenance.open}
                      </span>
                      <span className="text-xs text-slate-500">open maintenance tickets</span>
                    </p>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* ── VIEW 2: USER DIRECTORY ── */}
          {activeTab === 'users' && (
            <div className="space-y-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
                    Administration
                  </p>
                  <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950">
                    User directory
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    {users.length} registered users, loaded from the live database.
                  </p>
                </div>

                <div
                  role="group"
                  aria-label="Filter users by role"
                  className="flex items-center gap-1 self-start rounded-lg border border-slate-200 bg-slate-100 p-1 text-xs sm:self-auto"
                >
                  {(['all', 'tenant', 'landlord', 'admin'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setSelectedRoleFilter(r)}
                      aria-pressed={selectedRoleFilter === r}
                      className={`min-h-8 rounded-md px-3 py-1.5 capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                        selectedRoleFilter === r
                          ? 'bg-white font-semibold text-slate-900 shadow-xs'
                          : 'font-medium text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-w-md">
                <FormInput
                  label="Search users"
                  placeholder="Search by name or email"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  leftIcon={<Search className="w-4 h-4 text-slate-500" />}
                />
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th scope="col" className="px-5 py-3">User</th>
                      <th scope="col" className="px-5 py-3">Roles</th>
                      <th scope="col" className="px-5 py-3">Verification</th>
                      <th scope="col" className="px-5 py-3">Status</th>
                      <th scope="col" className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                          No users match this search or role filter.
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => (
                        <tr key={u.id} className="transition-colors hover:bg-slate-50">
                          <td className="px-5 py-4">
                            <div className="font-semibold text-slate-900">{u.name}</div>
                            <div className="font-mono text-[11px] text-slate-500">{u.email}</div>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap gap-1.5">
                              {u.roles.map((r) => (
                                <span
                                  key={r}
                                  className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                                    r === 'admin'
                                      ? 'border-slate-300 bg-slate-100 text-slate-800'
                                      : r === 'landlord'
                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                      : 'border-blue-200 bg-blue-50 text-blue-800'
                                  }`}
                                >
                                  {r}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            {u.verified ? (
                              <span className="inline-flex items-center gap-1 font-medium text-emerald-800">
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-slate-500">
                                <Clock className="h-3.5 w-3.5" aria-hidden="true" /> Unverified
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-4">
                            <StatusPill
                              variant={u.status === 'active' ? 'success' : 'danger'}
                              size="sm"
                            >
                              {u.status}
                            </StatusPill>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleToggleUserStatus(u.id)}
                              className={`min-h-8 rounded-md border px-3 py-1.5 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                                u.status === 'active'
                                  ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              }`}
                            >
                              {u.status === 'active' ? 'Suspend' : 'Activate'}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── VIEW 3: VERIFICATION DESK (KYC) ── */}
          {activeTab === 'kyc' && (
            <AdminKycReviewView
              accessToken={accessToken!}
              onKycCountChange={setPendingKycCount}
              onKycReviewed={() => {
                void fetchAllData();
              }}
            />
          )}

          {/* ── VIEW 4: DISPUTE ARBITRATION ── */}
          {activeTab === 'disputes' && (
            <div className="space-y-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
                  Administration
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950">
                  Dispute arbitration
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  {disputes.length} total disputes ·{' '}
                  {
                    disputes.filter(
                      (d) => d.status !== 'RESOLVED_MUTUAL' && d.status !== 'RESOLVED_ARBITRATED'
                    ).length
                  }{' '}
                  open.
                </p>
              </div>

              {disputes.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-xs">
                  <Scale className="mx-auto mb-3 h-9 w-9 text-slate-500" aria-hidden="true" />
                  <p className="text-sm text-slate-600">No disputes have been filed yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {disputes.map((d) => (
                    <article
                      key={d.id}
                      className="space-y-3.5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                    >
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                        <div className="min-w-0">
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            {d.category} · {d.property_title}
                          </span>
                          <h2 className="mt-1 text-sm font-semibold text-slate-900">
                            {d.tenant_name} <span className="font-normal text-slate-500">vs</span>{' '}
                            {d.landlord_name}
                          </h2>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                            NPR {Number(d.claim_amount).toLocaleString()}
                          </span>
                          <StatusPill
                            variant={
                              d.status === 'RESOLVED_ARBITRATED' || d.status === 'RESOLVED_MUTUAL'
                                ? 'success'
                                : 'warning'
                            }
                            size="sm"
                          >
                            {d.status}
                          </StatusPill>
                        </div>
                      </div>

                      <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                        <span className="mb-0.5 block font-semibold text-slate-600">Grounds</span>
                        {d.grounds}
                      </p>

                      {d.resolution_summary && (
                        <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-900">
                          <span className="mb-0.5 block font-semibold">Resolution</span>
                          {d.resolution_summary}
                        </p>
                      )}

                      {d.status !== 'RESOLVED_ARBITRATED' && d.status !== 'RESOLVED_MUTUAL' && (
                        <div className="flex justify-end pt-1">
                          <ShimmerButton
                            size="sm"
                            variant="primary"
                            onClick={() => setSelectedDispute(d)}
                            leftIcon={<Scale className="w-3.5 h-3.5" />}
                          >
                            Issue arbitration
                          </ShimmerButton>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── VIEW 5: FINANCIALS ── */}
          {activeTab === 'escrow' && stats && (
            <div className="space-y-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-700">
                  Administration
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-950">
                  Financial overview
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Live payment data from across the platform.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    Rent collected
                  </span>
                  <div className="font-display text-2xl font-bold tabular-nums text-slate-950">
                    NPR {stats.payments.totalPaid.toLocaleString()}
                  </div>
                  <p className="text-[11px] text-slate-500">Successfully processed payments</p>
                </div>
                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Clock className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                    Pending payments
                  </span>
                  <div className="font-display text-2xl font-bold tabular-nums text-slate-950">
                    NPR {stats.payments.totalPending.toLocaleString()}
                  </div>
                  <p className="text-[11px] text-slate-500">Awaiting tenant action</p>
                </div>
                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-700" aria-hidden="true" />
                    Overdue amount
                  </span>
                  <div className="font-display text-2xl font-bold tabular-nums text-slate-950">
                    NPR {stats.payments.totalOverdue.toLocaleString()}
                  </div>
                  <p className="text-[11px] text-slate-500">Past due and requiring follow-up</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Building className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                    Properties registered
                  </span>
                  <div className="font-display text-2xl font-bold tabular-nums text-slate-950">
                    {stats.properties.total}
                  </div>
                </div>
                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Activity className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                    Maintenance tickets
                  </span>
                  <div className="font-display text-2xl font-bold tabular-nums text-slate-950">
                    {stats.maintenance.open}{' '}
                    <span className="text-sm font-normal text-slate-500">open</span> /{' '}
                    {stats.maintenance.total}{' '}
                    <span className="text-sm font-normal text-slate-500">total</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ── Arbitration Modal ── */}
      <ModernModal
        isOpen={Boolean(selectedDispute)}
        onClose={() => setSelectedDispute(null)}
        title="Issue binding arbitration"
        subtitle={`${selectedDispute?.tenant_name} vs ${selectedDispute?.landlord_name} — ${selectedDispute?.property_title}`}
        footer={
          <>
            <ShimmerButton size="md" variant="outline" onClick={() => setSelectedDispute(null)}>
              Cancel
            </ShimmerButton>
            <ShimmerButton size="md" variant="primary" onClick={handleResolveDispute}>
              Record decision
            </ShimmerButton>
          </>
        }
      >
        <div className="space-y-4 text-xs text-slate-800">
          <div className="space-y-1 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <span className="font-semibold text-slate-700">Claim summary</span>
            <p className="leading-relaxed text-slate-600">{selectedDispute?.grounds}</p>
            <div className="pt-1 font-semibold tabular-nums text-slate-900">
              Claim amount: NPR {Number(selectedDispute?.claim_amount ?? 0).toLocaleString()}
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="block font-semibold text-slate-700">Arbitration verdict</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                { id: 'tenant' as const, label: 'Refund to tenant' },
                { id: 'landlord' as const, label: 'Release to landlord' },
                { id: 'split' as const, label: '50/50 split' },
              ].map((opt) => {
                const isSelected = arbitrationDecision === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-center justify-center rounded-lg border p-3 text-center text-xs font-semibold transition-colors focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-2 ${
                      isSelected
                        ? 'border-blue-300 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="arbitration-decision"
                      value={opt.id}
                      checked={isSelected}
                      onChange={() => setArbitrationDecision(opt.id)}
                      className="sr-only"
                    />
                    {opt.label}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <FormTextarea
            label="Notes and rationale"
            rows={3}
            placeholder="Cite evidence or inspection reports"
            value={arbitrationNotes}
            onChange={(e) => setArbitrationNotes(e.target.value)}
          />
        </div>
      </ModernModal>
    </div>
  );
}
