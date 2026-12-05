import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Check, Copy, Download, Upload } from 'lucide-react';

const ICON_SIZES = [
  { size: 16, file: 'favicon-16x16.png', purpose: 'Browser tab' },
  { size: 32, file: 'favicon-32x32.png', purpose: 'Standard favicon' },
  { size: 48, file: 'favicon-48x48.png', purpose: 'Windows taskbar / ICO' },
  { size: 180, file: 'apple-touch-icon.png', purpose: 'iOS Home Screen' },
  { size: 192, file: 'android-chrome-192x192.png', purpose: 'Android PWA' },
  { size: 512, file: 'android-chrome-512x512.png', purpose: 'PWA Splash Screen' },
];

/**
 * Packages PNG images (16, 32, 48) into a standard multi-entry Windows .ico binary.
 */
function buildIcoFromPngBuffers(entries: Array<{ size: number; data: Uint8Array }>): Uint8Array {
  const headerSize = 6;
  const dirEntrySize = 16;
  const totalDirSize = headerSize + entries.length * dirEntrySize;
  const totalDataSize = entries.reduce((s, e) => s + e.data.byteLength, 0);

  const out = new Uint8Array(totalDirSize + totalDataSize);
  const view = new DataView(out.buffer);

  // ICONDIR header
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type 1 = ICO
  view.setUint16(4, entries.length, true);

  let dataOffset = totalDirSize;
  entries.forEach((entry, idx) => {
    const dirPos = headerSize + idx * dirEntrySize;
    out[dirPos] = entry.size >= 256 ? 0 : entry.size;
    out[dirPos + 1] = entry.size >= 256 ? 0 : entry.size;
    out[dirPos + 2] = 0; // palette colors
    out[dirPos + 3] = 0; // reserved
    view.setUint16(dirPos + 4, 1, true); // color planes
    view.setUint16(dirPos + 6, 32, true); // bits per pixel
    view.setUint32(dirPos + 8, entry.data.byteLength, true);
    view.setUint32(dirPos + 12, dataOffset, true);

    out.set(entry.data, dataOffset);
    dataOffset += entry.data.byteLength;
  });

  return out;
}

function createMonogramDataUrl(text: string, bg: string, fg: string, radiusPct: number): string {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  const r = Math.round((512 * radiusPct) / 100);
  ctx.beginPath();
  ctx.roundRect(0, 0, 512, 512, r);
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.fillStyle = fg;
  ctx.font = 'bold 250px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText((text || 'B').slice(0, 2).toUpperCase(), 256, 270);
  return c.toDataURL('image/png');
}

