import React from 'react';
import { motion } from 'motion/react';
import {
  LayoutDashboard,
  Building,
  FileText,
  FileCheck2,
  DollarSign,
  Wrench,
  Scale,
  Settings,
  LogOut,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { RentHubLogo } from '@/components/common/RentHubLogo';
import { useAuth } from '@/features/auth/AuthContext';

export type LandlordTab =
  | 'overview'
  | 'properties'
  | 'applications'
  | 'leases'
  | 'financials'
  | 'maintenance'
  | 'disputes'
  | 'settings';

interface LandlordSidebarProps {
  activeTab: LandlordTab;
  onSelectTab: (tab: LandlordTab) => void;
  pendingAppsCount: number;
  openMaintenanceCount: number;
  unsignedLeasesCount: number;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSignOut: () => void;
  isSigningOut: boolean;
}

type NavItem = {
  id: LandlordTab;
  label: string;
  icon: React.ElementType;
  badge?: number;
  badgeTone?: 'info' | 'warning' | 'danger';
};

export function LandlordSidebar({
  activeTab,
  onSelectTab,
  pendingAppsCount,
  openMaintenanceCount,
  unsignedLeasesCount,
  collapsed,
  onToggleCollapse,
  onSignOut,
  isSigningOut,
}: LandlordSidebarProps) {
  const { user } = useAuth();

  const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
    {
      label: 'Portfolio',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'properties', label: 'Properties', icon: Building },
        {
          id: 'applications',
          label: 'Applications',
          icon: FileText,
          badge: pendingAppsCount,
          badgeTone: 'info',
        },
      ],
    },
    {
      label: 'Tenancy',
      items: [
        {
          id: 'leases',
          label: 'Leases',
          icon: FileCheck2,
          badge: unsignedLeasesCount,
          badgeTone: 'warning',
        },
        { id: 'financials', label: 'Rent and financials', icon: DollarSign },
        {
          id: 'maintenance',
          label: 'Maintenance',
          icon: Wrench,
          badge: openMaintenanceCount,
          badgeTone: 'danger',
        },
      ],
    },
    {
      label: 'Account',
      items: [
        { id: 'disputes', label: 'Disputes', icon: Scale },
        { id: 'settings', label: 'Settings and KYC', icon: Settings },
      ],
    },
  ];

  const badgeClasses: Record<NonNullable<NavItem['badgeTone']>, string> = {
    info: 'bg-blue-50 text-blue-800 ring-1 ring-inset ring-blue-200',
    warning: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200',
    danger: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200',
  };

  return (
    <aside
      className={`relative z-30 hidden select-none flex-col border-r border-slate-200 bg-white shadow-xs transition-all duration-300 md:flex ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
        <div className="flex min-w-0 items-center gap-2.5 overflow-hidden">
          <RentHubLogo variant="original" size="sm" className="shrink-0" />
          {!collapsed && (
            <span className="rounded-full border border-slate-200 bg-[#F8FAFC] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0B1B2B]">
              Landlord
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Landlord sections" className="flex-1 space-y-5 overflow-y-auto p-3">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="mb-1.5 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    aria-label={collapsed ? item.label : undefined}
                    className={`relative flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 font-heading text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2196F3] ${
                      isActive
                        ? 'text-[#0B1B2B]'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B1B2B]'
                    }`}
                    title={collapsed ? item.label : undefined}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="landlord-sidebar-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-lg border border-blue-200 bg-blue-50/90"
                        aria-hidden="true"
                      />
                    )}
                    <Icon
                      className={`relative z-10 h-4 w-4 shrink-0 ${
                        isActive ? 'text-[#1565C0]' : 'text-slate-500'
                      }`}
                      aria-hidden="true"
                    />

                    {!collapsed && <span className="relative z-10 flex-1 truncate text-left">{item.label}</span>}

                    {Boolean(item.badge && item.badge > 0) && (
                      <span
                        className={`relative z-10 shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                          badgeClasses[item.badgeTone ?? 'info']
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Account footer */}
      <div className="space-y-3 border-t border-slate-200 bg-slate-50 p-3.5">
        <div className="flex items-center gap-3">
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt=""
              className="h-8 w-8 shrink-0 rounded-full border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-700 text-xs font-semibold text-white">
              {user?.name?.[0] ?? 'L'}
            </div>
          )}

          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900">{user?.name}</p>
              <p className="flex items-center gap-1 truncate text-[11px] font-medium text-emerald-700">
                <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-700" aria-hidden="true" />
                Verified landlord
              </p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onSignOut}
          disabled={isSigningOut}
          className={`flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-60 ${
            collapsed ? 'px-2' : ''
          }`}
          aria-label="Sign out of RentHub"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          {!collapsed && <span>{isSigningOut ? 'Signing out…' : 'Sign out'}</span>}
        </button>
      </div>
    </aside>
  );
}
