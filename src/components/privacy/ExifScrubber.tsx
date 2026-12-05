import React, { useEffect, useRef, useState } from 'react';
import { Check, Download, ShieldCheck, Upload } from 'lucide-react';
import { SAMPLE_IMAGES } from '../../types/tools';
import { formatBytes } from '../../utils/formatters';

interface MetadataFinding {
  segment: string;
  detail: string;
  sizeBytes: number;
  sensitive: boolean;
}

/**
 * Inspects JPEG binary markers (APP1 EXIF/XMP, APP13 IPTC, COM) directly in memory
 * and returns a lossless JPEG ArrayBuffer with metadata markers stripped.
 */
function inspectAndStripJpeg(buffer: ArrayBuffer): {
  findings: MetadataFinding[];
  strippedBlob: Blob | null;
} {
  const bytes = new Uint8Array(buffer);
  const findings: MetadataFinding[] = [];
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return { findings, strippedBlob: null };
  }

  const keptChunks: Uint8Array[] = [bytes.slice(0, 2)]; // SOI 0xFFD8
  let offset = 2;

  while (offset + 3 < bytes.length) {
    if (bytes[offset] !== 0xff) break;
    const marker = bytes[offset + 1];

    // SOS (Start of Scan 0xFFDA) -> copy rest of image bitstream intact
    if (marker === 0xda) {
      keptChunks.push(bytes.slice(offset));
      break;
    }
    // EOI or standalone markers
    if (marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      keptChunks.push(bytes.slice(offset, offset + 2));
      offset += 2;
      continue;
    }

    const segLen = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (segLen < 2 || offset + 2 + segLen > bytes.length) {
      keptChunks.push(bytes.slice(offset));
      break;
    }

    const segmentEnd = offset + 2 + segLen;
    const payload = bytes.slice(offset + 4, segmentEnd);
    const asciiHead = new TextDecoder('ascii', { fatal: false }).decode(payload.slice(0, 32));

    const isExif = marker === 0xe1 && asciiHead.startsWith('Exif');
    const isXmp = marker === 0xe1 && asciiHead.includes('http://ns.adobe.com/xap');
    const isIptc = marker === 0xed;
    const isComment = marker === 0xfe;
    const isOtherApp = marker >= 0xe1 && marker <= 0xef && marker !== 0xe2; // keep ICC (APP2) optional or strip non-JFIF

    if (isExif) {
      const hasGps = new TextDecoder('latin1').decode(payload).includes('GPS');
      findings.push({
        segment: 'EXIF (APP1)',
        detail: hasGps
          ? 'Camera settings, timestamps & GPS IFD pointer detected'
          : 'Camera make/model, lens & timestamp metadata',
        sizeBytes: segLen + 2,
        sensitive: true,
      });
    } else if (isXmp) {
      findings.push({
        segment: 'XMP (APP1)',
        detail: 'Adobe/editor history, author tags & software metadata',
        sizeBytes: segLen + 2,
        sensitive: true,
      });
    } else if (isIptc) {
      findings.push({
        segment: 'IPTC (APP13)',
        detail: 'Copyright, location, creator & caption fields',
        sizeBytes: segLen + 2,
        sensitive: true,
      });
    } else if (isComment) {
      findings.push({
        segment: 'Comment (COM)',
        detail: 'Embedded text comment block',
        sizeBytes: segLen + 2,
        sensitive: false,
      });
    } else if (isOtherApp) {
      findings.push({
        segment: `APP${marker - 0xe0}`,
        detail: 'Application-specific metadata header',
        sizeBytes: segLen + 2,
        sensitive: false,
      });
    } else {
      keptChunks.push(bytes.slice(offset, segmentEnd));
    }

    offset = segmentEnd;
  }

  const totalLen = keptChunks.reduce((s, c) => s + c.length, 0);
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of keptChunks) {
    out.set(c, pos);
    pos += c.length;
  }

  return {
    findings,
    strippedBlob: new Blob([out], { type: 'image/jpeg' }),
  };
}

