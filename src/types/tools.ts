export type SuiteId =
  | 'ai-llm'
  | 'privacy-media'
  | 'design-utils'
  | 'remote-finance'
  | 'creator'
  | 'fitness'
  | 'real-estate';

export type ToolId =
  | 'overview'
  // 1. AI & LLM Workflow Utilities
  | 'token-calculator'
  | 'ai-text-cleaner'
  | 'json-schema-builder'
  | 'llms-robots-generator'
  // 2. Privacy-First, Local-Only File & Media Tools
  | 'exif-scrubber'
  | 'document-redactor'
  | 'video-trimmer'
  | 'subtitle-sync'
  // 3. Modern Creator & Micro-SaaS Design Utilities
  | 'screenshot-beautifier'
  | 'og-previewer'
  | 'glass-gradient-gen'
  | 'favicon-bundle'
  // 4. Remote Work, Freelance & Global Finance Utilities
  | 'freelance-rate'
  | 'timezone-overlap'
  | 'saas-burn-audit'
  | 'invoice-generator'
  // Existing Suites (Creator, Fitness, Real Estate)
  | 'image-compressor'
  | 'aspect-dpi-resizer'
  | 'watermark-palette'
  | 'social-counters'
  | 'qr-generator'
  | 'tdee-bmr'
  | 'macro-splitter'
  | 'one-rep-max'
  | 'pace-splits'
  | 'hydration-tracker'
  | 'rental-yield'
  | 'stamp-duty'
  | 'mortgage-amortization'
  | 'renovation-budget';

export interface ToolMeta {
  id: Exclude<ToolId, 'overview'>;
  suite: SuiteId;
  name: string;
  shortDesc: string;
  capabilitySummary: string;
}

export interface SampleImageAsset {
  id: string;
  label: string;
  src: string;
  dimensions: string;
}

export const SAMPLE_IMAGES: SampleImageAsset[] = [
  {
    id: 'pavilion',
    label: 'Coastal Pavilion',
    src: '/src/assets/images/sample_architecture_studio_1796382270131.jpg',
    dimensions: '16:9',
  },
  {
    id: 'botanical',
    label: 'Ceramic & Eucalyptus',
    src: '/src/assets/images/sample_product_botanical_1796382269983.jpg',
    dimensions: '4:3',
  },
  {
    id: 'track',
    label: 'Sunrise Running Track',
    src: '/src/assets/images/sample_runner_track_1796382269112.jpg',
    dimensions: '16:9',
  },
];

export const SUITE_ORDER: SuiteId[] = [
  'ai-llm',
  'privacy-media',
  'design-utils',
  'remote-finance',
  'creator',
  'fitness',
  'real-estate',
];

export const SUITE_LABELS: Record<SuiteId, { title: string; navLabel: string; subtitle: string }> = {
  'ai-llm': {
    title: 'AI & LLM Workflow Utilities',
    navLabel: 'AI & LLM',
    subtitle: 'Browser-local token counting, chatbot text cleanup, structured JSON schemas, and crawler specification generators.',
  },
  'privacy-media': {
    title: 'Privacy-First, Local File & Media',
    navLabel: 'Privacy & Media',
    subtitle: 'Offline EXIF scrubbing, permanent canvas redaction, video-to-GIF/WebM trimming, and subtitle timestamp syncing.',
  },
  'design-utils': {
    title: 'Modern Creator & Micro-SaaS Design',
    navLabel: 'Design Tools',
    subtitle: 'One-click screenshot framing, Open Graph card previews, glassmorphism CSS/Tailwind builders, and favicon ZIP bundles.',
  },
  'remote-finance': {
    title: 'Remote Work, Freelance & Global Finance',
    navLabel: 'Remote Finance',
    subtitle: 'Cross-border take-home math, multi-city timezone overlap grids, SaaS burn-rate audits, and printable PDF invoices.',
  },
  creator: {
    title: 'Image & Social Media Utilities',
    navLabel: 'Image & Social',
    subtitle: 'Browser-native image compression, print DPI & aspect cropping, palette extraction, social limits, and QR export.',
  },
  fitness: {
    title: 'Fitness, Nutrition & Health',
    navLabel: 'Fitness & Health',
    subtitle: 'Evidence-based energy expenditure, macro splits, strength load percentages, race splits, and daily hydration logging.',
  },
  'real-estate': {
    title: 'Real Estate & Property',
    navLabel: 'Real Estate',
    subtitle: 'Multi-currency yield & cap-rate analysis, regional stamp duty brackets, amortization schedules, and renovation budgets.',
  },
};

