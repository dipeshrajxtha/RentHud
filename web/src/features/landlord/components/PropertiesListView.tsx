import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Building,
  Plus,
  MapPin,
  Layers,
  ChevronDown,
  ChevronUp,
  Bed,
  Bath,
  Search,
  Trash2,
  Edit2,
  Camera,
  User,
} from 'lucide-react';
import type { LandlordProperty, LandlordUnit, LandlordLease } from '@/types/landlord';
import { FormInput, StatusPill, ModernModal } from '@/components/ui';

type OccupancyFilter = 'ALL' | 'OCCUPIED' | 'PARTIAL' | 'VACANT';

type PendingDeletion =
  | { kind: 'property'; propertyId: string; title: string }
  | { kind: 'unit'; propertyId: string; unitId: string; title: string; unitLabel: string };

interface PropertiesListViewProps {
  properties: LandlordProperty[];
  leases?: LandlordLease[];
  onOpenAddProperty: () => void;
  onOpenEditProperty: (property: LandlordProperty) => void;
  onOpenManagePhotos: (property: LandlordProperty) => void;
  onOpenAddUnit: (property: LandlordProperty) => void;
  onOpenEditUnit: (property: LandlordProperty, unit: LandlordUnit) => void;
  onDeleteProperty: (propertyId: string) => Promise<void>;
  onDeleteUnit: (propertyId: string, unitId: string) => Promise<void>;
}

