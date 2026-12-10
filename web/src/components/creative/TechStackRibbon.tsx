import { SiReact, SiTypescript, SiPostgresql, SiOpenstreetmap } from 'react-icons/si';
import { ShieldCheck, Scales, Buildings } from '@phosphor-icons/react';

const ITEMS = [
  { label: 'PostGIS Spatial Indexing', Icon: SiPostgresql },
  { label: 'OpenStreetMap Tile Layer', Icon: SiOpenstreetmap },
  { label: 'Type-Safe Tenancy Engine', Icon: SiTypescript },
  { label: 'React 18 Light Workspace', Icon: SiReact },
  { label: 'Muluki Civil Code 2074', Icon: Scales },
  { label: 'Admin KYC Desk', Icon: ShieldCheck },
  { label: 'Multi-Unit Asset Portfolio', Icon: Buildings },
];

export function TechStackRibbon() {
  return (
    <div className="border-y border-slate-200 bg-white/90 py-3.5">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2.5 px-4 sm:px-6 lg:px-8">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
          Infrastructure &amp; Statutory Stack
        </span>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {ITEMS.map(({ label, Icon }) => (
            <div key={label} className="inline-flex items-center gap-2 text-xs font-medium text-[#132d45]">
              <Icon className="h-4 w-4 text-[#1565C0]" aria-hidden="true" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
