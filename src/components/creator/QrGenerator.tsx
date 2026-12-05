import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';

type QrMode = 'url' | 'text' | 'wifi' | 'email';
type EcLevel = 'L' | 'M' | 'Q' | 'H';

function hexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0;
  const rgb = [0, 2, 4].map((i) => {
    const v = parseInt(clean.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

export const QrGenerator: React.FC = () => {
  const [mode, setMode] = useState<QrMode>('url');
  const [urlValue, setUrlValue] = useState<string>('https://benchwork.example/studio');
  const [textValue, setTextValue] = useState<string>('Check in at Studio B before 10:00 AM');
  const [wifiSsid, setWifiSsid] = useState<string>('StudioGuest');
  const [wifiPassword, setWifiPassword] = useState<string>('coastal2026');
  const [wifiEncryption, setWifiEncryption] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [emailTo, setEmailTo] = useState<string>('hello@studio.example');
  const [emailSubject, setEmailSubject] = useState<string>('Project Inquiry');

  const [ecLevel, setEcLevel] = useState<EcLevel>('M');
  const [margin, setMargin] = useState<number>(2);
  const [fgColor, setFgColor] = useState<string>('#0F172A');
  const [bgColor, setBgColor] = useState<string>('#FFFFFF');
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [pngDataUrl, setPngDataUrl] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const payload = (() => {
    if (mode === 'url') return urlValue.trim() || 'https://example.com';
    if (mode === 'text') return textValue.trim() || 'Hello';
    if (mode === 'wifi') {
      const esc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
      return `WIFI:T:${wifiEncryption};S:${esc(wifiSsid)};P:${wifiEncryption === 'nopass' ? '' : esc(wifiPassword)};;`;
    }
    return `mailto:${emailTo.trim()}?subject=${encodeURIComponent(emailSubject)}`;
  })();

  useEffect(() => {
    let cancelled = false;
    async function generate() {
      try {
        setErrorMsg(null);
        const svg = await QRCode.toString(payload, {
          type: 'svg',
          errorCorrectionLevel: ecLevel,
          margin,
          color: { dark: fgColor, light: bgColor },
        });
        const png = await QRCode.toDataURL(payload, {
          width: 1024,
          errorCorrectionLevel: ecLevel,
          margin,
          color: { dark: fgColor, light: bgColor },
        });
        if (!cancelled) {
          setSvgMarkup(svg);
          setPngDataUrl(png);
        }
      } catch {
        if (!cancelled) {
          setErrorMsg('Input text is too long for the selected error correction level.');
        }
      }
    }
    generate();
    return () => {
      cancelled = true;
    };
  }, [payload, ecLevel, margin, fgColor, bgColor]);

  const l1 = hexLuminance(fgColor);
  const l2 = hexLuminance(bgColor);
  const contrast = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  const lowContrast = contrast < 3.5;

  const downloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qrcode-${mode}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadPng = () => {
    if (!pngDataUrl) return;
    const a = document.createElement('a');
    a.href = pngDataUrl;
    a.download = `qrcode-${mode}-1024px.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            QR Code Generator
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Generate scannable vector SVG and high-resolution PNG QR codes for URLs, Wi-Fi, text, and email.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={downloadSvg}
            disabled={!svgMarkup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap min-h-[40px]"
          >
            <Download className="w-4 h-4" />
            SVG
          </button>
          <button
            type="button"
            onClick={downloadPng}
            disabled={!pngDataUrl}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap min-h-[40px]"
          >
            <Download className="w-4 h-4" />
            PNG (1024px)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Payload Type
            </label>
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(
                [
                  { id: 'url', label: 'URL' },
                  { id: 'wifi', label: 'Wi-Fi' },
                  { id: 'text', label: 'Text' },
                  { id: 'email', label: 'Email' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMode(t.id)}
                  className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    mode === t.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {mode === 'url' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Destination URL
              </label>
              <input
                type="url"
                value={urlValue}
                onChange={(e) => setUrlValue(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2.5 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          )}

          {mode === 'text' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Plain Text Content
              </label>
              <textarea
                rows={4}
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
            </div>
          )}

          {mode === 'wifi' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Network Name (SSID)
                </label>
                <input
                  type="text"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Security
                </label>
                <select
                  value={wifiEncryption}
                  onChange={(e) => setWifiEncryption(e.target.value as 'WPA' | 'WEP' | 'nopass')}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                >
                  <option value="WPA">WPA / WPA2 / WPA3</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">None (Open)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Password
                </label>
                <input
                  type="text"
                  disabled={wifiEncryption === 'nopass'}
                  value={wifiPassword}
                  onChange={(e) => setWifiPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 disabled:opacity-40"
                />
              </div>
            </div>
          )}

          {mode === 'email' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Recipient Address
                </label>
                <input
                  type="email"
                  value={emailTo}
                  onChange={(e) => setEmailTo(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Default Subject
                </label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          )}

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Error Correction Level
              </label>
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(['L', 'M', 'Q', 'H'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setEcLevel(lvl)}
                    className={`py-1.5 text-xs font-mono font-semibold rounded-md ${
                      ecLevel === lvl
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                L (7%) · M (15%) · Q (25%) · H (30% recovery)
              </p>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                <span>Quiet Zone Margin</span>
                <span className="font-mono">{margin} modules</span>
              </div>
              <input
                type="range"
                min={0}
                max={6}
                step={1}
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
                className="w-full accent-blue-600 mt-2"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Foreground Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  className="h-9 w-11 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                />
                <input
                  type="text"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  className="flex-1 px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Background Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-9 w-11 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                />
                <input
                  type="text"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="flex-1 px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          {lowContrast && (
            <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 rounded-lg px-3 py-2">
              Low scanner contrast ({contrast.toFixed(1)}:1). Aim for at least 3.5:1 dark-on-light contrast for reliable camera scanning.
            </p>
          )}
        </div>

        {/* Live QR Preview */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col items-center justify-center min-h-[380px] space-y-4">
          {errorMsg ? (
            <div className="text-sm text-red-600 dark:text-red-400 text-center">{errorMsg}</div>
          ) : (
            <>
              <div className="w-64 h-64 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 flex items-center justify-center bg-white">
                {pngDataUrl && (
                  <img
                    src={pngDataUrl}
                    alt="Generated QR code"
                    className="w-full h-full object-contain"
                  />
                )}
              </div>
              <div className="w-full text-center space-y-1">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Encoded String ({payload.length} chars)
                </div>
                <div className="text-xs font-mono text-slate-700 dark:text-slate-300 truncate px-2">
                  {payload}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
