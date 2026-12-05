import React, { useEffect, useRef, useState } from 'react';
import { Download, Lock, Unlock, Upload } from 'lucide-react';
import { SAMPLE_IMAGES } from '../../types/tools';

interface RatioPreset {
  id: string;
  label: string;
  ratioW: number;
  ratioH: number;
  defaultW: number;
  category: string;
}

const PRESETS: RatioPreset[] = [
  { id: '16:9', label: '16:9 Widescreen', ratioW: 16, ratioH: 9, defaultW: 1920, category: 'Video / Hero' },
  { id: '9:16', label: '9:16 Reels / Shorts', ratioW: 9, ratioH: 16, defaultW: 1080, category: 'Vertical Video' },
  { id: '4:5', label: '4:5 Social Portrait', ratioW: 4, ratioH: 5, defaultW: 1080, category: 'Instagram' },
  { id: '1:1', label: '1:1 Square', ratioW: 1, ratioH: 1, defaultW: 1080, category: 'Avatar / Feed' },
  { id: '3:2', label: '3:2 Classic Photo', ratioW: 3, ratioH: 2, defaultW: 1800, category: 'DSLR / Print' },
  { id: '4:3', label: '4:3 Presentation', ratioW: 4, ratioH: 3, defaultW: 1600, category: 'Slides / Editorial' },
  { id: 'a4', label: 'A4 Print (300 DPI)', ratioW: 210, ratioH: 297, defaultW: 2480, category: 'ISO Print' },
  { id: 'letter', label: 'US Letter (300 DPI)', ratioW: 8.5, ratioH: 11, defaultW: 2550, category: 'US Print' },
];

