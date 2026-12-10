import { useState } from 'react';
import { Check, Camera, Building2, MapPin } from 'lucide-react';
import type { LandlordProperty, UpdatePropertyDto } from '@/types/landlord';
import { FormInput, FormSelect, FormTextarea, ShimmerButton, StatusPill, ModernModal } from '@/components/ui';

interface EditPropertyModalProps {
  property: LandlordProperty;
  onClose: () => void;
  onSubmit: (propertyId: string, dto: UpdatePropertyDto) => Promise<void>;
  onOpenManagePhotos?: (property: LandlordProperty) => void;
}

export function EditPropertyModal({
  property,
  onClose,
  onSubmit,
  onOpenManagePhotos,
}: EditPropertyModalProps) {
  const [title, setTitle] = useState(property.title);
  const [address, setAddress] = useState(property.address);
  const [city, setCity] = useState(property.city);
  const [postalCode, setPostalCode] = useState(property.postalCode ?? '');
  const [totalFloors, setTotalFloors] = useState<number>(property.totalFloors);
  const [description, setDescription] = useState(property.description ?? '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await onSubmit(property.id, {
        title: title.trim(),
        address: address.trim(),
        city: city.trim(),
        postalCode: postalCode.trim() || undefined,
        totalFloors: Number(totalFloors),
        description: description.trim() || undefined,
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to update property');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ModernModal
      isOpen
      onClose={onClose}
      maxWidth="lg"
      title={
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold text-slate-950">Edit property</span>
          <StatusPill variant="info" size="sm">
            Editing
          </StatusPill>
        </div>
      }
      subtitle="Update building specifications and address."
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-secondary justify-center">
            Cancel
          </button>
          <ShimmerButton
            type="submit"
            form="edit-property-form"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
            leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}
          >
            Save changes
          </ShimmerButton>
        </>
      }
    >
        <form id="edit-property-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
          {errorMsg && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 font-semibold text-rose-800">
              {errorMsg}
            </div>
          )}

          <FormInput
            label="Building Name"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            leftIcon={<Building2 className="w-4 h-4 text-slate-500" />}
          />

          <div className="grid grid-cols-2 gap-3">
            <FormSelect
              label="City"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              options={[
                { value: 'Kathmandu', label: 'Kathmandu' },
                { value: 'Lalitpur', label: 'Lalitpur' },
                { value: 'Bhaktapur', label: 'Bhaktapur' },
              ]}
            />

            <FormInput
              label="Total Floors"
              type="number"
              min={1}
              value={totalFloors}
              onChange={(e) => setTotalFloors(parseInt(e.target.value) || 1)}
            />
          </div>

          <FormInput
            label="Address"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            leftIcon={<MapPin className="w-4 h-4 text-slate-500" />}
          />

          <FormInput
            label="Postal Code"
            value={postalCode}
            onChange={(e) => setPostalCode(e.target.value)}
            placeholder="e.g. 44600"
          />

          <FormTextarea
            label="Description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxChars={500}
          />

          {onOpenManagePhotos && (
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div>
                <span className="font-semibold text-slate-700 block text-xs">Property Photos</span>
                <span className="text-[11px] text-slate-500">
                  {property.photos?.length || 0} photo(s) currently attached
                </span>
              </div>
              <ShimmerButton
                size="sm"
                variant="secondary"
                onClick={() => {
                  onClose();
                  onOpenManagePhotos(property);
                }}
                leftIcon={<Camera className="w-3.5 h-3.5" />}
              >
                Manage Photos
              </ShimmerButton>
            </div>
          )}
        </form>
    </ModernModal>
  );
}