export const ExifScrubber: React.FC = () => {
  const [fileName, setFileName] = useState<string>('coastal-pavilion-sample.jpg');
  const [previewUrl, setPreviewUrl] = useState<string>(SAMPLE_IMAGES[0].src);
  const [originalSize, setOriginalSize] = useState<number>(0);
  const [findings, setFindings] = useState<MetadataFinding[]>([]);
  const [cleanBlob, setCleanBlob] = useState<Blob | null>(null);
  const [cleanUrl, setCleanUrl] = useState<string | null>(null);
  const [scrubMode, setScrubMode] = useState<'lossless-jpeg' | 'canvas-reencode'>('lossless-jpeg');
  const [isJpeg, setIsJpeg] = useState<boolean>(true);
  const [scrubbedDone, setScrubbedDone] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const prevUrlsRef = useRef<string[]>([]);

  const processBuffer = async (buffer: ArrayBuffer, name: string, mime: string, srcUrl: string) => {
    setFileName(name);
    setOriginalSize(buffer.byteLength);
    setPreviewUrl(srcUrl);
    setScrubbedDone(false);

    const bytes = new Uint8Array(buffer);
    const jpegCheck = bytes.length > 2 && bytes[0] === 0xff && bytes[1] === 0xd8;
    setIsJpeg(jpegCheck);

    if (jpegCheck && scrubMode === 'lossless-jpeg') {
      const { findings: found, strippedBlob } = inspectAndStripJpeg(buffer);
      setFindings(found);
      if (strippedBlob) {
        const u = URL.createObjectURL(strippedBlob);
        prevUrlsRef.current.push(u);
        setCleanBlob(strippedBlob);
        setCleanUrl(u);
        return;
      }
    }

    // PNG / WebP / Canvas re-encode fallback (wipes all ancillary chunks cleanly)
    if (jpegCheck) {
      const { findings: found } = inspectAndStripJpeg(buffer);
      setFindings(found);
    } else {
      const textChunk = new TextDecoder('latin1').decode(bytes.slice(0, Math.min(bytes.length, 65536)));
      const nonJpegFindings: MetadataFinding[] = [];
      if (textChunk.includes('tEXt') || textChunk.includes('iTXt') || textChunk.includes('eXIf')) {
        nonJpegFindings.push({
          segment: 'PNG / WebP Chunks',
          detail: 'Embedded tEXt / iTXt / eXIf metadata chunks detected',
          sizeBytes: 0,
          sensitive: true,
        });
      }
      setFindings(nonJpegFindings);
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const outMime = mime === 'image/png' ? 'image/png' : 'image/jpeg';
      c.toBlob(
        (blob) => {
          if (!blob) return;
          const u = URL.createObjectURL(blob);
          prevUrlsRef.current.push(u);
          setCleanBlob(blob);
          setCleanUrl(u);
        },
        outMime,
        0.95
      );
    };
    img.src = srcUrl;
  };

  // Load initial sample image
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(SAMPLE_IMAGES[0].src);
        const buf = await res.arrayBuffer();
        if (!cancelled) {
          await processBuffer(buf, 'coastal-pavilion.jpg', 'image/jpeg', SAMPLE_IMAGES[0].src);
        }
      } catch {
        // Ignore
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrubMode]);

  useEffect(() => {
    return () => {
      prevUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const handleUpload = async (file: File) => {
    const buf = await file.arrayBuffer();
    const u = URL.createObjectURL(file);
    prevUrlsRef.current.push(u);
    await processBuffer(buf, file.name, file.type, u);
  };

  // Create a synthetic JPEG containing real EXIF APP1 + GPS header bytes for instant testing
  const loadDemoWithGpsExif = async () => {
    const res = await fetch(SAMPLE_IMAGES[1].src);
    const raw = new Uint8Array(await res.arrayBuffer());
    const exifHeader = new TextEncoder().encode('Exif\0\0MM\0*\0\0\0\x08Make:DemoCamera;GPS:37.7749N,122.4194W;Serial:SN-90421\0');
    const segLen = exifHeader.length + 2;
    const app1 = new Uint8Array(4 + exifHeader.length);
    app1[0] = 0xff;
    app1[1] = 0xe1;
    app1[2] = (segLen >> 8) & 0xff;
    app1[3] = segLen & 0xff;
    app1.set(exifHeader, 4);

    const combined = new Uint8Array(raw.length + app1.length);
    combined.set(raw.slice(0, 2), 0);
    combined.set(app1, 2);
    combined.set(raw.slice(2), 2 + app1.length);

    const blob = new Blob([combined], { type: 'image/jpeg' });
    const u = URL.createObjectURL(blob);
    prevUrlsRef.current.push(u);
    await processBuffer(combined.buffer, 'sample-with-gps-exif.jpg', 'image/jpeg', u);
  };

  const downloadScrubbed = () => {
    if (!cleanUrl || !cleanBlob) return;
    const base = fileName.replace(/\.[^.]+$/, '');
    const ext = isJpeg ? 'jpg' : 'png';
    const a = document.createElement('a');
    a.href = cleanUrl;
    a.download = `${base}-scrubbed.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setScrubbedDone(true);
  };

  const totalMetadataBytes = findings.reduce((s, f) => s + f.sizeBytes, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            EXIF &amp; Metadata Scrubber
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Inspect and strip GPS coordinates, camera serial numbers, and XMP/IPTC headers 100% locally in your browser.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadDemoWithGpsExif}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 whitespace-nowrap min-h-[40px]"
          >
            Test GPS EXIF Sample
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 whitespace-nowrap min-h-[40px]"
          >
            <Upload className="w-4 h-4" />
            Select Photo
          </button>
          <button
            type="button"
            onClick={downloadScrubbed}
            disabled={!cleanBlob}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap min-h-[40px]"
          >
            {scrubbedDone ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
            Download Clean Image
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUpload(f);
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <img
            src={previewUrl}
            alt={fileName}
            referrerPolicy="no-referrer"
            className="w-full h-56 object-cover rounded-lg border border-slate-200 dark:border-slate-800"
          />

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              Scrubbing Method
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setScrubMode('lossless-jpeg')}
                className={`py-1.5 text-xs font-medium rounded-md ${
                  scrubMode === 'lossless-jpeg'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Lossless Header Strip
              </button>
              <button
                type="button"
                onClick={() => setScrubMode('canvas-reencode')}
                className={`py-1.5 text-xs font-medium rounded-md ${
                  scrubMode === 'canvas-reencode'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Full Canvas Re-encode
              </button>
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Original Size</span>
              <span className="font-mono">{formatBytes(originalSize)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Clean File Size</span>
              <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                {cleanBlob ? formatBytes(cleanBlob.size) : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Metadata Removed</span>
              <span className="font-mono">{formatBytes(totalMetadataBytes)}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Detected Metadata Segments ({findings.length})
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
              {fileName}
            </span>
          </div>

          {findings.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No EXIF, GPS, or XMP metadata segments found in this file.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Upload a camera JPEG or click &ldquo;Test GPS EXIF Sample&rdquo; above to see binary marker removal in action.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {findings.map((f, idx) => (
                <div key={`${f.segment}-${idx}`} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {f.segment}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {f.detail}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                      Stripped
                    </div>
                    {f.sizeBytes > 0 && (
                      <div className="text-xs font-mono text-slate-400">{formatBytes(f.sizeBytes)}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
