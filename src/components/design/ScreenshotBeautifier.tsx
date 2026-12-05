import React, { useEffect, useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { SAMPLE_IMAGES } from '../../types/tools';

const BACKDROPS = [
  { id: 'slate-cobalt', label: 'Cobalt Slate', from: '#1e3a8a', to: '#0f172a' },
  { id: 'sky-indigo', label: 'Nordic Sky', from: '#38bdf8', to: '#6366f1' },
  { id: 'emerald-teal', label: 'Forest Teal', from: '#059669', to: '#0f766e' },
  { id: 'amber-coral', label: 'Warm Apricot', from: '#f59e0b', to: '#e11d48' },
  { id: 'stone-linen', label: 'Studio Stone', from: '#e2e8f0', to: '#cbd5e1' },
  { id: 'obsidian', label: 'Carbon Matte', from: '#18181b', to: '#27272a' },
];

function createSampleScreenshotUrl(): string {
  const c = document.createElement('canvas');
  c.width = 920;
  c.height = 560;
  const ctx = c.getContext('2d');
  if (!ctx) return SAMPLE_IMAGES[0].src;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 210, c.height);
  ctx.strokeStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(210, 0);
  ctx.lineTo(210, c.height);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Analytics Overview', 248, 56);
  ctx.fillStyle = '#64748b';
  ctx.font = '14px sans-serif';
  ctx.fillText('Last 30 days · Revenue & retention cohort', 248, 82);

  // Metric cards
  [
    ['MRR', '$28,450', '+14.2%'],
    ['Active Teams', '1,420', '+8.4%'],
    ['Net Churn', '1.1%', '-0.3%'],
  ].forEach(([lbl, val, delta], idx) => {
    const x = 248 + idx * 212;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x, 112, 194, 96);
    ctx.strokeStyle = '#e2e8f0';
    ctx.strokeRect(x, 112, 194, 96);
    ctx.fillStyle = '#64748b';
    ctx.font = '12px sans-serif';
    ctx.fillText(lbl, x + 16, 138);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(val, x + 16, 174);
    ctx.fillStyle = '#059669';
    ctx.font = '12px monospace';
    ctx.fillText(delta, x + 132, 138);
  });

  // Bar chart
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(248, 232, 618, 280);
  ctx.strokeStyle = '#e2e8f0';
  ctx.strokeRect(248, 232, 618, 280);
  const heights = [90, 120, 108, 152, 136, 184, 172, 210, 198, 224];
  heights.forEach((h, i) => {
    ctx.fillStyle = i === heights.length - 1 ? '#2563eb' : '#93c5fd';
    ctx.fillRect(284 + i * 56, 480 - h, 34, h);
  });
  return c.toDataURL('image/png');
}

