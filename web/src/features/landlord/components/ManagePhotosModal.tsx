import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Upload,
  Image as ImageIcon,
  Trash2,
  Star,
  Check,
  AlertCircle,
  Loader2,
  Link as LinkIcon,
  Plus,
} from 'lucide-react';
import type { LandlordProperty, LandlordPhoto } from '@/types/landlord';
import { landlordService } from '../landlord.service';
import { ShimmerButton, FormInput, StatusPill, ModernModal } from '@/components/ui';

interface ManagePhotosModalProps {
  property: LandlordProperty;
  token: string;
  onClose: () => void;
  onPhotosUpdated: (propertyId: string, updatedPhotos: LandlordPhoto[]) => void;
}

export function ManagePhotosModal({
  property,
  token,
  onClose,
  onPhotosUpdated,
}: ManagePhotosModalProps) {
  const [photos, setPhotos] = useState<LandlordPhoto[]>(property.photos ?? []);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [captionInput, setCaptionInput] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadInputId = `property-photo-upload-${property.id}`;

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsUploading(true);

    try {
      const files = Array.from(fileList);
      const readPromises = files.map((file) => {
        return new Promise<{ data: string; caption?: string }>((resolve, reject) => {
          if (!file.type.startsWith('image/')) {
            reject(new Error(`File ${file.name} is not an image`));
            return;
          }
          if (file.size > 10 * 1024 * 1024) {
            reject(new Error(`File ${file.name} exceeds 10MB limit`));
            return;
          }
          const reader = new FileReader();
          reader.onload = () =>
            resolve({
              data: reader.result as string,
              caption: file.name.replace(/\.[^/.]+$/, ''),
            });
          reader.onerror = () => reject(new Error(`Failed to read file ${file.name}`));
          reader.readAsDataURL(file);
        });
      });

      const processedFiles = await Promise.all(readPromises);
      const uploaded = await landlordService.uploadPropertyPhotos(
        property.id,
        processedFiles.map((f, i) => ({
          data: f.data,
          caption: f.caption,
          isCover: photos.length === 0 && i === 0,
        })),
        token
      );

      const newPhotos = [...photos, ...uploaded];
      setPhotos(newPhotos);
      onPhotosUpdated(property.id, newPhotos);
      setSuccessMsg(`Successfully uploaded ${uploaded.length} photo(s).`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to upload images');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;

    setErrorMsg(null);
    setSuccessMsg(null);
    setIsUploading(true);

    try {
      const uploaded = await landlordService.uploadPropertyPhotos(
        property.id,
        [
          {
            url: trimmed,
            caption: captionInput.trim() || undefined,
            isCover: photos.length === 0,
          },
        ],
        token
      );

      const newPhotos = [...photos, ...uploaded];
      setPhotos(newPhotos);
      onPhotosUpdated(property.id, newPhotos);
      setUrlInput('');
      setCaptionInput('');
      setSuccessMsg('Photo attached successfully.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to attach image from URL');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSetCover = async (photoId: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setActionLoadingId(photoId);

    try {
      const updatedList = await landlordService.setPropertyCoverPhoto(property.id, photoId, token);
      setPhotos(updatedList);
      onPhotosUpdated(property.id, updatedList);
      setSuccessMsg('Cover photo updated.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to set cover photo');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    setConfirmDeleteId(null);
    setErrorMsg(null);
    setSuccessMsg(null);
    setActionLoadingId(photoId);

    try {
      await landlordService.deletePropertyPhoto(property.id, photoId, token);
      const remaining = photos.filter((p) => p.id !== photoId);
      // If we deleted the cover photo and there are remaining photos, mark first as cover in UI
      const hadCover = photos.find((p) => p.id === photoId)?.isCover;
      if (hadCover && remaining.length > 0 && !remaining.some((p) => p.isCover)) {
        remaining[0].isCover = true;
      }
      setPhotos(remaining);
      onPhotosUpdated(property.id, remaining);
      setSuccessMsg('Photo removed.');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to delete photo');
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <ModernModal
      isOpen
      onClose={onClose}
      maxWidth="2xl"
      title={
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <ImageIcon className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="block font-display text-lg font-bold text-slate-950">
            Manage property images
          </span>
        </div>
      }
      subtitle={`${property.title} · ${photos.length} ${photos.length === 1 ? 'photo' : 'photos'}`}
      footer={
        <>
          <span className="mr-auto text-xs text-slate-500">
            {photos.filter((p) => p.isCover).length > 0
              ? 'Cover selected'
              : 'No cover selected yet'}
          </span>
          <button type="button" onClick={onClose} className="btn-secondary justify-center">
            Done
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="leading-relaxed">{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800"
          >
            <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="leading-relaxed">{successMsg}</span>
          </div>
        )}

        {/* Upload dropzone — label is the accessible trigger for the file input */}
        <label
          htmlFor={uploadInputId}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            handleFilesSelected(e.dataTransfer.files);
          }}
          className={`block cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-colors focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-2 ${
            isDragOver
              ? 'border-blue-500 bg-blue-50'
              : 'border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/40'
          }`}
        >
          <input
            ref={fileInputRef}
            id={uploadInputId}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="sr-only"
            onChange={(e) => handleFilesSelected(e.target.files)}
            aria-describedby={`${uploadInputId}-help`}
          />

          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-700 shadow-xs">
            {isUploading ? (
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-6 w-6" aria-hidden="true" />
            )}
          </span>
          <span className="block text-sm font-semibold text-slate-900">
            {isUploading ? 'Uploading images to the server…' : 'Drag property photos here'}
          </span>
          <span id={`${uploadInputId}-help`} className="mt-1 block text-xs text-slate-500">
            JPG, PNG, WEBP, or GIF up to 10MB each. Choose multiple files at once.
          </span>
          <span className="btn-primary btn-sm mt-3 inline-flex items-center gap-1.5">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Browse files
          </span>
        </label>

        <form
          onSubmit={handleAddUrl}
          className="rounded-xl border border-slate-200 bg-slate-50 p-4"
        >
          <label
            htmlFor={`${uploadInputId}-url`}
            className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
          >
            <LinkIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            Or attach by image URL
          </label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <FormInput
              id={`${uploadInputId}-url`}
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/property.jpg"
              containerClassName="flex-1"
            />
            <FormInput
              type="text"
              value={captionInput}
              onChange={(e) => setCaptionInput(e.target.value)}
              placeholder="Caption (optional)"
              aria-label="Photo caption"
              containerClassName="sm:w-48"
            />
            <ShimmerButton
              type="submit"
              variant="secondary"
              size="md"
              disabled={isUploading || !urlInput.trim()}
              className="shrink-0"
            >
              Add URL
            </ShimmerButton>
          </div>
        </form>

        {/* Photos grid */}
        <section aria-labelledby={`${uploadInputId}-gallery`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3
              id={`${uploadInputId}-gallery`}
              className="text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Current gallery ({photos.length})
            </h3>
            <p className="text-[11px] text-slate-500">
              Use the star control to set the listing cover image.
            </p>
          </div>

          {photos.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 py-10 text-center">
              <ImageIcon className="mx-auto mb-2 h-9 w-9 text-slate-500" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-700">No photos uploaded yet</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Upload exterior, interior, or floor plan images above.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence>
                {photos.map((ph) => {
                  const isLoading = actionLoadingId === ph.id;
                  const isConfirmingDelete = confirmDeleteId === ph.id;

                  return (
                    <motion.div
                      key={ph.id}
                      layout
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className={`overflow-hidden rounded-xl border transition-colors ${
                        ph.isCover
                          ? 'border-blue-400 ring-2 ring-blue-600/15'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                        <img
                          src={ph.url}
                          alt={ph.caption || `Photo of ${property.title}`}
                          className="h-full w-full object-cover"
                          loading="lazy"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/placeholder.png';
                          }}
                        />

                        {ph.isCover && (
                          <div className="absolute left-2 top-2">
                            <StatusPill variant="info" size="sm">
                              Cover
                            </StatusPill>
                          </div>
                        )}

                        {/* Photo scrim keeps control icons legible without hiding the image */}
                        <div className="absolute inset-x-0 bottom-0 flex items-center justify-end gap-1.5 bg-gradient-to-t from-slate-950/65 to-transparent p-2">
                          {!ph.isCover && (
                            <ShimmerButton
                              variant="secondary"
                              size="sm"
                              disabled={isLoading}
                              onClick={() => handleSetCover(ph.id)}
                              title="Set as cover"
                              aria-label={`Set photo ${ph.caption || ''} as cover`}
                              className="px-2"
                            >
                              <Star className="h-3.5 w-3.5" aria-hidden="true" />
                            </ShimmerButton>
                          )}

                          <ShimmerButton
                            variant="danger"
                            size="sm"
                            disabled={isLoading}
                            onClick={() => setConfirmDeleteId(ph.id)}
                            title="Delete photo"
                            aria-label={`Delete photo ${ph.caption || ''}`}
                            className="px-2"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </ShimmerButton>
                        </div>

                        {isLoading && (
                          <div className="absolute inset-0 flex items-center justify-center bg-white/75">
                            <Loader2 className="h-5 w-5 animate-spin text-blue-700" />
                          </div>
                        )}
                      </div>

                      {isConfirmingDelete ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rose-200 bg-rose-50 px-2 py-1.5">
                          <span className="text-[11px] font-semibold text-rose-900">
                            Delete this photo?
                          </span>
                          <span className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-8 rounded-md px-2 text-[11px] font-semibold text-slate-600 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePhoto(ph.id)}
                              className="min-h-8 rounded-md bg-rose-600 px-2 text-[11px] font-semibold text-white hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-1"
                            >
                              Delete
                            </button>
                          </span>
                        </div>
                      ) : ph.caption ? (
                        <div className="border-t border-slate-100 bg-white p-2">
                          <p className="truncate text-[11px] font-medium text-slate-600">
                            {ph.caption}
                          </p>
                        </div>
                      ) : null}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </section>
      </div>
    </ModernModal>
  );
}
