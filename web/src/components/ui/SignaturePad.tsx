import React, { useRef, useState, useEffect, useCallback } from 'react';
import { PenTool, Upload, Trash2, RotateCcw, CheckCircle2 } from 'lucide-react';

interface SignaturePadProps {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  label?: string;
  signerName?: string;
  onError?: (message: string | null) => void;
}

export function SignaturePad({
  value,
  onChange,
  label = 'Digital Signature',
  signerName,
  onError,
}: SignaturePadProps) {
  const [mode, setMode] = useState<'draw' | 'upload'>('draw');
  const [hasStroke, setHasStroke] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDrawingRef = useRef(false);

  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || 320;
    const height = 132;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.25;
    ctx.strokeStyle = '#0B1B2B';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  }, []);

  useEffect(() => {
    if (mode === 'draw' && !value) {
      initCanvas();
      setHasStroke(false);
    }
  }, [mode, value, initCanvas]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    isDrawingRef.current = true;
    setHasStroke(true);
    onError?.(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const finalizeCanvasSignature = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas || !hasStroke) return;
    onChange(canvas.toDataURL('image/png'));
  };

  const handleClear = () => {
    setHasStroke(false);
    onChange(null);
    onError?.(null);
    requestAnimationFrame(() => initCanvas());
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onError?.('Please select a valid image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onError?.('Signature image must be smaller than 5MB.');
      return;
    }
    onError?.(null);
    const reader = new FileReader();
    reader.onload = () => {
      onChange(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <PenTool className="h-3.5 w-3.5 text-[#1565C0]" aria-hidden="true" />
          <span className="font-heading text-xs font-semibold text-[#0B1B2B]">
            {label}
          </span>
          <span className="rounded bg-rose-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-rose-700 border border-rose-200">
            Required
          </span>
        </div>

        <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => setMode('draw')}
            className={`rounded-md px-2.5 py-1 transition-colors ${
              mode === 'draw'
                ? 'bg-white text-[#0B1B2B] shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Draw
          </button>
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`rounded-md px-2.5 py-1 transition-colors ${
              mode === 'upload'
                ? 'bg-white text-[#0B1B2B] shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Upload PNG
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />

      {value && mode === 'upload' ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 text-center">
          <img
            src={value}
            alt={signerName ? `${signerName} signature` : 'Uploaded signature preview'}
            className="max-h-20 max-w-full object-contain"
          />
          <div className="mt-2 flex items-center gap-3">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Signature attached
            </span>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-700 hover:underline"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Remove
            </button>
          </div>
        </div>
      ) : mode === 'upload' ? (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex min-h-[110px] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center transition-colors hover:border-[#2196F3] hover:bg-blue-50/40"
        >
          <Upload className="h-5 w-5 text-[#1565C0]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[#0B1B2B]">
            Choose signature PNG or JPG from device
          </span>
          <span className="text-[11px] text-slate-500">
            Transparent PNG recommended &middot; max 5MB
          </span>
        </button>
      ) : (
        <div className="space-y-2">
          <div className="relative overflow-hidden rounded-lg border border-slate-300 bg-white">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finalizeCanvasSignature}
              onPointerLeave={finalizeCanvasSignature}
              className="block h-[132px] w-full cursor-crosshair touch-none"
            />
            {!hasStroke && !value && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-slate-400">
                <span className="text-xs font-medium">
                  Draw your signature above{signerName ? ` (${signerName})` : ''}
                </span>
                <span className="mt-1 h-px w-48 border-b border-dashed border-slate-300" />
              </div>
            )}
          </div>
          <div className="flex items-center justify-between text-[11px]">
            {value ? (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Digital signature captured
              </span>
            ) : (
              <span className="text-slate-500">
                Sign cleanly inside the box or switch to Upload PNG.
              </span>
            )}
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-[#0B1B2B]"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
