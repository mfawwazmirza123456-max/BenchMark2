import React, { useEffect, useState } from 'react';
import {
  Activity,
  AppWindow,
  Bot,
  Braces,
  Building2,
  Calculator,
  Captions,
  Clock,
  Coins,
  Cpu,
  Crop,
  Droplets,
  Dumbbell,
  Eraser,
  FileCode2,
  FileSpreadsheet,
  Film,
  Flame,
  Globe,
  Hammer,
  ImageDown,
  Landmark,
  Layers,
  LayoutGrid,
  Menu,
  Moon,
  Palette,
  QrCode,
  Receipt,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Timer,
  Type,
  Wallet,
  X,
} from 'lucide-react';
import { DirectoryOverview } from './components/DirectoryOverview';
import { AiTextCleaner } from './components/ai/AiTextCleaner';
import { JsonSchemaBuilder } from './components/ai/JsonSchemaBuilder';
import { LlmsRobotsGenerator } from './components/ai/LlmsRobotsGenerator';
import { TokenCalculator } from './components/ai/TokenCalculator';
import { AspectDpiResizer } from './components/creator/AspectDpiResizer';
import { ImageCompressor } from './components/creator/ImageCompressor';
import { QrGenerator } from './components/creator/QrGenerator';
import { SocialCounters } from './components/creator/SocialCounters';
import { WatermarkPaletteTool } from './components/creator/WatermarkPaletteTool';
import { FaviconBundleGen } from './components/design/FaviconBundleGen';
import { GlassGradientGen } from './components/design/GlassGradientGen';
import { OgPreviewer } from './components/design/OgPreviewer';
import { ScreenshotBeautifier } from './components/design/ScreenshotBeautifier';
import { FreelanceRateCalculator } from './components/finance/FreelanceRateCalculator';
import { InvoiceGenerator } from './components/finance/InvoiceGenerator';
import { SaasBurnAudit } from './components/finance/SaasBurnAudit';
import { TimezoneOverlapFinder } from './components/finance/TimezoneOverlapFinder';
import { HydrationTracker } from './components/fitness/HydrationTracker';
import { MacroSplitter } from './components/fitness/MacroSplitter';
import { OneRepMaxEstimator } from './components/fitness/OneRepMaxEstimator';
import { PaceSplitCalculator } from './components/fitness/PaceSplitCalculator';
import { TdeeBmrCalculator } from './components/fitness/TdeeBmrCalculator';
import { DocumentRedactor } from './components/privacy/DocumentRedactor';
import { ExifScrubber } from './components/privacy/ExifScrubber';
import { SubtitleSync } from './components/privacy/SubtitleSync';
import { VideoTrimmer } from './components/privacy/VideoTrimmer';
import { MortgageAmortization } from './components/realestate/MortgageAmortization';
import { RenovationBudgeter } from './components/realestate/RenovationBudgeter';
import { RentalYieldCalculator } from './components/realestate/RentalYieldCalculator';
import { StampDutyEstimator } from './components/realestate/StampDutyEstimator';
import { SUITE_LABELS, SUITE_ORDER, SuiteId, TOOLS_CATALOG, ToolId } from './types/tools';

