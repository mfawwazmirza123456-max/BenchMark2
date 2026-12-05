import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { SAMPLE_IMAGES } from '../../types/tools';

export const OgPreviewer: React.FC = () => {
  const [title, setTitle] = useState<string>('Benchwork — Local-First Creator & Finance Utilities');
  const [description, setDescription] = useState<string>(
    'Run fast browser-native image compression, token calculations, EXIF scrubbing, and regional property analysis with zero server uploads.'
  );
  const [url, setUrl] = useState<string>('https://benchwork.example/tools');
  const [siteName, setSiteName] = useState<string>('Benchwork');
  const [imageUrl, setImageUrl] = useState<string>(SAMPLE_IMAGES[0].src);
  const [twitterCard, setTwitterCard] = useState<'summary_large_image' | 'summary'>('summary_large_image');
  const [copied, setCopied] = useState<boolean>(false);

  const hostname = useMemo(() => {
    try {
      return new URL(url).hostname;
    } catch {
      return 'example.com';
    }
  }, [url]);

  const metaTags = useMemo(() => {
    const esc = (s: string) => s.replace(/"/g, '&quot;');
    return `<!-- Primary Meta Tags -->
<title>${esc(title)}</title>
<meta name="title" content="${esc(title)}" />
<meta name="description" content="${esc(description)}" />

<!-- Open Graph / Facebook / LinkedIn / WhatsApp -->
<meta property="og:type" content="website" />
<meta property="og:url" content="${esc(url)}" />
<meta property="og:site_name" content="${esc(siteName)}" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:image" content="${esc(imageUrl)}" />

<!-- X (Twitter) -->
<meta name="twitter:card" content="${twitterCard}" />
<meta name="twitter:url" content="${esc(url)}" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${esc(imageUrl)}" />`;
  }, [title, description, url, siteName, imageUrl, twitterCard]);

  const copyMeta = async () => {
    try {
      await navigator.clipboard.writeText(metaTags);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Open Graph (OG) &amp; Social Card Previewer
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Preview link unfurls across X, LinkedIn, Discord, WhatsApp, and iMessage and copy valid HTML meta tags.
          </p>
        </div>

        <button
          type="button"
          onClick={copyMeta}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap shrink-0 min-h-[40px]"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Copied Meta Tags' : 'Copy HTML Meta Tags'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <label className="font-medium text-slate-600 dark:text-slate-400">OG Title</label>
                <span className={`font-mono ${title.length > 60 ? 'text-amber-600' : 'text-slate-400'}`}>
                  {title.length} / 60
                </span>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label className="font-medium text-slate-600 dark:text-slate-400">OG Description</label>
                <span className={`font-mono ${description.length > 155 ? 'text-amber-600' : 'text-slate-400'}`}>
                  {description.length} / 155
                </span>
              </div>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Canonical URL
                </label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Site Name
                </label>
                <input
                  type="text"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Preview Image (1200×630 recommended)
              </label>
              <div className="flex gap-2 mb-2">
                {SAMPLE_IMAGES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setImageUrl(s.src)}
                    className={`flex-1 py-1.5 text-xs rounded-md border truncate px-2 ${
                      imageUrl === s.src
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                X (Twitter) Card Layout
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setTwitterCard('summary_large_image')}
                  className={`py-1.5 text-xs font-medium rounded-md ${
                    twitterCard === 'summary_large_image'
                      ? 'bg-white dark:bg-slate-900 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Large Image
                </button>
                <button
                  type="button"
                  onClick={() => setTwitterCard('summary')}
                  className={`py-1.5 text-xs font-medium rounded-md ${
                    twitterCard === 'summary'
                      ? 'bg-white dark:bg-slate-900 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Compact Summary
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
              Generated Meta Tags
            </div>
            <pre className="p-3.5 text-[11px] font-mono text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 overflow-x-auto max-h-60">
              {metaTags}
            </pre>
          </div>
        </div>

        {/* Platform Unfurl Previews */}
        <div className="lg:col-span-7 space-y-5">
          {/* X / Twitter */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">X (Twitter)</div>
            {twitterCard === 'summary_large_image' ? (
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 max-w-md">
                <div className="relative aspect-[1.91/1] bg-slate-100 dark:bg-slate-950">
                  <img src={imageUrl} alt={title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 text-[11px] rounded bg-black/75 text-white">
                    {hostname}
                  </span>
                </div>
                <div className="p-3 text-xs text-slate-500 dark:text-slate-400 truncate">
                  {title}
                </div>
              </div>
            ) : (
              <div className="flex rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 max-w-md">
                <img src={imageUrl} alt={title} referrerPolicy="no-referrer" className="w-28 h-28 object-cover shrink-0" />
                <div className="p-3 min-w-0 flex flex-col justify-center">
                  <div className="text-xs text-slate-500 truncate">{hostname}</div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">{title}</div>
                  <div className="text-xs text-slate-500 line-clamp-2 mt-0.5">{description}</div>
                </div>
              </div>
            )}
          </div>

          {/* LinkedIn */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">LinkedIn Feed Card</div>
            <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 max-w-md bg-slate-50 dark:bg-slate-950">
              <div className="aspect-[1.91/1] bg-slate-200 dark:bg-slate-800">
                <img src={imageUrl} alt={title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              </div>
              <div className="p-3">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-2">{title}</div>
                <div className="text-xs text-slate-500 mt-1">{hostname}</div>
              </div>
            </div>
          </div>

          {/* Discord & WhatsApp / iMessage Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#2b2d31] text-slate-100 rounded-xl p-4 space-y-2 border border-slate-800">
              <div className="text-[11px] text-slate-400 font-semibold">Discord Embed</div>
              <div className="text-[11px] text-slate-400">{siteName}</div>
              <div className="text-sm font-semibold text-sky-400 hover:underline line-clamp-2">{title}</div>
              <div className="text-xs text-slate-300 line-clamp-3">{description}</div>
              <img src={imageUrl} alt={title} referrerPolicy="no-referrer" className="w-full h-28 object-cover rounded mt-2" />
            </div>

            <div className="bg-[#e7ffdb] dark:bg-emerald-950/50 rounded-xl p-4 space-y-2 border border-emerald-200 dark:border-emerald-900">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                WhatsApp / iMessage Link Card
              </div>
              <div className="rounded-lg overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <img src={imageUrl} alt={title} referrerPolicy="no-referrer" className="w-full h-24 object-cover" />
                <div className="p-2.5">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">{title}</div>
                  <div className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{description}</div>
                  <div className="text-[11px] text-slate-400 mt-1">{hostname}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
