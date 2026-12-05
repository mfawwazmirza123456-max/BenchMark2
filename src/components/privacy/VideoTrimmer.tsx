import React, { useEffect, useRef, useState } from 'react';
import { applyPalette, GIFEncoder, quantize } from 'gifenc';
import { Download, Film, MonitorPlay, Upload } from 'lucide-react';
import { formatBytes } from '../../utils/formatters';

export const VideoTrimmer: React.FC = () => {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string>('No clip loaded');
  const [duration, setDuration] = useState<number>(0);
  const [startSec, setStartSec] = useState<number>(0);
  const [endSec, setEndSec] = useState<number>(3);
  const [targetWidth, setTargetWidth] = useState<number>(640);
  const [fps, setFps] = useState<number>(10);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputType, setOutputType] = useState<'gif' | 'webm' | null>(null);
  const [outputSize, setOutputSize] = useState<number>(0);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const loadVideoBlob = (blob: Blob, name: string) => {
    const u = URL.createObjectURL(blob);
    urlsRef.current.push(u);
    setVideoUrl(u);
    setVideoName(name);
    setOutputUrl(null);
    setOutputType(null);
    setStatusNote(null);
  };

  // Generate an authentic synthetic screen-demo WebM in ~1.2s so users can test immediately
  const generateDemoRecording = async () => {
    setStatusNote('Generating 3-second demo motion clip...');
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 420;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const stream = c.captureStream(24);
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType: mime });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      loadVideoBlob(blob, 'demo-screen-capture.webm');
      setStatusNote(null);
    };

    recorder.start();
    const startTs = performance.now();
    const drawFrame = () => {
      const elapsed = (performance.now() - startTs) / 1000;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, c.width, c.height);

      // Animated UI mockup bars
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(48, 44, 624, 332);
      ctx.fillStyle = '#334155';
      ctx.fillRect(72, 72, 220, 18);

      const barW = 140 + Math.sin(elapsed * 3) * 110;
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(72, 128, barW + 180, 34);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(72, 184, 320 - Math.cos(elapsed * 2.5) * 90, 34);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(72, 240, 260 + Math.sin(elapsed * 4) * 80, 34);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(`t = ${elapsed.toFixed(2)}s`, 72, 332);

      if (elapsed < 2.6) {
        requestAnimationFrame(drawFrame);
      } else {
        recorder.stop();
      }
    };
    requestAnimationFrame(drawFrame);
  };

  // Optional real screen capture
  const recordScreen = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      const chunks: Blob[] = [];
      setStatusNote('Recording screen... click Stop Sharing in your browser bar when finished.');
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        loadVideoBlob(blob, 'screen-recording.webm');
        setStatusNote(null);
      };
      stream.getVideoTracks()[0].onended = () => {
        if (recorder.state !== 'inactive') recorder.stop();
      };
      recorder.start();
    } catch {
      setStatusNote('Screen capture was cancelled or blocked by iframe permissions. Try "Load Demo Clip" or upload a video.');
    }
  };

  const handleLoadedMetadata = () => {
    const v = videoRef.current;
    if (!v) return;
    const d = Number.isFinite(v.duration) && v.duration !== Infinity ? v.duration : 3;
    setDuration(d);
    setStartSec(0);
    setEndSec(Math.min(d, 5));
  };

  const exportGif = async () => {
    const v = videoRef.current;
    if (!v || !videoUrl) return;
    setIsExporting(true);
    setProgressPct(0);
    setStatusNote('Encoding GIF frames locally...');

    try {
      const w = Math.min(targetWidth, v.videoWidth || targetWidth);
      const h = Math.max(2, Math.round(((v.videoHeight || 360) * w) / (v.videoWidth || 640)));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas unavailable');

      const encoder = GIFEncoder();
      const clipDuration = Math.max(0.4, endSec - startSec);
      const totalFrames = Math.max(2, Math.min(120, Math.round(clipDuration * fps)));
      const delayMs = Math.round(1000 / fps);

      v.pause();
      for (let i = 0; i < totalFrames; i++) {
        const t = startSec + (i / totalFrames) * clipDuration;
        v.currentTime = t;
        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            v.removeEventListener('seeked', onSeeked);
            resolve();
          };
          v.addEventListener('seeked', onSeeked);
          setTimeout(resolve, 250);
        });
        ctx.drawImage(v, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);
        const palette = quantize(data, 128);
        const index = applyPalette(data, palette);
        encoder.writeFrame(index, w, h, { palette, delay: delayMs, repeat: 0 });
        setProgressPct(Math.round(((i + 1) / totalFrames) * 100));
      }
      encoder.finish();

      const gifBytes = encoder.bytes();
      const safeBuffer = new Uint8Array(gifBytes.length);
      safeBuffer.set(gifBytes);
      const blob = new Blob([safeBuffer], { type: 'image/gif' });
      const u = URL.createObjectURL(blob);
      urlsRef.current.push(u);
      setOutputUrl(u);
      setOutputType('gif');
      setOutputSize(blob.size);
      setStatusNote(null);
    } catch {
      setStatusNote('Failed to decode frames for GIF export.');
    } finally {
      setIsExporting(false);
    }
  };

  const exportWebm = async () => {
    const v = videoRef.current;
    if (!v || !videoUrl) return;
    setIsExporting(true);
    setProgressPct(0);
    setStatusNote('Compressing WebM segment...');

    try {
      const w = Math.min(targetWidth, v.videoWidth || targetWidth);
      const h = Math.max(2, Math.round(((v.videoHeight || 360) * w) / (v.videoWidth || 640)));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      const stream = canvas.captureStream(fps);
      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm',
        videoBitsPerSecond: 900_000,
      });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      const clipDuration = Math.max(0.4, endSec - startSec);
      v.currentTime = startSec;
      await new Promise<void>((r) => {
        const fn = () => {
          v.removeEventListener('seeked', fn);
          r();
        };
        v.addEventListener('seeked', fn);
      });

      recorder.start();
      v.play();

      const startWall = performance.now();
      await new Promise<void>((resolve) => {
        const pump = () => {
          const elapsed = (performance.now() - startWall) / 1000;
          ctx.drawImage(v, 0, 0, w, h);
          setProgressPct(Math.min(99, Math.round((elapsed / clipDuration) * 100)));
          if (elapsed >= clipDuration || v.currentTime >= endSec || v.ended) {
            v.pause();
            resolve();
          } else {
            requestAnimationFrame(pump);
          }
        };
        requestAnimationFrame(pump);
      });

      recorder.stop();
      await new Promise<void>((r) => {
        recorder.onstop = () => r();
      });

      const blob = new Blob(chunks, { type: 'video/webm' });
      const u = URL.createObjectURL(blob);
      urlsRef.current.push(u);
      setOutputUrl(u);
      setOutputType('webm');
      setOutputSize(blob.size);
      setProgressPct(100);
      setStatusNote(null);
    } catch {
      setStatusNote('WebM encoding failed in this browser.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Screen-Recording &amp; Video-to-GIF / WebM Trimmer
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Trim screen captures and export looping GIFs or compressed WebM clips locally without uploading video files.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={generateDemoRecording}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 whitespace-nowrap min-h-[40px]"
          >
            <Film className="w-3.5 h-3.5" />
            Load Demo Clip
          </button>
          <button
            type="button"
            onClick={recordScreen}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 whitespace-nowrap min-h-[40px]"
          >
            <MonitorPlay className="w-3.5 h-3.5" />
            Record Screen
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap min-h-[40px]"
          >
            <Upload className="w-4 h-4" />
            Upload Video
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) loadVideoBlob(f, f.name);
            }}
          />
        </div>
      </div>

      {statusNote && (
        <div className="text-xs text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-lg px-4 py-2.5">
          {statusNote}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
            Source: <span className="font-medium text-slate-800 dark:text-slate-200">{videoName}</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Trim Start (sec)
              </label>
              <input
                type="number"
                min={0}
                max={Math.max(0, endSec - 0.3)}
                step={0.1}
                disabled={!videoUrl}
                value={startSec}
                onChange={(e) => setStartSec(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Trim End (sec)
              </label>
              <input
                type="number"
                min={startSec + 0.3}
                max={Math.max(startSec + 0.5, duration || 30)}
                step={0.1}
                disabled={!videoUrl}
                value={endSec}
                onChange={(e) => setEndSec(Math.max(startSec + 0.3, Number(e.target.value) || 1))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Output Width
              </label>
              <select
                value={targetWidth}
                onChange={(e) => setTargetWidth(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value={480}>480 px (Compact)</option>
                <option value={640}>640 px (README / Issue)</option>
                <option value={800}>800 px (Social / Blog)</option>
                <option value={1080}>1080 px (HD WebM)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Frame Rate
              </label>
              <select
                value={fps}
                onChange={(e) => setFps(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value={8}>8 FPS (Tiny GIF)</option>
                <option value={10}>10 FPS (Balanced)</option>
                <option value={15}>15 FPS (Smooth GIF)</option>
                <option value={24}>24 FPS (WebM)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              disabled={!videoUrl || isExporting}
              onClick={exportGif}
              className="py-2.5 px-3 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 disabled:opacity-40 whitespace-nowrap"
            >
              {isExporting ? `Encoding ${progressPct}%` : 'Export Looping GIF'}
            </button>
            <button
              type="button"
              disabled={!videoUrl || isExporting}
              onClick={exportWebm}
              className="py-2.5 px-3 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 whitespace-nowrap"
            >
              {isExporting ? `Encoding ${progressPct}%` : 'Export Compressed WebM'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 min-h-[280px] flex flex-col items-center justify-center">
            {videoUrl ? (
              <video
                ref={videoRef}
                src={videoUrl}
                controls
                muted
                playsInline
                onLoadedMetadata={handleLoadedMetadata}
                className="w-full max-h-[340px] rounded-lg bg-slate-950"
              />
            ) : (
              <div className="text-center space-y-3 py-8">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Upload an MP4/WebM recording, capture your screen, or load the interactive demo clip.
                </p>
                <button
                  type="button"
                  onClick={generateDemoRecording}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                >
                  Load 3-Second Demo Clip
                </button>
              </div>
            )}
          </div>

          {outputUrl && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Export Ready ({outputType?.toUpperCase()} · {formatBytes(outputSize)})
                </span>
                <a
                  href={outputUrl}
                  download={`trimmed-clip.${outputType}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download {outputType?.toUpperCase()}
                </a>
              </div>
              {outputType === 'gif' ? (
                <img src={outputUrl} alt="Exported GIF preview" className="max-h-56 rounded border border-slate-200 dark:border-slate-800 mx-auto" />
              ) : (
                <video src={outputUrl} controls loop autoPlay muted className="max-h-56 rounded border border-slate-200 dark:border-slate-800 mx-auto" />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