const TOOL_ICONS: Record<Exclude<ToolId, 'overview'>, React.ComponentType<{ className?: string }>> = {
  // 1. AI & LLM
  'token-calculator': Coins,
  'ai-text-cleaner': Eraser,
  'json-schema-builder': Braces,
  'llms-robots-generator': FileCode2,
  // 2. Privacy & Media
  'exif-scrubber': ShieldCheck,
  'document-redactor': ShieldAlert,
  'video-trimmer': Film,
  'subtitle-sync': Captions,
  // 3. Modern Design
  'screenshot-beautifier': AppWindow,
  'og-previewer': Share2,
  'glass-gradient-gen': Layers,
  'favicon-bundle': Sparkles,
  // 4. Remote Finance
  'freelance-rate': Globe,
  'timezone-overlap': Clock,
  'saas-burn-audit': Wallet,
  'invoice-generator': Receipt,
  // 5. Image & Social
  'image-compressor': ImageDown,
  'aspect-dpi-resizer': Crop,
  'watermark-palette': Palette,
  'social-counters': Type,
  'qr-generator': QrCode,
  // 6. Fitness & Health
  'tdee-bmr': Flame,
  'macro-splitter': Activity,
  'one-rep-max': Dumbbell,
  'pace-splits': Timer,
  'hydration-tracker': Droplets,
  // 7. Real Estate
  'rental-yield': Building2,
  'stamp-duty': Landmark,
  'mortgage-amortization': FileSpreadsheet,
  'renovation-budget': Hammer,
};

const SUITE_ICONS: Record<SuiteId, React.ComponentType<{ className?: string }>> = {
  'ai-llm': Bot,
  'privacy-media': ShieldCheck,
  'design-utils': Cpu,
  'remote-finance': Globe,
  creator: Crop,
  fitness: Activity,
  'real-estate': Calculator,
};

