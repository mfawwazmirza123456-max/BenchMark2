import React, { useEffect, useRef, useState } from 'react';
import { Download, Image as ImageIcon, RotateCcw, Upload } from 'lucide-react';
import { SAMPLE_IMAGES } from '../../types/tools';
import { formatBytes } from '../../utils/formatters';

type OutputFormat = 'image/webp' | 'image/jpeg' | 'image/png';

interface CompressedResult {
  blobUrl: string;
  size: number;
  width: number;
  height: number;
}

export const ImageCompressor: React.FC = () => {
  const [sourceUrl, setSourceUrl] = useState<string>(SAMPLE_IMAGES[0].src);
  const [sourceName, setSourceName] = useState<string>('coastal-pavilion.jpg');
  const [sourceSize, setSourceSize] = useState<number>(0);
  const [sourceDims, setSourceDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  const [format, setFormat] = useState<OutputFormat>('image/webp');
  const [quality, setQuality] = useState<number>(80);
  const [maxWidth, setMaxWidth] = useState<number>(1600);
  const [viewMode, setViewMode] = useState<'compressed' | 'original'>('compressed');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [result, setResult] = useState<CompressedResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeBlobRef = useRef<string | null>(null);
  const sourceObjectUrlRef = useRef<string | null>(null);

  // Measure initial sample image byte size on load
  useEffect(() => {
    let cancelled = false;
    async function measureRemote() {
      try {
        const res = await fetch(sourceUrl);
        const blob = await res.blob();
        if (!cancelled) {
          setSourceSize(blob.size);
        }
      } catch {
        if (!cancelled) setSourceSize(0);
      }
    }
    if (!sourceUrl.startsWith('blob:')) {
      measureRemote();
    }
    return () => {
      cancelled = true;
    };
  }, [sourceUrl]);

  // Run fast browser-side Canvas compression whenever inputs change
  useEffect(() => {
    let cancelled = false;
    setIsProcessing(true);
    setErrorMsg(null);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const origW = img.naturalWidth || img.width;
      const origH = img.naturalHeight || img.height;
      setSourceDims({ w: origW, h: origH });

      const targetW = maxWidth > 0 && origW > maxWidth ? maxWidth : origW;
      const targetH = Math.max(1, Math.round((origH * targetW) / origW));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setErrorMsg('Canvas 2D context is unavailable in this browser.');
        setIsProcessing(false);
        return;
      }

      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const qVal = format === 'image/png' ? undefined : quality / 100;
      canvas.toBlob(
        (blob) => {
          if (cancelled) return;
          if (!blob) {
            setErrorMsg('Could not encode image in selected format.');
            setIsProcessing(false);
            return;
          }
          if (activeBlobRef.current) {
            URL.revokeObjectURL(activeBlobRef.current);
          }
          const url = URL.createObjectURL(blob);
          activeBlobRef.current = url;
          setResult({
            blobUrl: url,
            size: blob.size,
            width: targetW,
            height: targetH,
          });
          setIsProcessing(false);
        },
        format,
        qVal
      );
    };
    img.onerror = () => {
      if (!cancelled) {
        setErrorMsg('Unable to decode image file. Try PNG, JPEG, or WebP.');
        setIsProcessing(false);
      }
    };
    img.src = sourceUrl;

    return () => {
      cancelled = true;
    };
  }, [sourceUrl, format, quality, maxWidth]);

  useEffect(() => {
    return () => {
      if (activeBlobRef.current) URL.revokeObjectURL(activeBlobRef.current);
      if (sourceObjectUrlRef.current) URL.revokeObjectURL(sourceObjectUrlRef.current);
    };
  }, []);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (PNG, JPEG, WebP, or GIF).');
      return;
    }
    if (sourceObjectUrlRef.current) {
      URL.revokeObjectURL(sourceObjectUrlRef.current);
    }
    const objUrl = URL.createObjectURL(file);
    sourceObjectUrlRef.current = objUrl;
    setSourceUrl(objUrl);
    setSourceName(file.name);
    setSourceSize(file.size);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleDownload = () => {
    if (!result) return;
    const ext = format === 'image/webp' ? 'webp' : format === 'image/jpeg' ? 'jpg' : 'png';
    const base = sourceName.replace(/\.[^.]+$/, '');
    const a = document.createElement('a');
    a.href = result.blobUrl;
    a.download = `${base}-optimized.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const savingsPct =
    sourceSize > 0 && result
      ? Math.round(((sourceSize - result.size) / sourceSize) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Image Compressor
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Optimize WebP, JPEG, and PNG assets locally in your browser without uploading files.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Upload className="w-4 h-4" />
            Upload Image
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!result || isProcessing}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Download className="w-4 h-4" />
            Download
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
        </div>
      </div>

      {/* Main 2-column workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="lg:col-span-4 space-y-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Sample Assets
              </span>
              <button
                type="button"
                onClick={() => {
                  setFormat('image/webp');
                  setQuality(80);
                  setMaxWidth(1600);
                }}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset settings
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {SAMPLE_IMAGES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    setSourceUrl(sample.src);
                    setSourceName(`${sample.id}.jpg`);
                  }}
                  className={`px-2.5 py-2 text-xs font-medium rounded-lg border text-center transition-colors truncate ${
                    sourceUrl === sample.src
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-500'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Output Format
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(
                [
                  { id: 'image/webp', label: 'WebP' },
                  { id: 'image/jpeg', label: 'JPEG' },
                  { id: 'image/png', label: 'PNG' },
                ] as const
              ).map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => setFormat(fmt.id)}
                  className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    format === fmt.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="comp-quality" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Quality
              </label>
              <span className="text-sm font-mono font-medium text-slate-900 dark:text-slate-100">
                {format === 'image/png' ? 'Lossless' : `${quality}%`}
              </span>
            </div>
            <input
              id="comp-quality"
              type="range"
              min={10}
              max={100}
              step={1}
              disabled={format === 'image/png'}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-blue-600 disabled:opacity-40"
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {format === 'image/png'
                ? 'PNG uses lossless compression; lower max width to reduce file size.'
                : '75%–85% balances visual sharpness with 50%–75% byte reduction.'}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="comp-width" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Max Width Constraint
              </label>
              <span className="text-sm font-mono font-medium text-slate-900 dark:text-slate-100">
                {maxWidth === 0 ? 'Original' : `${maxWidth} px`}
              </span>
            </div>
            <select
              id="comp-width"
              value={maxWidth}
              onChange={(e) => setMaxWidth(Number(e.target.value))}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={0}>Keep original width</option>
              <option value={2400}>2400 px (High-DPI Hero)</option>
              <option value={1920}>1920 px (Full HD)</option>
              <option value={1600}>1600 px (Web Standard)</option>
              <option value={1200}>1200 px (Blog / Social)</option>
              <option value={800}>800 px (Thumbnail / Email)</option>
            </select>
          </div>

          {/* Numeric Summary Table */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Original Size</span>
              <span className="font-mono text-slate-900 dark:text-slate-100">
                {formatBytes(sourceSize)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Compressed Size</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {result ? formatBytes(result.size) : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Net Savings</span>
              <span
                className={`font-mono font-semibold ${
                  savingsPct > 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {savingsPct >= 0 ? `-${savingsPct}%` : `+${Math.abs(savingsPct)}%`}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Dimensions</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {result ? `${result.width} × ${result.height} px` : `${sourceDims.w} × ${sourceDims.h} px`}
              </span>
            </div>
          </div>
        </div>

        {/* Visual Preview Column */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <ImageIcon className="w-4 h-4 text-slate-400" />
              <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[220px]">
                {sourceName}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">
                {sourceDims.w} × {sourceDims.h}
              </span>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('compressed')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'compressed'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Optimized Output
              </button>
              <button
                type="button"
                onClick={() => setViewMode('original')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'original'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Original Source
              </button>
            </div>
          </div>

          {errorMsg ? (
            <div className="p-4 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          ) : (
            <div className="relative rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center min-h-[360px] max-h-[520px]">
              <img
                src={viewMode === 'compressed' && result ? result.blobUrl : sourceUrl}
                alt={`${sourceName} preview`}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[500px] object-contain"
              />
            </div>
          )}

          <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
            Drop any PNG, JPEG, or WebP file onto this canvas to compress immediately.
          </p>
        </div>
      </div>
    </div>
  );
};
