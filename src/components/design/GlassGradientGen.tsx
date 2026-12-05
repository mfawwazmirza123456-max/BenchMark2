import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';

export const GlassGradientGen: React.FC = () => {
  const [blur, setBlur] = useState<number>(16);
  const [bgOpacity, setBgOpacity] = useState<number>(22);
  const [borderOpacity, setBorderOpacity] = useState<number>(28);
  const [saturation, setSaturation] = useState<number>(140);
  const [radius, setRadius] = useState<number>(16);
  const [tintHex, setTintHex] = useState<string>('#ffffff');

  const [meshA, setMeshA] = useState<string>('#2563eb');
  const [meshB, setMeshB] = useState<string>('#0ea5e9');
  const [meshC, setMeshC] = useState<string>('#10b981');
  const [angle, setAngle] = useState<number>(135);
  const [copiedType, setCopiedType] = useState<'tw' | 'css' | null>(null);

  const rgbaBg = useMemo(() => {
    const clean = tintHex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16) || 255;
    const g = parseInt(clean.slice(2, 4), 16) || 255;
    const b = parseInt(clean.slice(4, 6), 16) || 255;
    return `rgba(${r}, ${g}, ${b}, ${(bgOpacity / 100).toFixed(2)})`;
  }, [tintHex, bgOpacity]);

  const rgbaBorder = `rgba(255, 255, 255, ${(borderOpacity / 100).toFixed(2)})`;

  const meshBackground = `radial-gradient(at 15% 20%, ${meshA} 0px, transparent 55%), radial-gradient(at 85% 25%, ${meshB} 0px, transparent 55%), radial-gradient(at 55% 85%, ${meshC} 0px, transparent 60%), linear-gradient(${angle}deg, #0f172a 0%, #1e293b 100%)`;

  const cssSnippet = `.glass-panel {
  background: ${rgbaBg};
  backdrop-filter: blur(${blur}px) saturate(${saturation}%);
  -webkit-backdrop-filter: blur(${blur}px) saturate(${saturation}%);
  border: 1px solid ${rgbaBorder};
  border-radius: ${radius}px;
  box-shadow: 0 20px 45px rgba(15, 23, 42, 0.25);
}

.mesh-backdrop {
  background-color: #0f172a;
  background-image: ${meshBackground};
}`;

  const tailwindSnippet = `backdrop-blur-[${blur}px] backdrop-saturate-[${saturation}%] bg-[${rgbaBg}] border border-white/${borderOpacity} rounded-[${radius}px] shadow-xl`;

  const copyCode = async (type: 'tw' | 'css') => {
    try {
      await navigator.clipboard.writeText(type === 'tw' ? tailwindSnippet : cssSnippet);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 1500);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Tailwind / CSS Glassmorphism &amp; Mesh Gradient Generator
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Tune backdrop blur, translucency, and multi-point mesh gradients with instant Tailwind and CSS copy.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => copyCode('tw')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 whitespace-nowrap min-h-[40px]"
          >
            {copiedType === 'tw' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            Copy Tailwind
          </button>
          <button
            type="button"
            onClick={() => copyCode('css')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap min-h-[40px]"
          >
            {copiedType === 'css' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            Copy CSS
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">Backdrop Blur</span>
              <span className="font-mono">{blur} px</span>
            </div>
            <input type="range" min={0} max={40} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">Fill Opacity</span>
              <span className="font-mono">{bgOpacity}%</span>
            </div>
            <input type="range" min={4} max={85} value={bgOpacity} onChange={(e) => setBgOpacity(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">Border Opacity</span>
              <span className="font-mono">{borderOpacity}%</span>
            </div>
            <input type="range" min={0} max={70} value={borderOpacity} onChange={(e) => setBorderOpacity(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">Backdrop Saturation</span>
              <span className="font-mono">{saturation}%</span>
            </div>
            <input type="range" min={100} max={220} value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">Border Radius</span>
              <span className="font-mono">{radius} px</span>
            </div>
            <input type="range" min={0} max={32} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 grid grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Glass Tint</label>
              <input type="color" value={tintHex} onChange={(e) => setTintHex(e.target.value)} className="w-full h-9 rounded border border-slate-300 dark:border-slate-700 cursor-pointer" />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Mesh Node A</label>
              <input type="color" value={meshA} onChange={(e) => setMeshA(e.target.value)} className="w-full h-9 rounded border border-slate-300 dark:border-slate-700 cursor-pointer" />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Mesh Node B</label>
              <input type="color" value={meshB} onChange={(e) => setMeshB(e.target.value)} className="w-full h-9 rounded border border-slate-300 dark:border-slate-700 cursor-pointer" />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Mesh Node C</label>
              <input type="color" value={meshC} onChange={(e) => setMeshC(e.target.value)} className="w-full h-9 rounded border border-slate-300 dark:border-slate-700 cursor-pointer" />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">Base Gradient Angle</span>
              <span className="font-mono">{angle}°</span>
            </div>
            <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          {/* Interactive Mesh + Glass Preview */}
          <div
            className="rounded-xl p-10 min-h-[300px] flex items-center justify-center border border-slate-200 dark:border-slate-800"
            style={{ backgroundColor: '#0f172a', backgroundImage: meshBackground }}
          >
            <div
              className="w-full max-w-md p-6 text-white shadow-2xl"
              style={{
                background: rgbaBg,
                backdropFilter: `blur(${blur}px) saturate(${saturation}%)`,
                WebkitBackdropFilter: `blur(${blur}px) saturate(${saturation}%)`,
                border: `1px solid ${rgbaBorder}`,
                borderRadius: `${radius}px`,
              }}
            >
              <div className="text-xs font-mono opacity-80">Glass Surface Preview</div>
              <h3 className="text-xl font-bold mt-1">Frosted Container</h3>
              <p className="text-sm opacity-90 mt-2 leading-relaxed">
                Layered over a 3-point radial mesh backdrop. Adjust blur, tint, and border opacity to verify readability.
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
              Copy-Paste CSS &amp; Tailwind Output
            </div>
            <div className="p-4 space-y-3 bg-slate-50 dark:bg-slate-950">
              <div>
                <div className="text-[11px] font-semibold text-slate-500 mb-1">Tailwind Classes</div>
                <code className="block p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-mono break-all">
                  {tailwindSnippet}
                </code>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-500 mb-1">CSS Rules</div>
                <pre className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-mono overflow-x-auto">
                  {cssSnippet}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