export const FaviconBundleGen: React.FC = () => {
  const [appName, setAppName] = useState<string>('Benchwork');
  const [monogram, setMonogram] = useState<string>('Bw');
  const [bgColor, setBgColor] = useState<string>('#2563EB');
  const [fgColor, setFgColor] = useState<string>('#FFFFFF');
  const [cornerRadius, setCornerRadius] = useState<number>(22);
  const [customSourceUrl, setCustomSourceUrl] = useState<string | null>(null);
  const [isBundling, setIsBundling] = useState<boolean>(false);
  const [copiedHtml, setCopiedHtml] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objUrlRef = useRef<string | null>(null);

  const activeSourceUrl =
    customSourceUrl || createMonogramDataUrl(monogram, bgColor, fgColor, cornerRadius);

  useEffect(() => {
    return () => {
      if (objUrlRef.current) URL.revokeObjectURL(objUrlRef.current);
    };
  }, []);

  const renderResizedPng = (img: HTMLImageElement, size: number): Promise<Uint8Array> =>
    new Promise((resolve, reject) => {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      if (!ctx) return reject(new Error('Canvas error'));
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, size, size);
      c.toBlob(async (blob) => {
        if (!blob) return reject(new Error('Blob error'));
        resolve(new Uint8Array(await blob.arrayBuffer()));
      }, 'image/png');
    });

  const downloadZipBundle = async () => {
    setIsBundling(true);
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error('Image load failed'));
        img.src = activeSourceUrl;
      });

      const zip = new JSZip();
      const icoEntries: Array<{ size: number; data: Uint8Array }> = [];

      for (const spec of ICON_SIZES) {
        const pngBytes = await renderResizedPng(img, spec.size);
        zip.file(spec.file, pngBytes);
        if (spec.size === 16 || spec.size === 32 || spec.size === 48) {
          icoEntries.push({ size: spec.size, data: pngBytes });
        }
      }

      const icoBytes = buildIcoFromPngBuffers(icoEntries);
      zip.file('favicon.ico', icoBytes);

      const manifest = {
        name: appName.trim() || 'App',
        short_name: appName.trim() || 'App',
        icons: [
          { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
        theme_color: bgColor,
        background_color: '#ffffff',
        display: 'standalone',
      };
      zip.file('site.webmanifest', JSON.stringify(manifest, null, 2));

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const u = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = u;
      a.download = 'favicon-bundle.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(u);
    } finally {
      setIsBundling(false);
    }
  };

  const headTags = `<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
<link rel="manifest" href="/site.webmanifest" />`;

  const copyHeadHtml = async () => {
    try {
      await navigator.clipboard.writeText(headTags);
      setCopiedHtml(true);
      setTimeout(() => setCopiedHtml(false), 1500);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Favicon &amp; App Icon Bundle Generator
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Upload an SVG/PNG or craft a monogram icon and download favicon.ico, Apple Touch, Android icons, and manifest in one ZIP.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 whitespace-nowrap min-h-[40px]"
          >
            <Upload className="w-4 h-4" />
            Upload SVG / PNG
          </button>
          <button
            type="button"
            onClick={downloadZipBundle}
            disabled={isBundling}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap min-h-[40px]"
          >
            <Download className="w-4 h-4" />
            {isBundling ? 'Bundling ZIP...' : 'Download ZIP Bundle'}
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
              setCustomSourceUrl(u);
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Icon Source Settings
            </span>
            {customSourceUrl && (
              <button
                type="button"
                onClick={() => setCustomSourceUrl(null)}
                className="text-xs text-blue-600 hover:underline"
              >
                Use Monogram Designer
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Manifest App Name
            </label>
            <input
              type="text"
              value={appName}
              onChange={(e) => setAppName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          {!customSourceUrl && (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Letters
                  </label>
                  <input
                    type="text"
                    maxLength={2}
                    value={monogram}
                    onChange={(e) => setMonogram(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Background
                  </label>
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-full h-9 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Foreground
                  </label>
                  <input
                    type="color"
                    value={fgColor}
                    onChange={(e) => setFgColor(e.target.value)}
                    className="w-full h-9 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 dark:text-slate-400">Corner Radius</span>
                  <span className="font-mono">{cornerRadius}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={50}
                  value={cornerRadius}
                  onChange={(e) => setCornerRadius(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
            </>
          )}

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                HTML &lt;head&gt; Tags
              </span>
              <button
                type="button"
                onClick={copyHeadHtml}
                className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline"
              >
                {copiedHtml ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedHtml ? 'Copied' : 'Copy HTML'}
              </button>
            </div>
            <pre className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] font-mono overflow-x-auto">
              {headTags}
            </pre>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Included ZIP Targets (7 Assets + Manifest)
            </h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {ICON_SIZES.map((spec) => (
              <div key={spec.file} className="px-5 py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0">
                    <img
                      src={activeSourceUrl}
                      alt={spec.file}
                      style={{
                        width: Math.min(36, Math.max(16, spec.size)),
                        height: Math.min(36, Math.max(16, spec.size)),
                      }}
                      className="object-contain"
                    />
                  </div>
                  <div>
                    <div className="text-sm font-mono font-medium text-slate-900 dark:text-slate-100">
                      {spec.file}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {spec.purpose}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
                  {spec.size} × {spec.size} px
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
