import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent } from 'react';
import { Eraser, PenTool, Upload } from 'lucide-react';

const MAX_SIGNATURE_BYTES = 512 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg']);

interface SignaturePadProps {
  onChange: (file: File | null) => void;
  disabled?: boolean;
  error?: string;
}

export function SignaturePad({ onChange, disabled = false, error }: SignaturePadProps) {
  const [mode, setMode] = useState<'draw' | 'upload'>('draw');
  const [hasDrawn, setHasDrawn] = useState(false);
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [uploadedName, setUploadedName] = useState<string>('');
  const [localError, setLocalError] = useState<string>('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const drawingRef = useRef(false);
  const strokeStartedRef = useRef(false);

  const initializeCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#172033';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  useEffect(() => {
    initializeCanvas();
  }, []);

  useEffect(() => {
    return () => {
      if (uploadedPreview) {
        URL.revokeObjectURL(uploadedPreview);
      }
    };
  }, [uploadedPreview]);

  const switchMode = (nextMode: 'draw' | 'upload') => {
    if (nextMode === mode) return;
    setLocalError('');
    setMode(nextMode);
    if (nextMode === 'draw') {
      if (uploadedPreview) {
        URL.revokeObjectURL(uploadedPreview);
        setUploadedPreview(null);
      }
      setUploadedName('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      setHasDrawn(false);
      onChange(null);
      window.requestAnimationFrame(initializeCanvas);
    } else {
      setHasDrawn(false);
      onChange(null);
    }
  };

  const getCanvasCoordinates = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getCanvasCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    drawingRef.current = true;
    strokeStartedRef.current = true;
    setLocalError('');
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || disabled) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { x, y } = getCanvasCoordinates(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const finalizeCanvasFile = () => {
    const canvas = canvasRef.current;
    if (!canvas || !strokeStartedRef.current) return;
    canvas.toBlob((blob) => {
      if (!blob) {
        setLocalError('Could not capture signature image. Please try again.');
        onChange(null);
        return;
      }
      if (blob.size > MAX_SIGNATURE_BYTES) {
        setLocalError('Signature image exceeds 512 KB. Please clear and draw a simpler signature.');
        onChange(null);
        return;
      }
      const file = new File([blob], 'student-signature.png', { type: 'image/png' });
      setHasDrawn(true);
      onChange(file);
    }, 'image/png');
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    finalizeCanvasFile();
  };

  const clearDrawnSignature = () => {
    strokeStartedRef.current = false;
    setHasDrawn(false);
    setLocalError('');
    initializeCanvas();
    onChange(null);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (uploadedPreview) {
      URL.revokeObjectURL(uploadedPreview);
      setUploadedPreview(null);
    }
    setUploadedName('');
    setLocalError('');

    if (!file) {
      onChange(null);
      return;
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setLocalError('Please upload a PNG or JPEG signature image.');
      onChange(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > MAX_SIGNATURE_BYTES) {
      setLocalError('Signature image must be 512 KB or smaller.');
      onChange(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setUploadedPreview(URL.createObjectURL(file));
    setUploadedName(file.name);
    onChange(file);
  };

  const clearUpload = () => {
    if (uploadedPreview) {
      URL.revokeObjectURL(uploadedPreview);
      setUploadedPreview(null);
    }
    setUploadedName('');
    setLocalError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    onChange(null);
  };

  const displayError = localError || error;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            disabled={disabled}
            onClick={() => switchMode('draw')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mode === 'draw'
                ? 'bg-[#0455e2] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            Draw Signature
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => switchMode('upload')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mode === 'upload'
                ? 'bg-[#0455e2] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            Upload PNG/JPEG
          </button>
        </div>

        <span className="text-xs text-slate-500">PNG or JPEG · Max 512 KB</span>
      </div>

      {mode === 'draw' ? (
        <div className="space-y-2">
          <div className="overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-white">
            <canvas
              ref={canvasRef}
              width={560}
              height={180}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="h-44 w-full cursor-crosshair touch-none bg-white"
              aria-label="Student e-signature drawing pad"
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              {hasDrawn
                ? 'Signature captured.'
                : 'Sign inside the box using your mouse, trackpad, or finger.'}
            </span>
            <button
              type="button"
              onClick={clearDrawnSignature}
              disabled={disabled || !hasDrawn}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Eraser className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg"
            disabled={disabled}
            onChange={handleFileChange}
            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#0455e2] file:px-3 py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-[#033ea8]"
          />
          {uploadedPreview && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex items-center gap-3">
                <img
                  src={uploadedPreview}
                  alt="Uploaded signature preview"
                  className="h-14 w-32 rounded border border-slate-200 bg-white object-contain"
                />
                <span className="text-xs font-medium text-slate-700">{uploadedName}</span>
              </div>
              <button
                type="button"
                onClick={clearUpload}
                disabled={disabled}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Eraser className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          )}
        </div>
      )}

      {displayError && <p className="text-xs font-medium text-red-600">{displayError}</p>}
    </div>
  );
}
