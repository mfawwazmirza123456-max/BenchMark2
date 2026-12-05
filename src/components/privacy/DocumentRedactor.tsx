import React, { useEffect, useRef, useState } from 'react';
import { Download, Eraser, Undo2, Upload } from 'lucide-react';

interface RedactBox {
  x: number; // normalized 0..1
  y: number;
  w: number;
  h: number;
  style: 'black' | 'pixelate';
}

function createSampleDocumentUrl(): string {
  const c = document.createElement('canvas');
  c.width = 960;
  c.height = 680;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, c.width, 72);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('SAMPLE WIRE AUTHORIZATION & IDENTITY FORM', 40, 44);

  ctx.fillStyle = '#334155';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('Account Holder Details', 40, 128);

  const rows = [
    ['Full Legal Name:', 'Jordan M. Vance'],
    ['Passport / National ID:', 'P-8849-2210-US'],
    ['Date of Birth:', '1991-04-18'],
    ['Bank Routing (ABA):', '021000021'],
    ['Account Number:', '4490-8821-7743-0912'],
    ['Authorized Amount:', '$14,500.00 USD'],
    ['Contact Phone:', '+1 (415) 555-0194'],
    ['Residential Address:', '742 Evergreen Terrace, Apt 4B, San Francisco, CA'],
  ];

  ctx.font = '16px monospace';
  rows.forEach(([label, val], idx) => {
    const y = 180 + idx * 52;
    ctx.fillStyle = '#64748b';
    ctx.fillText(label, 40, y);
    ctx.fillStyle = '#0f172a';
    ctx.fillText(val, 310, y);
    ctx.strokeStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(40, y + 16);
    ctx.lineTo(920, y + 16);
    ctx.stroke();
  });

  ctx.fillStyle = '#64748b';
  ctx.font = '13px sans-serif';
  ctx.fillText('Drag across sensitive fields above to permanently redact pixels before exporting.', 40, 635);
  return c.toDataURL('image/png');
}