export const ScreenshotBeautifier: React.FC = () => {
  const [sourceUrl, setSourceUrl] = useState<string>(() => createSampleScreenshotUrl());
  const [backdropId, setBackdropId] = useState<string>('slate-cobalt');
  const [frameStyle, setFrameStyle] = useState<'macos-light' | 'macos-dark' | 'clean'>('macos-light');
  const [aspect, setAspect] = useState<'auto' | '16:9' | '4:5' | '1:1'>('16:9');
  const [padding, setPadding] = useState<number>(64);
  const [radius, setRadius] = useState<number>(14);
  const [shadow, setShadow] = useState<number>(36);
  const [urlLabel, setUrlLabel] = useState<string>('app.benchwork.dev/analytics');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const targetShotW = Math.min(1200, img.naturalWidth || 920);
      const targetShotH = Math.round(((img.naturalHeight || 560) * targetShotW) / (img.naturalWidth || 920));
      const barH = frameStyle === 'clean' ? 0 : 40;
      const frameW = targetShotW;
      const frameH = targetShotH + barH;

      let outW = frameW + padding * 2;
      let outH = frameH + padding * 2;

      if (aspect !== 'auto') {
        const [aw, ah] = aspect.split(':').map(Number);
        const targetRatio = aw / ah;
        if (outW / outH > targetRatio) {
          outH = Math.round(outW / targetRatio);
        } else {
          outW = Math.round(outH * targetRatio);
        }
      }

      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const bg = BACKDROPS.find((b) => b.id === backdropId) || BACKDROPS[0];
      const grad = ctx.createLinearGradient(0, 0, outW, outH);
      grad.addColorStop(0, bg.from);
      grad.addColorStop(1, bg.to);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, outW, outH);

      // Compute centered screenshot box scaled to fit if aspect ratio forced expansion/contraction
      const availW = outW - padding * 2;
      const availH = outH - padding * 2;
      const scale = Math.min(availW / frameW, availH / frameH);
      const drawFrameW = Math.round(frameW * scale);
      const drawFrameH = Math.round(frameH * scale);
      const drawBarH = Math.round(barH * scale);
      const fx = Math.round((outW - drawFrameW) / 2);
      const fy = Math.round((outH - drawFrameH) / 2);

      // Shadow + rounded clip
      ctx.save();
      ctx.shadowColor = `rgba(15, 23, 42, ${Math.min(0.65, shadow / 80)})`;
      ctx.shadowBlur = shadow;
      ctx.shadowOffsetY = Math.round(shadow * 0.45);
      ctx.beginPath();
      ctx.roundRect(fx, fy, drawFrameW, drawFrameH, radius);
      ctx.fillStyle = frameStyle === 'macos-dark' ? '#18181b' : '#ffffff';
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(fx, fy, drawFrameW, drawFrameH, radius);
      ctx.clip();

      if (frameStyle !== 'clean') {
        ctx.fillStyle = frameStyle === 'macos-dark' ? '#18181b' : '#f1f5f9';
        ctx.fillRect(fx, fy, drawFrameW, drawBarH);

        const dotY = fy + drawBarH / 2;
        const dotR = Math.max(4, Math.round(5.5 * scale));
        ['#ef4444', '#f59e0b', '#22c55e'].forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(fx + 18 + i * (dotR * 3), dotY, dotR, 0, Math.PI * 2);
          ctx.fill();
        });

        if (urlLabel.trim()) {
          ctx.fillStyle = frameStyle === 'macos-dark' ? '#a1a1aa' : '#64748b';
          ctx.font = `${Math.max(10, Math.round(12 * scale))}px monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(urlLabel, fx + drawFrameW / 2, dotY);
        }
      }

      ctx.drawImage(img, fx, fy + drawBarH, drawFrameW, drawFrameH - drawBarH);
      ctx.restore();
    };
    img.src = sourceUrl;
  }, [sourceUrl, backdropId, frameStyle, aspect, padding, radius, shadow, urlLabel]);

  useEffect(() => {
    return () => {
      if (objUrlRef.current) URL.revokeObjectURL(objUrlRef.current);
    };
  }, []);

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const u = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = u;
      a.download = `mockup-${aspect === 'auto' ? 'auto' : aspect.replace(':', 'x')}.png`;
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
            Screenshot Beautifier &amp; Mockup Framer
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Drop screenshots onto gradient backdrops with browser frames, soft elevation shadows, and social aspect padding.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 whitespace-nowrap min-h-[40px]"
          >
            <Upload className="w-4 h-4" />
            Upload Screenshot
          </button>
          <button
            type="button"
            onClick={downloadPng}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap min-h-[40px]"
          >
            <Download className="w-4 h-4" />
            Export PNG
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
              Backdrop Gradient
            </label>
            <div className="grid grid-cols-3 gap-2">
              {BACKDROPS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBackdropId(b.id)}
                  className={`p-1.5 rounded-lg border text-left ${
                    backdropId === b.id
                      ? 'border-blue-600 ring-1 ring-blue-600'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div
                    className="h-6 rounded"
                    style={{ background: `linear-gradient(135deg, ${b.from}, ${b.to})` }}
                  />
                  <div className="text-[11px] text-slate-700 dark:text-slate-300 mt-1 truncate">
                    {b.label}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Window Frame
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(
                [
                  { id: 'macos-light', label: 'Light Bar' },
                  { id: 'macos-dark', label: 'Dark Bar' },
                  { id: 'clean', label: 'Borderless' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFrameStyle(f.id)}
                  className={`py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                    frameStyle === f.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {frameStyle !== 'clean' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Address Bar Label
              </label>
              <input
                type="text"
                value={urlLabel}
                onChange={(e) => setUrlLabel(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Social Aspect Ratio
            </label>
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['auto', '16:9', '4:5', '1:1'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAspect(a)}
                  className={`py-1.5 text-xs font-mono font-medium rounded-md ${
                    aspect === a
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-400">Padding</span>
                <span className="font-mono">{padding} px</span>
              </div>
              <input type="range" min={16} max={140} value={padding} onChange={(e) => setPadding(Number(e.target.value))} className="w-full accent-blue-600" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-400">Corner Radius</span>
                <span className="font-mono">{radius} px</span>
              </div>
              <input type="range" min={0} max={32} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-blue-600" />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-600 dark:text-slate-400">Drop Shadow</span>
                <span className="font-mono">{shadow} px</span>
              </div>
              <input type="range" min={0} max={72} value={shadow} onChange={(e) => setShadow(Number(e.target.value))} className="w-full accent-blue-600" />
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-center min-h-[460px]">
          <canvas
            ref={canvasRef}
            className="max-w-full max-h-[500px] rounded-lg border border-slate-200 dark:border-slate-800"
          />
        </div>
      </div>
    </div>
  );
};