export const AspectDpiResizer: React.FC = () => {
  const [selectedPreset, setSelectedPreset] = useState<string>('4:5');
  const [ratioW, setRatioW] = useState<number>(4);
  const [ratioH, setRatioH] = useState<number>(5);
  const [lockRatio, setLockRatio] = useState<boolean>(true);
  const [targetPxW, setTargetPxW] = useState<number>(1080);
  const [targetPxH, setTargetPxH] = useState<number>(1350);
  const [dpi, setDpi] = useState<number>(300);
  const [printUnit, setPrintUnit] = useState<'in' | 'cm' | 'mm'>('in');

  const [sourceUrl, setSourceUrl] = useState<string>(SAMPLE_IMAGES[1].src);
  const [cropAlign, setCropAlign] = useState<'center' | 'top' | 'bottom'>('center');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const objUrlRef = useRef<string | null>(null);

  const applyPreset = (preset: RatioPreset) => {
    setSelectedPreset(preset.id);
    setRatioW(preset.ratioW);
    setRatioH(preset.ratioH);
    setLockRatio(true);
    setTargetPxW(preset.defaultW);
    setTargetPxH(Math.round((preset.defaultW * preset.ratioH) / preset.ratioW));
    if (preset.id === 'a4' || preset.id === 'letter') {
      setDpi(300);
    }
  };

  const handleWidthChange = (val: number) => {
    const clean = Math.max(16, Math.min(12000, Math.round(val || 16)));
    setTargetPxW(clean);
    if (lockRatio && ratioW > 0) {
      setTargetPxH(Math.max(16, Math.round((clean * ratioH) / ratioW)));
    }
  };

  const handleHeightChange = (val: number) => {
    const clean = Math.max(16, Math.min(12000, Math.round(val || 16)));
    setTargetPxH(clean);
    if (lockRatio && ratioH > 0) {
      setTargetPxW(Math.max(16, Math.round((clean * ratioW) / ratioH)));
    }
  };

  // Draw live center/top/bottom cover-cropped preview into canvas
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxPreview = 440;
      const aspect = targetPxW / Math.max(1, targetPxH);
      let drawW = maxPreview;
      let drawH = Math.round(maxPreview / aspect);
      if (drawH > maxPreview) {
        drawH = maxPreview;
        drawW = Math.round(maxPreview * aspect);
      }
      canvas.width = Math.max(40, drawW);
      canvas.height = Math.max(40, drawH);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const srcAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
      let sx = 0;
      let sy = 0;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;

      if (srcAspect > aspect) {
        sw = img.naturalHeight * aspect;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = img.naturalWidth / aspect;
        if (cropAlign === 'center') sy = (img.naturalHeight - sh) / 2;
        else if (cropAlign === 'top') sy = 0;
        else sy = img.naturalHeight - sh;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    };
    img.src = sourceUrl;
  }, [sourceUrl, targetPxW, targetPxH, cropAlign]);

  useEffect(() => {
    return () => {
      if (objUrlRef.current) URL.revokeObjectURL(objUrlRef.current);
    };
  }, []);

  const exportCroppedImage = () => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const outCanvas = document.createElement('canvas');
      outCanvas.width = targetPxW;
      outCanvas.height = targetPxH;
      const ctx = outCanvas.getContext('2d');
      if (!ctx) return;

      const aspect = targetPxW / Math.max(1, targetPxH);
      const srcAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
      let sx = 0;
      let sy = 0;
      let sw = img.naturalWidth;
      let sh = img.naturalHeight;
      if (srcAspect > aspect) {
        sw = img.naturalHeight * aspect;
        sx = (img.naturalWidth - sw) / 2;
      } else {
        sh = img.naturalWidth / aspect;
        if (cropAlign === 'center') sy = (img.naturalHeight - sh) / 2;
        else if (cropAlign === 'top') sy = 0;
        else sy = img.naturalHeight - sh;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetPxW, targetPxH);

      outCanvas.toBlob(
        (blob) => {
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `resized-${targetPxW}x${targetPxH}-${dpi}dpi.jpg`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        },
        'image/jpeg',
        0.92
      );
    };
    img.src = sourceUrl;
  };

  const inchesW = targetPxW / dpi;
  const inchesH = targetPxH / dpi;
  const factor = printUnit === 'in' ? 1 : printUnit === 'cm' ? 2.54 : 25.4;
  const printW = (inchesW * factor).toFixed(printUnit === 'mm' ? 1 : 2);
  const printH = (inchesH * factor).toFixed(printUnit === 'mm' ? 1 : 2);
  const megapixels = ((targetPxW * targetPxH) / 1_000_000).toFixed(2);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Aspect-Ratio &amp; DPI Resizer
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Convert print dimensions and pixel counts at target DPI, or crop and export images to exact aspect ratios.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Upload className="w-4 h-4" />
            Load Image
          </button>
          <button
            type="button"
            onClick={exportCroppedImage}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Download className="w-4 h-4" />
            Export {targetPxW}×{targetPxH}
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
            }}
          />
        </div>
      </div>

      {/* Presets Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => applyPreset(p)}
            className={`p-2.5 rounded-lg border text-left transition-colors ${
              selectedPreset === p.id
                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 dark:border-blue-500'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {p.label}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {p.category}
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Dimensions & DPI Controls */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Target Pixel &amp; Print Dimensions
            </h2>
            <button
              type="button"
              onClick={() => setLockRatio(!lockRatio)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                lockRatio
                  ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              {lockRatio ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              {lockRatio ? 'Ratio Locked' : 'Unlocked'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Width (px)
              </label>
              <input
                type="number"
                min={16}
                max={12000}
                value={targetPxW}
                onChange={(e) => handleWidthChange(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Height (px)
              </label>
              <input
                type="number"
                min={16}
                max={12000}
                value={targetPxH}
                onChange={(e) => handleHeightChange(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Resolution (DPI / PPI)
              </label>
              <select
                value={dpi}
                onChange={(e) => setDpi(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              >
                <option value={72}>72 DPI (Screen / Web)</option>
                <option value={96}>96 DPI (CSS Standard)</option>
                <option value={150}>150 DPI (Draft Print)</option>
                <option value={300}>300 DPI (Magazine / Print)</option>
                <option value={600}>600 DPI (Fine Art Print)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Physical Unit
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(['in', 'cm', 'mm'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setPrintUnit(u)}
                    className={`py-1.5 text-xs font-mono font-medium rounded-md ${
                      printUnit === u
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Calculated Readout */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Physical Print Size</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {printW} × {printH} {printUnit}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Total Megapixels</span>
              <span className="font-mono text-slate-900 dark:text-slate-100">{megapixels} MP</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Aspect Decimal</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {(targetPxW / Math.max(1, targetPxH)).toFixed(3)} : 1
              </span>
            </div>
          </div>

          {/* Crop Alignment & Sample Switcher */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Vertical Crop Anchor
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(['top', 'center', 'bottom'] as const).map((align) => (
                  <button
                    key={align}
                    type="button"
                    onClick={() => setCropAlign(align)}
                    className={`py-1.5 text-xs font-medium capitalize rounded-md ${
                      cropAlign === align
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {align}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {SAMPLE_IMAGES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSourceUrl(s.src)}
                  className={`flex-1 py-1.5 px-2 text-xs rounded-md border truncate ${
                    sourceUrl === s.src
                      ? 'border-blue-600 text-blue-700 bg-blue-50 dark:bg-blue-950/50 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Crop Preview */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col items-center justify-center min-h-[440px]">
          <div className="w-full flex items-center justify-between mb-4 text-xs text-slate-500 dark:text-slate-400">
            <span>Live Aspect Crop Preview</span>
            <span className="font-mono">
              {targetPxW} × {targetPxH} px @ {dpi} DPI
            </span>
          </div>
          <div className="flex-1 flex items-center justify-center w-full bg-slate-100 dark:bg-slate-950 rounded-lg p-6 border border-slate-200 dark:border-slate-800">
            <canvas
              ref={previewCanvasRef}
              className="max-w-full max-h-[380px] rounded shadow-sm border border-slate-300 dark:border-slate-700"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