export const TOOLS_CATALOG: ToolMeta[] = [
  // 1. AI & LLM
  {
    id: 'token-calculator',
    suite: 'ai-llm',
    name: 'Token & Context Calculator',
    shortDesc: 'Estimate exact BPE token counts, context window share, and API costs across GPT, Claude, Gemini & Llama',
    capabilitySummary: 'Document upload · Multi-model pricing · Output multiplier',
  },
  {
    id: 'ai-text-cleaner',
    suite: 'ai-llm',
    name: 'AI Text Cleaner & Docs Formatter',
    shortDesc: 'Strip zero-width characters, weird bullets, and broken tables for clean pasting into Word, Notion, or email',
    capabilitySummary: 'Unicode stripper · Rich HTML copy · Markdown normalizer',
  },
  {
    id: 'json-schema-builder',
    suite: 'ai-llm',
    name: 'JSON Schema Builder',
    shortDesc: 'Visually design strict JSON Schemas and sample payloads for structured outputs and function calling',
    capabilitySummary: 'Draft 2020-12 · Nested arrays & enums · Import from JSON',
  },
  {
    id: 'llms-robots-generator',
    suite: 'ai-llm',
    name: 'llms.txt & Robots.txt Builder',
    shortDesc: 'Generate compliant llms.txt documentation indexes and AI-crawler-aware robots.txt rules',
    capabilitySummary: 'AI agent directives · Bot presets · Instant file download',
  },
  // 2. Privacy-First, Local-Only
  {
    id: 'exif-scrubber',
    suite: 'privacy-media',
    name: 'EXIF & Metadata Scrubber',
    shortDesc: 'Inspect and strip GPS coordinates, camera serials, and timestamps locally before sharing photos',
    capabilitySummary: '100% offline · Binary APP1/XMP inspection · Clean image export',
  },
  {
    id: 'document-redactor',
    suite: 'privacy-media',
    name: 'Document Redaction & Watermark',
    shortDesc: 'Permanently black out or pixelate sensitive IDs and contract details locally with optional watermarks',
    capabilitySummary: 'Canvas pixel overwrite · Undoable strokes · Confidential stamp',
  },
  {
    id: 'video-trimmer',
    suite: 'privacy-media',
    name: 'Video-to-GIF / WebM Trimmer',
    shortDesc: 'Trim screen recordings or video clips and export lightweight looping GIFs or compressed WebM locally',
    capabilitySummary: 'Screen capture or file · Start/end trim · GIF & WebM export',
  },
  {
    id: 'subtitle-sync',
    suite: 'privacy-media',
    name: 'Subtitle (.srt / .vtt) Sync & Cleaner',
    shortDesc: 'Shift subtitle timestamps by milliseconds, convert SRT/VTT, or merge captions into clean articles',
    capabilitySummary: 'Millisecond offset · Format converter · Transcript cleaner',
  },
  // 3. Modern Creator & Micro-SaaS Design
  {
    id: 'screenshot-beautifier',
    suite: 'design-utils',
    name: 'Screenshot Beautifier & Framer',
    shortDesc: 'Frame plain screenshots over curated gradients with browser chrome, shadows, and social aspect padding',
    capabilitySummary: 'macOS & dark frames · Custom padding · High-res PNG export',
  },
  {
    id: 'og-previewer',
    suite: 'design-utils',
    name: 'Open Graph & Social Card Previewer',
    shortDesc: 'Preview how links render on X, LinkedIn, Discord, WhatsApp, and iMessage and copy meta tags',
    capabilitySummary: '5 platform mockups · Truncation check · Copy HTML meta tags',
  },
  {
    id: 'glass-gradient-gen',
    suite: 'design-utils',
    name: 'Glassmorphism & Mesh CSS Studio',
    shortDesc: 'Tune blur, opacity, border tint, and multi-stop gradients with copy-paste Tailwind and CSS output',
    capabilitySummary: 'Live backdrop preview · Tailwind classes · Vanilla CSS output',
  },
  {
    id: 'favicon-bundle',
    suite: 'design-utils',
    name: 'Favicon & App Icon ZIP Bundle',
    shortDesc: 'Turn one SVG, PNG, or monogram into favicon.ico, Apple Touch, Android icons, and manifest in one ZIP',
    capabilitySummary: 'Multi-size ICO · Webmanifest JSON · Instant ZIP download',
  },
  // 4. Remote Work, Freelance & Global Finance
  {
    id: 'freelance-rate',
    suite: 'remote-finance',
    name: 'Cross-Border Freelance Calculator',
    shortDesc: 'Calculate net take-home after platform fees, FX conversion spreads, business expenses, and tax brackets',
    capabilitySummary: 'Upwork/Stripe/PayPal fees · Dual-currency · Hourly & annual net',
  },
  {
    id: 'timezone-overlap',
    suite: 'remote-finance',
    name: 'Meeting Timezone Overlap Finder',
    shortDesc: 'Visual 24-hour overlap grid across 3–5 global cities with DST-aware IANA timezones and time copy',
    capabilitySummary: 'Up to 5 cities · Humane hours highlight · Copy meeting slots',
  },
  {
    id: 'saas-burn-audit',
    suite: 'remote-finance',
    name: 'SaaS Burn-Rate & Break-Even Audit',
    shortDesc: 'Audit monthly/annual subscriptions for true annualized burn and compute break-even subscriber targets',
    capabilitySummary: 'Local save · Annualized view · ARPU break-even math',
  },
  {
    id: 'invoice-generator',
    suite: 'remote-finance',
    name: 'Invoice & Receipt PDF Maker',
    shortDesc: 'Create clean multi-currency invoices with tax/VAT toggles, browser auto-save, and instant PDF print',
    capabilitySummary: 'No signup · Tax & discount math · Clean print-to-PDF',
  },
  // 5. Image & Social Media
  {
    id: 'image-compressor',
    suite: 'creator',
    name: 'Image Compressor',
    shortDesc: 'Client-side WebP, JPEG, and PNG optimization with live byte savings',
    capabilitySummary: 'Local Canvas processing · Quality & max-width controls · Instant download',
  },
  {
    id: 'aspect-dpi-resizer',
    suite: 'creator',
    name: 'Aspect & DPI Resizer',
    shortDesc: 'Print DPI dimensions, social aspect presets, and visual image cropping',
    capabilitySummary: 'Inches/cm ↔ Pixels · 72–600 DPI · Live crop & export',
  },
  {
    id: 'watermark-palette',
    suite: 'creator',
    name: 'Watermark & Palette',
    shortDesc: 'Extract dominant color swatches with WCAG contrast or apply text watermarks',
    capabilitySummary: 'HEX/RGB/HSL swatches · Contrast ratios · Corner or tiled watermarks',
  },
  {
    id: 'social-counters',
    suite: 'creator',
    name: 'Social & SEO Counters',
    shortDesc: 'Character limits, fold-truncation previews, hashtags, and reading time',
    capabilitySummary: 'X, Instagram, LinkedIn, YouTube, TikTok, SERP · Whitespace cleaner',
  },
  {
    id: 'qr-generator',
    suite: 'creator',
    name: 'QR Code Generator',
    shortDesc: 'Vector SVG and PNG QR codes for URLs, Wi-Fi, email, and contacts',
    capabilitySummary: 'Error correction L–H · Contrast check · SVG & PNG export',
  },
  // 6. Fitness & Health
  {
    id: 'tdee-bmr',
    suite: 'fitness',
    name: 'TDEE & BMR Calculator',
    shortDesc: 'Mifflin-St Jeor and Katch-McArdle daily energy expenditure estimates',
    capabilitySummary: 'Metric & Imperial · Activity multipliers · Goal calorie targets',
  },
  {
    id: 'macro-splitter',
    suite: 'fitness',
    name: 'Macro Splitter',
    shortDesc: 'Calorie-to-gram protein, carbohydrate, and fat targets per day and meal',
    capabilitySummary: 'Preset & custom splits · Protein g/kg check · Meal breakdown',
  },
  {
    id: 'one-rep-max',
    suite: 'fitness',
    name: 'One-Rep Max Estimator',
    shortDesc: 'Epley, Brzycki, and Lombardi 1RM estimates with training load zones',
    capabilitySummary: '1–15 rep input · 50%–95% load table · lb & kg support',
  },
  {
    id: 'pace-splits',
    suite: 'fitness',
    name: 'Pace & Split Calculator',
    shortDesc: 'Solve race pace, finish time, or distance with km and mile splits',
    capabilitySummary: '5K to Marathon · min/km & min/mi · Checkpoint split table',
  },
  {
    id: 'hydration-tracker',
    suite: 'fitness',
    name: 'Hydration Tracker',
    shortDesc: 'Daily fluid intake target estimator and local 7-day hydration log',
    capabilitySummary: 'Weight & activity adjusted · Quick-log presets · Saved locally',
  },
  // 7. Real Estate
  {
    id: 'rental-yield',
    suite: 'real-estate',
    name: 'Rental Yield & Cap Rate',
    shortDesc: 'Gross yield, net yield, cap rate, NOI, and cash-on-cash return ledger',
    capabilitySummary: '7 currencies · Vacancy & OpEx · Optional financing view',
  },
  {
    id: 'stamp-duty',
    suite: 'real-estate',
    name: 'Stamp Duty & Closing',
    shortDesc: 'Tiered transfer tax and buyer closing cost breakdowns across regions',
    capabilitySummary: 'UK, Australia, Canada, Singapore, USA · Bracket-by-bracket math',
  },
  {
    id: 'mortgage-amortization',
    suite: 'real-estate',
    name: 'Mortgage Amortization',
    shortDesc: 'Monthly payment breakdown, extra-payment savings, and full schedule',
    capabilitySummary: 'Annual & monthly ledger · Interest savings · CSV export',
  },
  {
    id: 'renovation-budget',
    suite: 'real-estate',
    name: 'Renovation Budgeter',
    shortDesc: 'Room-by-room cost planner with contingency reserve and actual tracking',
    capabilitySummary: 'Category variance · Cost per sq ft/m² · Local save & CSV export',
  },
];
