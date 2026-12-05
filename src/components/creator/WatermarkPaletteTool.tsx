import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Upload } from 'lucide-react';
import { SAMPLE_IMAGES } from '../../types/tools';

interface Swatch {
  hex: string;
  r: number;
  g: number;
  b: number;
  hsl: string;
  contrastWhite: string;
  contrastBlack: string;
  sharePct: number;
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function rgbToHsl(r: number, g: number, b: number): string {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return `${Math.round(h * 360)}°, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%`;
}

function relLuminance(r: number, g: number, b: number): number {
  const toLin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function contrastRatio(l1: number, l2: number): string {
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return ((bright + 0.05) / (dark + 0.05)).toFixed(2);
}

export const WatermarkPaletteTool: React.FC = () => {
  const [mode, setMode] = useState<'palette' | 'watermark'>('palette');
  const [sourceUrl, setSourceUrl] = useState<string>(SAMPLE_IMAGES[0].src);
  const [swatches, setSwatches] = useState<Swatch[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Watermark state
  const [wmText, setWmText] = useState<string>('© Studio Archive');
  const [wmPosition, setWmPosition] = useState<'bottom-right' | 'center' | 'tiled'>('bottom-right');
  const [wmOpacity, setWmOpacity] = useState<number>(65);
  const [wmSize, setWmSize] = useState<number>(28);
  const [wmColor, setWmColor] = useState<'#FFFFFF' | '#0F172A'>('#FFFFFF');

  const wmCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objUrlRef = useRef<string | null>(null);

  // Fast quantized dominant color extraction on a downscaled 72x72 canvas
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const sampleW = 72;
      const sampleH = 72;
      const c = document.createElement('canvas');
      c.width = sampleW;
      c.height = sampleH;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, sampleW, sampleH);
      const data = ctx.getImageData(0, 0, sampleW, sampleH).data;

      // 5-bit per channel quantization buckets
      const buckets = new Map<string, { count: number; rSum: number; gSum: number; bSum: number }>();
      let total = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const key = `${r >> 5}-${g >> 5}-${b >> 5}`;
        const prev = buckets.get(key) || { count: 0, rSum: 0, gSum: 0, bSum: 0 };
        prev.count += 1;
        prev.rSum += r;
        prev.gSum += g;
        prev.bSum += b;
        buckets.set(key, prev);
        total += 1;
      }

      const sorted = Array.from(buckets.values()).sort((a, b) => b.count - a.count);
      const picked: Array<{ r: number; g: number; b: number; count: number }> = [];

      for (const item of sorted) {
        const r = Math.round(item.rSum / item.count);
        const g = Math.round(item.gSum / item.count);
        const b = Math.round(item.bSum / item.count);
        // Ensure perceptual separation between swatches
        const tooClose = picked.some((p) => {
          const dist = Math.sqrt((p.r - r) ** 2 + (p.g - g) ** 2 + (p.b - b) ** 2);
          return dist < 44;
        });
        if (!tooClose) {
          picked.push({ r, g, b, count: item.count });
        }
        if (picked.length >= 8) break;
      }

      setSwatches(
        picked.map((p) => {
          const lum = relLuminance(p.r, p.g, p.b);
          return {
            hex: rgbToHex(p.r, p.g, p.b),
            r: p.r,
            g: p.g,
            b: p.b,
            hsl: rgbToHsl(p.r, p.g, p.b),
            contrastWhite: contrastRatio(lum, 1),
            contrastBlack: contrastRatio(lum, 0),
            sharePct: Math.max(1, Math.round((p.count / Math.max(1, total)) * 100)),
          };
        })
      );
    };
    img.src = sourceUrl;
  }, [sourceUrl]);

  // Render watermark preview canvas when in watermark mode
  useEffect(() => {
    if (mode !== 'watermark') return;
    const canvas = wmCanvasRef.current;
    if (!canvas) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxW = 900;
      const scale = img.naturalWidth > maxW ? maxW / img.naturalWidth : 1;
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      if (!wmText.trim()) return;
      ctx.save();
      ctx.globalAlpha = wmOpacity / 100;
      ctx.fillStyle = wmColor;
      ctx.font = `600 ${wmSize}px "DM Sans", sans-serif`;
      ctx.shadowColor = wmColor === '#FFFFFF' ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.45)';
      ctx.shadowBlur = 4;

      if (wmPosition === 'bottom-right') {
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(wmText, canvas.width - 28, canvas.height - 24);
      } else if (wmPosition === 'center') {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(wmText, canvas.width / 2, canvas.height / 2);
      } else {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const stepX = Math.max(180, wmSize * 9);
        const stepY = Math.max(120, wmSize * 5);
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(-Math.PI / 6);
        for (let y = -canvas.height; y < canvas.height; y += stepY) {
          for (let x = -canvas.width; x < canvas.width; x += stepX) {
            ctx.fillText(wmText, x, y);
          }
        }
      }
      ctx.restore();
    };
    img.src = sourceUrl;
  }, [mode, sourceUrl, wmText, wmPosition, wmOpacity, wmSize, wmColor]);

  useEffect(() => {
    return () => {
      if (objUrlRef.current) URL.revokeObjectURL(objUrlRef.current);
    };
  }, []);

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const downloadWatermarked = () => {
    const canvas = wmCanvasRef.current;
    if (!canvas) return;
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'watermarked-image.jpg';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      },
      'image/jpeg',
      0.92
    );
  };

  const cssVarsSnippet = swatches
    .map((s, idx) => `  --palette-${idx + 1}: ${s.hex};`)
    .join('\n');

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Watermark &amp; Palette Extractor
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Extract dominant brand swatches with WCAG contrast ratios or stamp corner and tiled text watermarks.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('palette')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'palette'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Palette Extractor
            </button>
            <button
              type="button"
              onClick={() => setMode('watermark')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'watermark'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Watermark Studio
            </button>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap min-h-[40px]"
          >
            <Upload className="w-4 h-4" />
            Upload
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

      {/* Sample Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
          Test photo:
        </span>
        {SAMPLE_IMAGES.map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => setSourceUrl(sample.src)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              sourceUrl === sample.src
                ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-500'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
            }`}
          >
            {sample.label}
          </button>
        ))}
      </div>

      {mode === 'palette' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <img
              src={sourceUrl}
              alt="Source for palette extraction"
              referrerPolicy="no-referrer"
              className="w-full h-64 object-cover rounded-lg border border-slate-200 dark:border-slate-800"
            />
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                CSS Custom Properties
              </span>
              <button
                type="button"
                onClick={() => copyText(`:root {\n${cssVarsSnippet}\n}`, 'css-vars')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                {copiedKey === 'css-vars' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'css-vars' ? 'Copied CSS' : 'Copy CSS Variables'}
              </button>
            </div>
            <pre className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto">
              {`:root {\n${cssVarsSnippet}\n}`}
            </pre>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Extracted Color Swatches ({swatches.length})
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Click HEX to copy
              </span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {swatches.map((sw) => (
                <div
                  key={sw.hex}
                  className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
                      style={{ backgroundColor: sw.hex }}
                    />
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => copyText(sw.hex, sw.hex)}
                        className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400"
                      >
                        {sw.hex}
                        {copiedKey === sw.hex ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>
                      <div className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                        rgb({sw.r}, {sw.g}, {sw.b}) · hsl({sw.hsl})
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono text-slate-700 dark:text-slate-300">
                      vs White: {sw.contrastWhite}:1
                    </div>
                    <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      vs Black: {sw.contrastBlack}:1
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Watermark Text
              </label>
              <input
                type="text"
                value={wmText}
                onChange={(e) => setWmText(e.target.value)}
                placeholder="© Brand or Photographer"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Placement
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(
                  [
                    { id: 'bottom-right', label: 'Corner' },
                    { id: 'center', label: 'Center' },
                    { id: 'tiled', label: 'Tiled' },
                  ] as const
                ).map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => setWmPosition(pos.id)}
                    className={`py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                      wmPosition === pos.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                <span>Opacity</span>
                <span className="font-mono">{wmOpacity}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={wmOpacity}
                onChange={(e) => setWmOpacity(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                <span>Font Size</span>
                <span className="font-mono">{wmSize} px</span>
              </div>
              <input
                type="range"
                min={14}
                max={72}
                value={wmSize}
                onChange={(e) => setWmSize(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Ink Color
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setWmColor('#FFFFFF')}
                  className={`py-2 text-xs font-medium rounded-lg border ${
                    wmColor === '#FFFFFF'
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Light (#FFFFFF)
                </button>
                <button
                  type="button"
                  onClick={() => setWmColor('#0F172A')}
                  className={`py-2 text-xs font-medium rounded-lg border ${
                    wmColor === '#0F172A'
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Dark (#0F172A)
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={downloadWatermarked}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              Download Watermarked JPG
            </button>
          </div>

          <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-center min-h-[420px]">
            <canvas
              ref={wmCanvasRef}
              className="max-w-full max-h-[480px] rounded-lg border border-slate-200 dark:border-slate-800"
            />
          </div>
        </div>
      )}
    </div>
  );
};