export function PropertiesListView({
  properties,
  leases = [],
  onOpenAddProperty,
  onOpenEditProperty,
  onOpenManagePhotos,
  onOpenAddUnit,
  onOpenEditUnit,
  onDeleteProperty,
  onDeleteUnit,
}: PropertiesListViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<OccupancyFilter>('ALL');
  const [expandedPropertyId, setExpandedPropertyId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [pendingDeletion, setPendingDeletion] = useState<PendingDeletion | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filteredProperties = useMemo(() => {
    return properties.filter((p) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q);

      if (!matchesSearch) return false;

      const totalU = p.unitsCount || p.units?.length || 0;
      const availU =
        p.availableUnitsCount ??
        p.units?.filter((u) => u.availabilityStatus === 'AVAILABLE').length ??
        0;
      const occU = Math.max(0, totalU - availU);

      if (filter === 'OCCUPIED') return totalU > 0 && availU === 0;
      if (filter === 'VACANT') return totalU > 0 && occU === 0;
      if (filter === 'PARTIAL') return totalU > 0 && occU > 0 && availU > 0;
      return true;
    });
  }, [properties, searchQuery, filter]);

  const toggleExpand = (id: string) => {
    setExpandedPropertyId((prev) => (prev === id ? null : id));
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeletion) return;
    const target = pendingDeletion;
    setDeletingId(target.kind === 'property' ? target.propertyId : target.unitId);
    setDeleteError(null);
    try {
      if (target.kind === 'property') {
        await onDeleteProperty(target.propertyId);
      } else {
        await onDeleteUnit(target.propertyId, target.unitId);
      }
      setPendingDeletion(null);
    } catch (err: any) {
      setDeleteError(
        err?.message || 'Unable to remove this item right now. Check for active leases or tenants.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Editorial Asset Portfolio Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-end sm:p-6">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
            Physical Real Estate Registry
          </span>
          <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[#0B1B2B] sm:text-3xl">
            My property assets
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Manage residential buildings, floor layouts, gallery photography, and rentable unit inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddProperty}
          className="inline-flex h-11 items-center justify-center gap-2 shrink-0 rounded-xl bg-[#0B1B2B] px-5 font-heading text-xs font-semibold text-white transition-colors hover:bg-[#132d45]"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Property</span>
        </button>
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        <FormInput
          containerClassName="w-full md:w-80"
          leftIcon={<Search className="w-4 h-4" />}
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by building name, address, or city…"
        />

        <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto scrollbar-none pb-1 md:pb-0 font-display">
          {[
            { id: 'ALL', label: 'All Properties' },
            { id: 'OCCUPIED', label: '100% Occupied' },
            { id: 'PARTIAL', label: 'Partially Vacant' },
            { id: 'VACANT', label: 'Fully Vacant' },
          ].map((tab) => {
            const isSelected = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as OccupancyFilter)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                  isSelected
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200/70 text-slate-700 border-slate-200/80'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Property Cards List */}
      {filteredProperties.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-12 text-center shadow-xs">
          <Building className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900 font-display">No matching properties found</h3>
          <p className="text-xs max-w-sm mx-auto mt-1 text-slate-500">
            {searchQuery
              ? 'Try clearing your search query or switching filters to see your properties.'
              : 'You have not listed any properties yet. Add your first building to start managing rent.'}
          </p>
          <button
            type="button"
            onClick={onOpenAddProperty}
            className="mt-4 btn-primary btn-sm inline-flex items-center gap-2 font-display"
          >
            <Plus className="w-4 h-4" />
            <span>List Property</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredProperties.map((prop) => {
            const isExpanded = expandedPropertyId === prop.id;
            const units = prop.units ?? [];
            const totalU = prop.unitsCount || units.length;
            const availU =
              prop.availableUnitsCount ??
              units.filter((u) => u.availabilityStatus === 'AVAILABLE').length;
            const occU = Math.max(0, totalU - availU);
            const rate = totalU > 0 ? Math.round((occU / totalU) * 100) : 0;

            const minRent = units.length > 0 ? Math.min(...units.map((u) => u.monthlyRent)) : null;
            const maxRent = units.length > 0 ? Math.max(...units.map((u) => u.monthlyRent)) : null;

            return (
              <div
                key={prop.id}
                className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden transition-all duration-200 shadow-xs hover:border-slate-300"
              >
                {/* Main Property Card Summary Bar */}
                <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    {prop.coverPhotoUrl ? (
                      <button
                        type="button"
                        onClick={() => onOpenManagePhotos(prop)}
                        className="group/cover relative shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                        aria-label={`Manage photos for ${prop.title}`}
                        title="Manage property photos"
                      >
                        <img
                          src={prop.coverPhotoUrl}
                          alt=""
                          className="h-16 w-16 rounded-xl border border-slate-200 object-cover sm:h-20 sm:w-20"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/placeholder.png';
                          }}
                        />
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-slate-950/40 text-white opacity-0 transition-opacity group-hover/cover:opacity-100 group-focus-visible:opacity-100">
                          <Camera className="h-5 w-5" aria-hidden="true" />
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenManagePhotos(prop)}
                        className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-blue-700 transition-colors hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 sm:h-20 sm:w-20"
                        title="Upload photos for this property"
                        aria-label={`Add photos for ${prop.title}`}
                      >
                        <Camera className="mb-0.5 h-5 w-5" aria-hidden="true" />
                        <span className="text-[11px] font-semibold">Add photo</span>
                      </button>
                    )}

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h2 className="text-base font-bold text-slate-900 font-display truncate">{prop.title}</h2>
                        <StatusPill
                          variant={rate === 100 ? 'success' : rate > 0 ? 'warning' : 'neutral'}
                          size="sm"
                        >
                          {rate}% Occupied ({occU}/{totalU} Units)
                        </StatusPill>
                      </div>

                      <p className="text-xs flex items-center gap-1.5 truncate text-slate-500">
                        <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>{prop.address}, {prop.city}</span>
                      </p>

                      <div className="flex items-center gap-3 text-xs mt-2 text-slate-600">
                        <span className="flex items-center gap-1">
                          <Layers className="w-3.5 h-3.5 text-slate-500" />
                          {prop.totalFloors} Floors
                        </span>
                        {minRent !== null && (
                          <span className="font-bold text-slate-900 font-display">
                            NPR {minRent.toLocaleString()}{minRent !== maxRent ? '–' + maxRent?.toLocaleString() : ''} /mo
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions & Expansion Toggle */}
                  <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenManagePhotos(prop)}
                      className="btn-secondary btn-sm flex items-center gap-1.5 font-display"
                      title="Manage property photos"
                    >
                      <Camera className="w-3.5 h-3.5 text-slate-600" />
                      <span>Photos ({prop.photos?.length || 0})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenAddUnit(prop)}
                      className="btn-secondary btn-sm flex items-center gap-1.5 font-display"
                    >
                      <Plus className="w-3.5 h-3.5 text-slate-600" />
                      <span>Add Unit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenEditProperty(prop)}
                      className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                      title="Edit property details"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setPendingDeletion({
                          kind: 'property',
                          propertyId: prop.id,
                          title: prop.title,
                        })
                      }
                      disabled={deletingId === prop.id}
                      className="flex min-h-11 min-w-11 items-center justify-center rounded-xl p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                      aria-label={`Remove property ${prop.title}`}
                      title="Deactivate property"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleExpand(prop.id)}
                      className="btn-ghost btn-sm flex items-center gap-1.5 font-display text-slate-700 hover:bg-slate-100"
                    >
                      <span>Units ({units.length})</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Units Accordion Drawer */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="p-5 sm:p-6 space-y-3 bg-slate-50/70 border-t border-slate-200/80"
                    >
                      <div className="flex items-center justify-between pb-2">
                        <span className="text-xs font-bold uppercase tracking-wider font-display text-slate-800">
                          Rentable Units in this Property
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenAddUnit(prop)}
                          className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 font-display"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add another unit</span>
                        </button>
                      </div>

                      {units.length === 0 ? (
                        <p className="text-xs py-3 text-center text-slate-500">
                          No units configured yet. Click Add Unit to set up apartments/rooms.
                        </p>
                      ) : (
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {units.map((unit) => {
                            const isAvailable = unit.availabilityStatus === 'AVAILABLE';
                            const isOnRent = unit.availabilityStatus === 'ON_RENT';
                            const activeLease = leases.find(
                              (l) => l.unitId === unit.id && l.status === 'active'
                            );

                            return (
                              <div
                                key={unit.id}
                                className="bg-white p-4 rounded-2xl space-y-2.5 flex flex-col justify-between border border-slate-200 shadow-xs"
                              >
                                <div>
                                  <div className="flex items-start justify-between gap-2">
                                    <div>
                                      <h4 className="text-xs font-bold text-slate-900 font-display">{unit.unitIdentifier}</h4>
                                      <p className="text-[11px] text-slate-500">Floor {unit.floorNumber}</p>
                                    </div>
                                    <StatusPill
                                      variant={isAvailable ? 'success' : isOnRent ? 'info' : 'warning'}
                                      size="sm"
                                    >
                                      {unit.availabilityStatus}
                                    </StatusPill>
                                  </div>

                                  <div className="flex items-center gap-3 text-[11px] mt-2 text-slate-500">
                                    <span className="flex items-center gap-1">
                                      <Bed className="w-3.5 h-3.5 text-blue-600" />
                                      {unit.bedrooms} BHK
                                    </span>
                                    <span className="flex items-center gap-1">
                                      <Bath className="w-3.5 h-3.5 text-blue-600" />
                                      {unit.bathrooms} Bath
                                    </span>
                                    {unit.areaSqft && (
                                      <span>{unit.areaSqft} sqft</span>
                                    )}
                                  </div>

                                  <div className="mt-2 text-xs">
                                    <span className="font-bold text-slate-900 font-display">
                                      NPR {unit.monthlyRent?.toLocaleString()}
                                    </span>
                                    <span className="text-[11px] text-slate-500"> / month</span>
                                    {unit.securityDeposit > 0 && (
                                      <span className="text-[11px] block text-slate-500">
                                        Deposit: NPR {unit.securityDeposit?.toLocaleString()}
                                      </span>
                                    )}
                                  </div>

                                  {/* Active Tenant Badge */}
                                  {isOnRent && activeLease && (
                                    <div className="mt-2.5 p-2 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center gap-2">
                                      <User className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                      <div className="text-[11px] truncate">
                                        <span className="text-emerald-800">Tenant: </span>
                                        <strong className="text-emerald-950 font-bold">{activeLease.tenantName}</strong>
                                      </div>
                                    </div>
                                  )}
                                </div>

                                <div className="pt-2 flex items-center justify-end gap-1.5 border-t border-slate-100">
                                  <button
                                    type="button"
                                    onClick={() => onOpenEditUnit(prop, unit)}
                                    className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg transition-colors text-xs font-medium flex items-center gap-1 hover:bg-slate-100"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPendingDeletion({
                                        kind: 'unit',
                                        propertyId: prop.id,
                                        unitId: unit.id,
                                        title: prop.title,
                                        unitLabel: unit.unitIdentifier,
                                      })
                                    }
                                    className="flex min-h-11 min-w-11 items-center justify-center rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700"
                                    aria-label={`Delete unit ${unit.unitIdentifier}`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}

      <ModernModal
        isOpen={Boolean(pendingDeletion)}
        onClose={() => {
          setPendingDeletion(null);
          setDeleteError(null);
        }}
        title={pendingDeletion?.kind === 'unit' ? 'Delete this unit?' : 'Remove this property?'}
        subtitle={
          pendingDeletion?.kind === 'unit'
            ? 'Unoccupied units with no tenancy history are permanently deleted from the system.'
            : 'Unoccupied properties with no tenant or active lease are permanently removed from RentHub.'
        }
        maxWidth="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setPendingDeletion(null);
                setDeleteError(null);
              }}
              disabled={Boolean(deletingId)}
              className="btn-secondary justify-center disabled:opacity-50"
            >
              Keep {pendingDeletion?.kind === 'unit' ? 'unit' : 'property'}
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={Boolean(deletingId)}
              className="btn-danger justify-center disabled:opacity-50"
            >
              {deletingId
                ? 'Removing…'
                : pendingDeletion?.kind === 'unit'
                ? 'Delete unit'
                : 'Remove property'}
            </button>
          </>
        }
      >
        {pendingDeletion && (
          <div className="space-y-3">
            {deleteError && (
              <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                {deleteError}
              </div>
            )}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
              <p className="font-semibold text-slate-900">{pendingDeletion.title}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {pendingDeletion.kind === 'unit'
                  ? `Unit ${pendingDeletion.unitLabel}`
                  : 'Whole property and its units'}
              </p>
            </div>
          </div>
        )}
      </ModernModal>
    </div>
  );
}
