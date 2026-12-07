import { FontFamilyId, SampleTemplate, TextStyleConfig } from '../types/invitation';

export const SAMPLE_TEMPLATES: SampleTemplate[] = [
  {
    id: 'floral-gold',
    name: 'کلاسیک طلایی و برگ زیتون',
    src: '/src/assets/images/template_floral_gold_1796331668995.jpg',
    defaultColor: '#2B3A2F',
    defaultFont: 'Gulzar',
    defaultY: 48,
  },
  {
    id: 'emerald-frame',
    name: 'رسمی زمردی و قاب طلایی',
    src: '/src/assets/images/template_emerald_frame_1796331671337.jpg',
    defaultColor: '#E8D19A',
    defaultFont: 'Amiri',
    defaultY: 50,
  },
];

export const FONT_OPTIONS: { id: FontFamilyId; label: string; sample: string; note: string }[] = [
  { id: 'B Nazanin', label: 'بی نازنین (B Nazanin)', sample: 'نازنین', note: 'کلاسیک و رسمی فارسی' },
  { id: 'Gulzar', label: 'گلزار (نستعلیق)', sample: 'نستعلیق', note: 'مناسب دعوت‌نامه رسمی و عروسی' },
  { id: 'Vazirmatn', label: 'وزیرمتن', sample: 'مدرن', note: 'خوانا، استاندارد و مدرن' },
  { id: 'Amiri', label: 'امیری (نسخ)', sample: 'کلاسیک', note: 'تحریری و اصیل' },
  { id: 'Lalezar', label: 'لاله‌زار', sample: 'نمایشی', note: 'پررنگ برای تیتر و رویداد' },
  { id: 'Readex Pro', label: 'ریدکس', sample: 'هندسی', note: 'پاک و مینیمال' },
  { id: 'Playfair Display', label: 'Playfair Display', sample: 'Serif', note: 'مناسب اسامی لاتین' },
];

export const COLOR_SWATCHES: { hex: string; label: string }[] = [
  { hex: '#1C1917', label: 'ذغالی' },
  { hex: '#2B3A2F', label: 'سبز زیتونی تیره' },
  { hex: '#0F4C5C', label: 'لاجوردی' },
  { hex: '#8A6A2C', label: 'طلایی تیره' },
  { hex: '#E8D19A', label: 'طلایی روشن' },
  { hex: '#7F1D1D', label: 'زرشکی' },
  { hex: '#FFFFFF', label: 'سفید' },
];

export const DEFAULT_TEXT_STYLE: TextStyleConfig = {
  x: 50,
  y: 48,
  fontFamily: 'Gulzar',
  fontSize: 56,
  fontWeight: 400,
  color: '#2B3A2F',
  textAlign: 'center',
  maxWidthPercent: 68,
  autoFit: true,
  shadowEnabled: false,
  shadowColor: 'rgba(15, 23, 42, 0.35)',
  shadowBlur: 6,
  strokeEnabled: false,
  strokeColor: '#FFFFFF',
  strokeWidth: 2,
  rotation: 0,
  prefix: 'میهمان گرامی، ',
  suffix: '',
  direction: 'auto',
};

export const INITIAL_SAMPLE_NAMES = [
  'مهندس علیرضا رضایی و خانواده',
  'دکتر سارا احمدی',
  'استاد محمدحسین کریمی',
  'سرکار خانم مریم موسوی',
  'جناب آقای امیرحسین نوری',
  'خانواده محترم فرهادی',
  'مهندس نگار شریفی',
  'جناب آقای سهراب سپهری‌نژاد',
].join('\n');

export const SAMPLE_100_NAMES_POOL: string[] = [
  'علیرضا رضایی',
  'سارا احمدی',
  'محمدحسین کریمی',
  'مریم موسوی',
  'امیرحسین نوری',
  'نگار شریفی',
  'سهراب فرهادی',
  'زهرا صادقی',
  'مهدی حسینی',
  'فاطمه جعفری',
  'نیما قاسمی',
  'شیدا مرادی',
  'پویا رستمی',
  'لیلا کاظمی',
  'کامران عباسی',
  'هانیه رحیمی',
  'آرش طاهری',
  'پریسا حیدری',
  'سینا بهرامی',
  'الهام اکبری',
  'فرهاد سلیمانی',
  'نازنین محمدی',
  'کیوان یوسفی',
  'سمیرا باقری',
  'رامین خلیلی',
];

export function generateSampleHundredNames(): string {
  const prefixes = ['جناب آقای ', 'سرکار خانم ', 'مهندس ', 'دکتر '];
  const suffixes = ['', ' و خانواده', ' عزیز', ''];
  const list: string[] = [];
  for (let i = 0; i < 100; i++) {
    const base = SAMPLE_100_NAMES_POOL[i % SAMPLE_100_NAMES_POOL.length];
    const prefix = prefixes[i % prefixes.length];
    const suffix = suffixes[Math.floor(i / 25) % suffixes.length];
    const batchNum = i >= 25 ? ` (${toPersianDigits(Math.floor(i / 25) + 1)})` : '';
    list.push(`${prefix}${base}${suffix}${batchNum}`.trim());
  }
  return list.join('\n');
}

export function toPersianDigits(value: string | number): string {
  const persian = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (d) => persian[Number(d)]);
}

export function formatBytesFa(bytes: number): string {
  if (bytes < 1024) return `${toPersianDigits(bytes)} بایت`;
  if (bytes < 1024 * 1024) {
    return `${toPersianDigits((bytes / 1024).toFixed(0))} کیلوبایت`;
  }
  return `${toPersianDigits((bytes / (1024 * 1024)).toFixed(2))} مگابایت`;
}