export const DocumentRedactor: React.FC = () => {
  const [sourceUrl, setSourceUrl] = useState<string>(() => createSampleDocumentUrl());
  const [boxes, setBoxes] = useState<RedactBox[]>([
    { x: 0.31, y: 0.31, w: 0.25, h: 0.055, style: 'black' },
    { x: 0.31, y: 0.54, w: 0.28, h: 0.055, style: 'black' },
  ]);
  const [brushStyle, setBrushStyle] = useState<'black' | 'pixelate'>('black');
  const [addWatermark, setAddWatermark] = useState<boolean>(true);
  const [watermarkLabel, setWatermarkLabel] = useState<string>('CONFIDENTIAL — VERIFICATION COPY');

  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objUrlRef = useRef<string | null>(null);

  const redraw = (liveBox?: RedactBox) => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const allBoxes = liveBox ? [...boxes, liveBox] : boxes;
    for (const b of allBoxes) {
      const rx = Math.round(b.x * canvas.width);
      const ry = Math.round(b.y * canvas.height);
      const rw = Math.round(b.w * canvas.width);
      const rh = Math.round(b.h * canvas.height);
      if (rw <= 2 || rh <= 2) continue;

      if (b.style === 'black') {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(rx, ry, rw, rh);
      } else {
        // True pixelation by downscaling region into temp canvas
        const blockSize = Math.max(8, Math.round(Math.min(canvas.width, canvas.height) / 48));
        const tmp = document.createElement('canvas');
        tmp.width = Math.max(1, Math.ceil(rw / blockSize));
        tmp.height = Math.max(1, Math.ceil(rh / blockSize));
        const tctx = tmp.getContext('2d');
        if (tctx) {
          tctx.drawImage(canvas, rx, ry, rw, rh, 0, 0, tmp.width, tmp.height);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, rx, ry, rw, rh);
          ctx.imageSmoothingEnabled = true;
        }
      }
    }

    if (addWatermark && watermarkLabel.trim()) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#dc2626';
      ctx.font = `bold ${Math.max(18, Math.round(canvas.width / 26))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(-Math.PI / 7);
      ctx.fillText(watermarkLabel, 0, -110);
      ctx.fillText(watermarkLabel, 0, 110);
      ctx.restore();
    }
  };

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const maxW = 1100;
      const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      redraw();
    };
    img.src = sourceUrl;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceUrl]);

  useEffect(() => {
    redraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boxes, addWatermark, watermarkLabel]);

  useEffect(() => {
    return () => {
      if (objUrlRef.current) URL.revokeObjectURL(objUrlRef.current);
    };
  }, []);

  const getNormCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormCoords(e);
    setDragStart(pt);
    setDragCurrent(pt);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStart) return;
    const pt = getNormCoords(e);
    setDragCurrent(pt);
    redraw({
      x: Math.min(dragStart.x, pt.x),
      y: Math.min(dragStart.y, pt.y),
      w: Math.abs(pt.x - dragStart.x),
      h: Math.abs(pt.y - dragStart.y),
      style: brushStyle,
    });
  };

  const handlePointerUp = () => {
    if (dragStart && dragCurrent) {
      const w = Math.abs(dragCurrent.x - dragStart.x);
      const h = Math.abs(dragCurrent.y - dragStart.y);
      if (w > 0.01 && h > 0.01) {
        setBoxes((prev) => [
          ...prev,
          {
            x: Math.min(dragStart.x, dragCurrent.x),
            y: Math.min(dragStart.y, dragCurrent.y),
            w,
            h,
            style: brushStyle,
          },
        ]);
      }
    }
    setDragStart(null);
    setDragCurrent(null);
  };

  const exportFlattened = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = 'redacted-document.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(u);
    }, 'image/png');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Document Redaction &amp; Watermark Tool
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Draw permanent black or pixelated redactions onto IDs, statements, or contracts locally before sharing.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 whitespace-nowrap min-h-[40px]"
          >
            <Upload className="w-4 h-4" />
            Load Document Image
          </button>
          <button
            type="button"
            onClick={exportFlattened}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap min-h-[40px]"
          >
            <Download className="w-4 h-4" />
            Export Flattened PNG
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (objUrlRef.current) URL.revokeObjectURL(objUrlRef.current);
              const u = URL.createObjectURL(f);
              objUrlRef.current = u;
              setSourceUrl(u);
              setBoxes([]);
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Redaction Brush
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setBrushStyle('black')}
                className={`py-2 text-xs font-medium rounded-md ${
                  brushStyle === 'black'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Solid Blackout
              </button>
              <button
                type="button"
                onClick={() => setBrushStyle('pixelate')}
                className={`py-2 text-xs font-medium rounded-md ${
                  brushStyle === 'pixelate'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Heavy Pixelate
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBoxes((prev) => prev.slice(0, -1))}
              disabled={boxes.length === 0}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo ({boxes.length})
            </button>
            <button
              type="button"
              onClick={() => setBoxes([])}
              disabled={boxes.length === 0}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40"
            >
              <Eraser className="w-3.5 h-3.5" />
              Clear All
            </button>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
            <label className="flex items-center justify-between cursor-pointer text-sm text-slate-700 dark:text-slate-300">
              <span>Overlay Diagonal Watermark</span>
              <input
                type="checkbox"
                checked={addWatermark}
                onChange={(e) => setAddWatermark(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded"
              />
            </label>
            {addWatermark && (
              <input
                type="text"
                value={watermarkLabel}
                onChange={(e) => setWatermarkLabel(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            )}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Click and drag directly over the document on the right to draw redaction rectangles. Export flattens all pixels into a single irreversible PNG.
          </p>
        </div>

        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="max-w-full max-h-[540px] rounded border border-slate-200 dark:border-slate-700 cursor-crosshair touch-none"
          />
        </div>
      </div>
    </div>
  );
};
