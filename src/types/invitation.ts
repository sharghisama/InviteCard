export type BuiltInFontFamilyId =
  | 'B Nazanin'
  | 'Vazirmatn'
  | 'Gulzar'
  | 'Lalezar'
  | 'Amiri'
  | 'Readex Pro'
  | 'Playfair Display';

export type FontFamilyId = BuiltInFontFamilyId | (string & {});

export interface CustomFontEntry {
  id: string;
  family: string;
  label: string;
  fileName: string;
  fontFace: FontFace;
}

export type TextAlignMode = 'right' | 'center' | 'left';
export type TextDirectionMode = 'auto' | 'rtl' | 'ltr';
export type ExportFormat = 'single-pdf' | 'zip-pdfs' | 'zip-jpgs';
export type ExportQuality = 'light' | 'balanced' | 'print';

export interface TextStyleConfig {
  /** Anchor X position as percentage of image width (0..100) */
  x: number;
  /** Anchor Y position as percentage of image height (0..100) */
  y: number;
  fontFamily: FontFamilyId;
  /** Font size scaled to a canonical 1000px image width */
  fontSize: number;
  fontWeight: 400 | 600 | 700;
  color: string;
  textAlign: TextAlignMode;
  /** Maximum width as percentage of image width (20..95) */
  maxWidthPercent: number;
  /** Automatically shrink font size when a name exceeds maxWidthPercent */
  autoFit: boolean;
  shadowEnabled: boolean;
  shadowColor: string;
  shadowBlur: number;
  strokeEnabled: boolean;
  strokeColor: string;
  strokeWidth: number;
  rotation: number;
  prefix: string;
  suffix: string;
  direction: TextDirectionMode;
}

export interface SampleTemplate {
  id: string;
  name: string;
  src: string;
  defaultColor: string;
  defaultFont: FontFamilyId;
  defaultY: number;
}

export interface LoadedImageInfo {
  src: string;
  name: string;
  width: number;
  height: number;
  isCustom: boolean;
  element: HTMLImageElement;
}

export interface ExportProgress {
  current: number;
  total: number;
  stage: 'preparing' | 'rendering' | 'packaging' | 'done';
}

export interface ExportResult {
  fileName: string;
  fileSizeBytes: number;
  pageCount: number;
  format: ExportFormat;
  durationMs: number;
}