export default function App() {
  const [activeTool, setActiveTool] = useState<ToolId>('overview');
  const [suiteFilter, setSuiteFilter] = useState<SuiteId | 'all'>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('benchwork_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('benchwork_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage error
    }
  }, [isDark]);

  const handleSelectTool = (tool: ToolId) => {
    setActiveTool(tool);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavCategory = (suite: SuiteId | 'all') => {
    setSuiteFilter(suite);
    setActiveTool('overview');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderTool = () => {
    switch (activeTool) {
      case 'token-calculator':
        return <TokenCalculator />;
      case 'ai-text-cleaner':
        return <AiTextCleaner />;
      case 'json-schema-builder':
        return <JsonSchemaBuilder />;
      case 'llms-robots-generator':
        return <LlmsRobotsGenerator />;
      case 'exif-scrubber':
        return <ExifScrubber />;
      case 'document-redactor':
        return <DocumentRedactor />;
      case 'video-trimmer':
        return <VideoTrimmer />;
      case 'subtitle-sync':
        return <SubtitleSync />;
      case 'screenshot-beautifier':
        return <ScreenshotBeautifier />;
      case 'og-previewer':
        return <OgPreviewer />;
      case 'glass-gradient-gen':
        return <GlassGradientGen />;
      case 'favicon-bundle':
        return <FaviconBundleGen />;
      case 'freelance-rate':
        return <FreelanceRateCalculator />;
      case 'timezone-overlap':
        return <TimezoneOverlapFinder />;
      case 'saas-burn-audit':
        return <SaasBurnAudit />;
      case 'invoice-generator':
        return <InvoiceGenerator />;
      case 'image-compressor':
        return <ImageCompressor />;
      case 'aspect-dpi-resizer':
        return <AspectDpiResizer />;
      case 'watermark-palette':
        return <WatermarkPaletteTool />;
      case 'social-counters':
        return <SocialCounters />;
      case 'qr-generator':
        return <QrGenerator />;
      case 'tdee-bmr':
        return <TdeeBmrCalculator />;
      case 'macro-splitter':
        return <MacroSplitter />;
      case 'one-rep-max':
        return <OneRepMaxEstimator />;
      case 'pace-splits':
        return <PaceSplitCalculator />;
      case 'hydration-tracker':
        return <HydrationTracker />;
      case 'rental-yield':
        return <RentalYieldCalculator />;
      case 'stamp-duty':
        return <StampDutyEstimator />;
      case 'mortgage-amortization':
        return <MortgageAmortization />;
      case 'renovation-budget':
        return <RenovationBudgeter />;
      case 'overview':
      default:
        return (
          <DirectoryOverview
            activeSuiteFilter={suiteFilter}
            onSelectSuiteFilter={setSuiteFilter}
            onSelectTool={handleSelectTool}
          />
        );
    }
  };

  const currentToolMeta =
    activeTool === 'overview' ? null : TOOLS_CATALOG.find((t) => t.id === activeTool);

  const sidebarContent = (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => handleNavCategory('all')}
        className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
          activeTool === 'overview'
            ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
        }`}
      >
        <LayoutGrid className="w-4 h-4 shrink-0" />
        All Utilities ({TOOLS_CATALOG.length})
      </button>

      {SUITE_ORDER.map((suiteId) => {
        const SuiteIcon = SUITE_ICONS[suiteId];
        const tools = TOOLS_CATALOG.filter((t) => t.suite === suiteId);
        return (
          <div key={suiteId} className="space-y-1">
            <div className="px-3 py-1 flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <SuiteIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{SUITE_LABELS[suiteId].navLabel}</span>
            </div>
            <div className="space-y-0.5">
              {tools.map((tool) => {
                const Icon = TOOL_ICONS[tool.id];
                const isActive = activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => handleSelectTool(tool.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-sm rounded-lg transition-colors text-left ${
                      isActive
                        ? 'bg-blue-50 font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0 text-slate-400" />
                    <span className="truncate">{tool.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle tool directory menu"
            className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => handleNavCategory('all')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
          >
            Benchwork
          </button>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => handleNavCategory('all')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:underline underline-offset-4 ${
              activeTool === 'overview' && suiteFilter === 'all'
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            All Tools
          </button>
          <button
            type="button"
            onClick={() => handleNavCategory('ai-llm')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:underline underline-offset-4 ${
              (activeTool === 'overview' && suiteFilter === 'ai-llm') || currentToolMeta?.suite === 'ai-llm'
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            AI &amp; LLM
          </button>
          <button
            type="button"
            onClick={() => handleNavCategory('privacy-media')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:underline underline-offset-4 ${
              (activeTool === 'overview' && suiteFilter === 'privacy-media') || currentToolMeta?.suite === 'privacy-media'
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Privacy &amp; Media
          </button>
          <button
            type="button"
            onClick={() => handleNavCategory('design-utils')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:underline underline-offset-4 ${
              (activeTool === 'overview' && suiteFilter === 'design-utils') || currentToolMeta?.suite === 'design-utils'
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Design
          </button>
          <button
            type="button"
            onClick={() => handleNavCategory('remote-finance')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:underline underline-offset-4 ${
              (activeTool === 'overview' && suiteFilter === 'remote-finance') || currentToolMeta?.suite === 'remote-finance'
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Remote Finance
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setIsDark(!isDark)}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 min-h-[36px]"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {isDark ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 top-14 z-40 bg-slate-950/40 backdrop-blur-xs">
          <aside className="w-72 h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 overflow-y-auto">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Workspace Shell */}
      <div className="flex-1 flex max-w-[1440px] w-full mx-auto">
        <aside className="hidden lg:block w-[264px] shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 p-4">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-1">
            {sidebarContent}
          </div>
        </aside>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          {currentToolMeta && (
            <div className="no-print mb-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={() => handleNavCategory('all')}
                className="hover:text-slate-900 dark:hover:text-slate-200"
              >
                All Utilities
              </button>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() => handleNavCategory(currentToolMeta.suite)}
                className="hover:text-slate-900 dark:hover:text-slate-200"
              >
                {SUITE_LABELS[currentToolMeta.suite].title}
              </button>
              <span aria-hidden="true">/</span>
              <span className="text-slate-800 dark:text-slate-200 font-medium">
                {currentToolMeta.name}
              </span>
            </div>
          )}

          {renderTool()}
        </main>
      </div>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-4">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Benchwork · Local-first browser utility suite (30 tools)</span>
          <span>All file processing and financial calculations execute offline in your browser.</span>
        </div>
      </footer>
    </div>
  );
}
