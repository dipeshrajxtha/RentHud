import { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Check,
  ChevronRight,
  ChevronLeft,
  Upload,
  Star,
  Building2,
  MapPin,
  Home,
  Camera,
  ClipboardCheck,
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { CreatePropertyDto, CreateUnitDto } from '@/types/landlord';
import {
  FormInput,
  FormSelect,
  FormTextarea,
  StepIndicator,
  ShimmerButton,
  StatusPill,
  ModernModal,
} from '@/components/ui';

interface AddPropertyModalProps {
  onClose: () => void;
  onSubmit: (propertyDto: CreatePropertyDto, unitsDto: CreateUnitDto[]) => Promise<void>;
}

// Leaflet default pin icon fix
const customPin = L.divIcon({
  className: 'custom-landlord-pin',
  html: `<div style="background-color: #1d4ed8; width: 28px; height: 28px; border-radius: 50%; border: 3px solid white; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; color: white;">
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path></svg>
  </div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function FlyToLocation({ position }: { position: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(position, map.getZoom(), { animate: true, duration: 1 });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position[0], position[1]]);
  return null;
}

function MapInvalidateSize() {
  const map = useMap();
  useEffect(() => {
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [map]);
  return null;
}

async function compressPhotoIfNeeded(file: File): Promise<string> {
  const raw = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  if (file.size <= 1.2 * 1024 * 1024) return raw;

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(raw);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => resolve(raw);
    img.src = raw;
  });
}

function MapPinPicker({
  position,
  onChange,
}: {
  position: [number, number];
  onChange: (pos: [number, number]) => void;
}) {
  useMapEvents({
    click(e) {
      onChange([e.latlng.lat, e.latlng.lng]);
    },
  });

  return <Marker position={position} icon={customPin} />;
}

interface LocalPhoto {
  id: string;
  data?: string;
  url?: string;
  caption?: string;
  isCover: boolean;
}

export function AddPropertyModal({ onClose, onSubmit }: AddPropertyModalProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Step 1: Specs
  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Kathmandu');
  const [postalCode, setPostalCode] = useState('44600');
  const [totalFloors, setTotalFloors] = useState<number>(3);
  const [description, setDescription] = useState('');

  // Step 2: Location (Default centered on Kathmandu Durbar Marg: 27.7080, 85.3200)
  const [coords, setCoords] = useState<[number, number]>([27.7080, 85.3200]);
  const [geoState, setGeoState] = useState<'idle' | 'locating' | 'done' | 'denied'>('idle');

  // Step 3: Units
  const [units, setUnits] = useState<CreateUnitDto[]>([
    {
      unitIdentifier: 'Unit 101',
      floorNumber: 1,
      bedrooms: 2,
      bathrooms: 1,
      areaSqft: 650,
      monthlyRent: 22000,
      securityDeposit: 44000,
      availabilityStatus: 'AVAILABLE',
    },
  ]);

  // Step 4: Photos
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [urlPhotoInput, setUrlPhotoInput] = useState('');
  const [captionPhotoInput, setCaptionPhotoInput] = useState('');
  const [isPhotoDragOver, setIsPhotoDragOver] = useState(false);
  const photoFileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    const files = Array.from(fileList);
    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        setErrorMsg(`"${file.name}" is not a supported image format.`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        setErrorMsg(`"${file.name}" exceeds the 10MB limit per photo.`);
        continue;
      }
      try {
        const compressedData = await compressPhotoIfNeeded(file);
        setPhotos((prev) => {
          const isCover = prev.length === 0;
          return [
            ...prev,
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              data: compressedData,
              caption: file.name.replace(/\.[^/.]+$/, ''),
              isCover,
            },
          ];
        });
      } catch {
        setErrorMsg(`Failed to read image "${file.name}".`);
      }
    }
  };

  const handleAddUrlPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlPhotoInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\/.+/i.test(trimmed)) {
      setErrorMsg('Please enter a valid http:// or https:// image URL.');
      return;
    }
    setErrorMsg(null);
    setPhotos((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url: trimmed,
        caption: captionPhotoInput.trim() || undefined,
        isCover: prev.length === 0,
      },
    ]);
    setUrlPhotoInput('');
    setCaptionPhotoInput('');
  };

  const handleSetCoverPhoto = (id: string) => {
    setPhotos((prev) =>
      prev.map((p) => ({
        ...p,
        isCover: p.id === id,
      }))
    );
  };

  const handleRemovePhoto = (id: string) => {
    setPhotos((prev) => {
      const remaining = prev.filter((p) => p.id !== id);
      const wasCover = prev.find((p) => p.id === id)?.isCover;
      if (wasCover && remaining.length > 0 && !remaining.some((p) => p.isCover)) {
        remaining[0].isCover = true;
      }
      return remaining;
    });
  };

  // Unit form helper
  const addUnitField = () => {
    const nextIdx = units.length + 1;
    setUnits((prev) => [
      ...prev,
      {
        unitIdentifier: `Unit ${nextIdx}01`,
        floorNumber: Math.min(totalFloors, nextIdx),
        bedrooms: 2,
        bathrooms: 1,
        areaSqft: 750,
        monthlyRent: 25000,
        securityDeposit: 50000,
        availabilityStatus: 'AVAILABLE',
      },
    ]);
  };

  const removeUnitField = (idx: number) => {
    if (units.length <= 1) return;
    setUnits((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateUnitField = (idx: number, field: keyof CreateUnitDto, val: any) => {
    setUnits((prev) =>
      prev.map((u, i) => (i === idx ? { ...u, [field]: val } : u))
    );
  };

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Auto-locate landlord when they enter Step 2
  useEffect(() => {
    if (step !== 2 || geoState !== 'idle') return;
    if (!navigator.geolocation) {
      setGeoState('denied');
      return;
    }
    setGeoState('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!isMountedRef.current) return;
        setCoords([pos.coords.latitude, pos.coords.longitude]);
        setGeoState('done');
      },
      () => {
        if (!isMountedRef.current) return;
        setGeoState('denied'); // Falls back to Kathmandu default
      },
      { timeout: 8000, maximumAge: 60000 }
    );
  }, [step, geoState]);

  const validateStepAndAdvance = () => {
    setErrorMsg(null);
    if (step === 1) {
      if (title.trim().length < 2) {
        setErrorMsg('Property name must be at least 2 characters.');
        return;
      }
      if (address.trim().length < 3) {
        setErrorMsg('Street address must be at least 3 characters.');
        return;
      }
    }
    if (step === 3) {
      const seenIdentifiers = new Set<string>();
      for (let i = 0; i < units.length; i++) {
        const u = units[i];
        const ident = (u.unitIdentifier || '').trim();
        if (!ident) {
          setErrorMsg(`Unit #${i + 1} needs a unit name/identifier.`);
          return;
        }
        const key = ident.toLowerCase();
        if (seenIdentifiers.has(key)) {
          setErrorMsg(`Duplicate unit identifier "${ident}". Each unit in a property must have a unique name.`);
          return;
        }
        seenIdentifiers.add(key);
        if (!u.monthlyRent || Number(u.monthlyRent) <= 0) {
          setErrorMsg(`Unit "${ident}" must have a positive monthly rent in NPR.`);
          return;
        }
      }
    }
    setStep((s) => Math.min(5, s + 1) as any);
  };

  const handleFinalSubmit = async () => {
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const sanitizedUnits: CreateUnitDto[] = units.map((u) => ({
        ...u,
        unitIdentifier: u.unitIdentifier.trim(),
        floorNumber: Number(u.floorNumber) || 1,
        bedrooms: Math.max(0, Number(u.bedrooms) || 0),
        bathrooms: Math.max(0, Number(u.bathrooms) || 0),
        areaSqft: u.areaSqft && Number(u.areaSqft) > 0 ? Number(u.areaSqft) : undefined,
        monthlyRent: Number(u.monthlyRent),
        securityDeposit: Math.max(0, Number(u.securityDeposit) || 0),
      }));

      const propertyDto: CreatePropertyDto = {
        title: title.trim(),
        description: description.trim() || undefined,
        address: address.trim(),
        city: city.trim(),
        postalCode: postalCode.trim() || undefined,
        latitude: coords[0],
        longitude: coords[1],
        totalFloors: Number(totalFloors) || 1,
        photos: photos.map((p) => ({
          data: p.data,
          url: p.url,
          caption: p.caption,
          isCover: p.isCover,
        })),
      };

      await onSubmit(propertyDto, sanitizedUnits);
      if (isMountedRef.current) {
        onClose();
      }
    } catch (err: any) {
      if (isMountedRef.current) {
        setErrorMsg(err.message || 'Failed to list property');
        setIsSubmitting(false);
      }
    }
  };

  return (
    <ModernModal
      isOpen
      onClose={onClose}
      maxWidth="2xl"
      title={
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold text-slate-950">List a new property</span>
          <StatusPill variant="info" size="sm">
            Step {step} of 5
          </StatusPill>
        </div>
      }
      subtitle={
        step === 1
          ? 'Building details'
          : step === 2
          ? 'Location pin'
          : step === 3
          ? 'Rentable units'
          : step === 4
          ? 'Property photos'
          : 'Review and publish'
      }
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1) as any)}
              className="btn-secondary justify-center"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
          ) : (
            <span />
          )}

          {step < 5 ? (
            <ShimmerButton
              size="md"
              variant="primary"
              disabled={step === 1 && (title.trim().length < 2 || address.trim().length < 3)}
              onClick={validateStepAndAdvance}
              rightIcon={<ChevronRight className="w-4 h-4" />}
            >
              Next
            </ShimmerButton>
          ) : (
            <ShimmerButton
              size="md"
              variant="primary"
              disabled={isSubmitting}
              isLoading={isSubmitting}
              onClick={handleFinalSubmit}
              leftIcon={<Check className="w-4 h-4" />}
            >
              {isSubmitting ? 'Creating…' : 'Confirm and publish'}
            </ShimmerButton>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        <StepIndicator
          currentStep={step}
          steps={[
            { label: 'Details', icon: <Building2 className="w-3.5 h-3.5" /> },
            { label: 'Location', icon: <MapPin className="w-3.5 h-3.5" /> },
            { label: 'Units', icon: <Home className="w-3.5 h-3.5" /> },
            { label: 'Photos', icon: <Camera className="w-3.5 h-3.5" /> },
            { label: 'Review', icon: <ClipboardCheck className="w-3.5 h-3.5" /> },
          ]}
        />

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {/* STEP 1: GENERAL SPECS */}
          {step === 1 && (
            <div className="space-y-4">
              <FormInput
                label="Building / Property Name"
                required
                placeholder="e.g. Sanepa Residency or Lalitpur Garden Villa"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                leftIcon={<Building2 className="w-4 h-4 text-slate-500" />}
              />

              <div className="grid sm:grid-cols-2 gap-4">
                <FormSelect
                  label="City"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  options={[
                    { value: 'Kathmandu', label: 'Kathmandu' },
                    { value: 'Lalitpur', label: 'Lalitpur' },
                    { value: 'Bhaktapur', label: 'Bhaktapur' },
                    { value: 'Pokhara', label: 'Pokhara' },
                    { value: 'Biratnagar', label: 'Biratnagar' },
                    { value: 'Chitwan', label: 'Chitwan' },
                  ]}
                />

                <FormInput
                  label="Postal Code"
                  placeholder="44600"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                />
              </div>

              <FormInput
                label="Street Address & Landmark"
                required
                placeholder="e.g. Ward 2, Sanepa Chowk (near British School)"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                leftIcon={<MapPin className="w-4 h-4 text-slate-500" />}
              />

              <div className="grid sm:grid-cols-2 gap-4">
                <FormInput
                  label="Total Floors"
                  type="number"
                  min={1}
                  max={30}
                  value={totalFloors}
                  onChange={(e) => setTotalFloors(parseInt(e.target.value) || 1)}
                />
              </div>

              <FormTextarea
                label="Property Description"
                rows={3}
                placeholder="Describe your residential building, neighborhood amenities, solar backup, water facilities, and security..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxChars={500}
              />
            </div>
          )}

          {/* STEP 2: LOCATION MAP */}
          {step === 2 && (
            <div className="space-y-3 text-xs">
              {geoState === 'locating' && (
                <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 flex items-center gap-2">
                  <svg className="animate-spin w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                  <span>Locating your current position…</span>
                </div>
              )}
              {geoState === 'denied' && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">
                  Location access denied — map defaulted to Kathmandu. Click the map to pin your building.
                </div>
              )}
              {(geoState === 'idle' || geoState === 'done') && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-blue-900">
                  <span className="block font-semibold">Pin your exact building location</span>
                  {geoState === 'done' ? 'Map centered on your current location. ' : ''}
                  Click anywhere on the map to place the pin. This stores accurate PostGIS coordinates (<code className="text-[11px] font-mono">GEOGRAPHY(Point, 4326)</code>) for geospatial tenant discovery.
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500 mr-1">Jump to area:</span>
                {[
                  { name: 'Kathmandu Center', pos: [27.708, 85.32] as [number, number] },
                  { name: 'Sanepa / Lalitpur', pos: [27.684, 85.308] as [number, number] },
                  { name: 'Bhaktapur', pos: [27.671, 85.429] as [number, number] },
                ].map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => setCoords(preset.pos)}
                    className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              <div className="h-64 sm:h-72 w-full rounded-2xl overflow-hidden border border-slate-200 relative z-0">
                <MapContainer
                  center={coords}
                  zoom={14}
                  scrollWheelZoom={false}
                  className="h-full w-full"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <MapInvalidateSize />
                  <FlyToLocation position={coords} />
                  <MapPinPicker position={coords} onChange={setCoords} />
                </MapContainer>
              </div>

              <div className="grid grid-cols-2 gap-3 text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <div>
                  <span className="block text-[11px] text-slate-500">Latitude</span>
                  <span className="font-mono font-bold text-slate-800">{coords[0].toFixed(5)}</span>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500">Longitude</span>
                  <span className="font-mono font-bold text-slate-800">{coords[1].toFixed(5)}</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: RENTABLE UNITS */}
          {step === 3 && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900 block">Configure Rentable Units</span>
                  <span className="text-slate-500 text-[11px]">
                    Define individual apartments or floors available for rent
                  </span>
                </div>
                <ShimmerButton
                  size="sm"
                  variant="primary"
                  onClick={addUnitField}
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                >
                  Add Unit
                </ShimmerButton>
              </div>

              <div className="space-y-3">
                {units.map((u, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-800 text-xs">Unit #{idx + 1}</span>
                      {units.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeUnitField(idx)}
                          className="text-rose-500 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <FormInput
                        label="Unit Name/No."
                        required
                        value={u.unitIdentifier}
                        onChange={(e) => updateUnitField(idx, 'unitIdentifier', e.target.value)}
                        className="text-xs py-1.5"
                      />

                      <FormInput
                        label="Floor"
                        type="number"
                        min={0}
                        value={u.floorNumber}
                        onChange={(e) => updateUnitField(idx, 'floorNumber', parseInt(e.target.value) || 1)}
                        className="text-xs py-1.5"
                      />

                      <FormInput
                        label="BHK (Beds)"
                        type="number"
                        min={1}
                        max={10}
                        value={u.bedrooms}
                        onChange={(e) => updateUnitField(idx, 'bedrooms', parseInt(e.target.value) || 1)}
                        className="text-xs py-1.5"
                      />

                      <FormInput
                        label="Bathrooms"
                        type="number"
                        min={1}
                        max={10}
                        value={u.bathrooms}
                        onChange={(e) => updateUnitField(idx, 'bathrooms', parseInt(e.target.value) || 1)}
                        className="text-xs py-1.5"
                      />
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      <FormInput
                        label="Monthly Rent (NPR)"
                        required
                        type="number"
                        min={1000}
                        step={500}
                        value={u.monthlyRent}
                        onChange={(e) => updateUnitField(idx, 'monthlyRent', parseInt(e.target.value) || 0)}
                        className="text-xs py-1.5 font-bold"
                      />

                      <FormInput
                        label="Security Deposit (NPR)"
                        type="number"
                        min={0}
                        step={500}
                        value={u.securityDeposit}
                        onChange={(e) => updateUnitField(idx, 'securityDeposit', parseInt(e.target.value) || 0)}
                        className="text-xs py-1.5"
                      />

                      <FormInput
                        label="Area (sq.ft)"
                        type="number"
                        min={100}
                        value={u.areaSqft ?? ''}
                        onChange={(e) =>
                          updateUnitField(
                            idx,
                            'areaSqft',
                            e.target.value ? parseInt(e.target.value, 10) || undefined : undefined
                          )
                        }
                        className="text-xs py-1.5"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 4: PROPERTY PHOTOS & MEDIA */}
          {step === 4 && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-900 block">Property Photos & Media</span>
                  <span className="text-slate-500 text-[11px]">
                    Upload building exterior, lobby, room interiors, or floor layouts
                  </span>
                </div>
                <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-800">
                  {photos.length} {photos.length === 1 ? 'photo' : 'photos'} added
                </span>
              </div>

              {/* Upload Dropzone */}
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsPhotoDragOver(true);
                }}
                onDragLeave={() => setIsPhotoDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsPhotoDragOver(false);
                  handlePhotoFilesSelected(e.dataTransfer.files);
                }}
                className={`block cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-colors focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-2 ${
                  isPhotoDragOver
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40'
                }`}
              >
                <input
                  ref={photoFileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="sr-only"
                  onChange={(e) => handlePhotoFilesSelected(e.target.files)}
                />

                <span className="flex flex-col items-center">
                  <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-700 shadow-xs">
                    <Upload className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold text-slate-800">
                    Drag and drop property photos here
                  </span>
                  <span className="mt-0.5 text-[11px] text-slate-500">
                    JPG, PNG, WEBP, or GIF up to 10MB each.
                  </span>
                  <span className="btn-primary btn-sm mt-2.5 inline-flex items-center gap-1.5">
                    <Plus className="h-3 w-3" aria-hidden="true" />
                    Choose images
                  </span>
                </span>
              </label>

              {/* Add by URL */}
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <FormInput
                    type="url"
                    value={urlPhotoInput}
                    onChange={(e) => setUrlPhotoInput(e.target.value)}
                    placeholder="Or paste an image URL (e.g. Unsplash or CDN)..."
                  />
                </div>
                <ShimmerButton
                  size="sm"
                  variant="secondary"
                  disabled={!urlPhotoInput.trim()}
                  onClick={handleAddUrlPhoto}
                >
                  Add URL
                </ShimmerButton>
              </div>

              {/* Gallery preview */}
              {photos.length > 0 ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
                    <span>Uploaded Gallery ({photos.length})</span>
                    <span>Click the star to set Primary Cover</span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 max-h-52 overflow-y-auto p-1">
                    {photos.map((p) => (
                      <div
                        key={p.id}
                        className={`group relative overflow-hidden rounded-xl border ${
                          p.isCover
                            ? 'border-blue-400 ring-2 ring-blue-600/15'
                            : 'border-slate-200'
                        }`}
                      >
                        <div className="relative aspect-[4/3] w-full bg-slate-100">
                          <img
                            src={p.data || p.url}
                            alt={p.caption || 'Property'}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = '/placeholder.png';
                            }}
                          />
                          {p.isCover && (
                            <div className="absolute left-1 top-1 flex items-center gap-0.5 rounded bg-blue-700 px-1.5 py-0.5 text-[11px] font-semibold text-white shadow-xs">
                              <Star className="w-3 h-3 fill-white" />
                              <span>Cover</span>
                            </div>
                          )}
                          <div className="absolute inset-x-0 bottom-0 flex items-center justify-end gap-1 bg-gradient-to-t from-slate-950/65 to-transparent p-1.5">
                            {!p.isCover && (
                              <button
                                type="button"
                                onClick={() => handleSetCoverPhoto(p.id)}
                                className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white/95 text-blue-700 transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                                aria-label={`Set ${p.caption || 'photo'} as cover`}
                                title="Set as cover"
                              >
                                <Star className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemovePhoto(p.id)}
                              className="flex h-8 w-8 items-center justify-center rounded-md bg-rose-600 text-white transition-colors hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                              aria-label={`Remove ${p.caption || 'photo'}`}
                              title="Remove"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                        {p.caption && (
                          <div className="p-1.5 bg-white border-t border-slate-100">
                            <p className="text-[11px] text-slate-600 truncate font-medium">
                              {p.caption}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-[11px] text-amber-800">
                  <strong>Tip:</strong> Properties with high-quality photos receive up to 5x more tenant inquiries. You can also upload photos later from your property dashboard.
                </div>
              )}
            </div>
          )}

          {/* STEP 5: REVIEW & CONFIRM */}
          {step === 5 && (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 space-y-2">
                <span className="block text-sm font-semibold text-blue-950">Property summary</span>
                <div className="grid gap-2 text-slate-700 sm:grid-cols-2">
                  <div>
                    <span className="block text-[11px] text-slate-500">Title</span>
                    <strong>{title}</strong>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500">Location</span>
                    <strong>{address}, {city}</strong>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500">Total floors</span>
                    <strong>{totalFloors} floors</strong>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500">PostGIS coordinates</span>
                    <span className="font-mono text-[11px]">{coords[0].toFixed(4)}, {coords[1].toFixed(4)}</span>
                  </div>
                </div>
              </div>

              {/* Photos in Review */}
              {photos.length > 0 && (
                <div className="p-4 rounded-2xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 block">
                      Uploaded Media ({photos.length} photos)
                    </span>
                    <span className="text-[11px] text-blue-800 font-semibold">
                      Cover: {photos.find((p) => p.isCover)?.caption || 'Selected'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {photos.map((p) => (
                      <div
                        key={p.id}
                        className={`relative shrink-0 w-20 h-16 rounded-xl overflow-hidden border ${
                          p.isCover ? 'ring-2 ring-blue-600/20 border-blue-400' : 'border-slate-200'
                        }`}
                      >
                        <img
                          src={p.data || p.url}
                          alt="Thumbnail"
                          className="w-full h-full object-cover"
                        />
                        {p.isCover && (
                          <div className="absolute bottom-0 inset-x-0 bg-blue-700 text-white text-[11px] text-center font-semibold py-0.5">
                            Cover
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-4 rounded-2xl border border-slate-200 space-y-2">
                <span className="font-bold text-slate-900 block">Configured Units ({units.length})</span>
                <div className="space-y-1.5">
                  {units.map((u, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between"
                    >
                      <div>
                        <strong className="text-slate-900">{u.unitIdentifier}</strong>
                        <span className="text-slate-500 text-[11px] ml-2">
                          {u.bedrooms} BHK · Floor {u.floorNumber}
                        </span>
                      </div>
                      <span className="font-semibold text-slate-900">
                        NPR {u.monthlyRent?.toLocaleString()} / mo
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
      </div>
    </ModernModal>
  );
}
