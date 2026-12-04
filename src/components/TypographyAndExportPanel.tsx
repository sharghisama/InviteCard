import { useRef } from 'react';
import { AlignCenter, AlignLeft, AlignRight, RotateCcw, Trash2, Upload } from 'lucide-react';
import { COLOR_SWATCHES, FONT_OPTIONS, formatBytesFa, toPersianDigits } from '../data/presets';
import {
  CustomFontEntry,
  ExportFormat,
  ExportQuality,
  FontFamilyId,
  TextAlignMode,
  TextStyleConfig,
} from '../types/invitation';
import { estimateExportSizeBytes } from '../utils/pdfExporter';

interface TypographyAndExportPanelProps {
  style: TextStyleConfig;
  onChangeStyle: (patch: Partial<TextStyleConfig>) => void;
  onToggleMaxWidthPreview: (visible: boolean) => void;
  customFonts: CustomFontEntry[];
  onUploadFontFiles: (files: FileList) => Promise<void>;
  onRemoveCustomFont: (id: string) => void;
  fontUploadError: string | null;
  exportFormat: ExportFormat;
  onChangeExportFormat: (format: ExportFormat) => void;
  exportQuality: ExportQuality;
  onChangeExportQuality: (quality: ExportQuality) => void;
  namesCount: number;
  isExporting: boolean;
  onStartExport: () => void;
}

export function TypographyAndExportPanel({
  style,
  onChangeStyle,
  onToggleMaxWidthPreview,
  customFonts,
  onUploadFontFiles,
  onRemoveCustomFont,
  fontUploadError,
  exportFormat,
  onChangeExportFormat,
  exportQuality,
  onChangeExportQuality,
  namesCount,
  isExporting,
  onStartExport,
}: TypographyAndExportPanelProps) {
  const fontInputRef = useRef<HTMLInputElement>(null);
  const estimatedBytes = estimateExportSizeBytes(namesCount, exportFormat, exportQuality);
  const weightDisabled = style.fontFamily === 'Gulzar' || style.fontFamily === 'Lalezar';

  return (
    <aside className="w-full lg:w-[315px] xl:w-[330px] bg-white lg:border-r border-slate-200 flex flex-col shrink-0 lg:h-full lg:overflow-y-auto">
      {/* Section 3: Typography & Position */}
      <div className="p-5 border-b border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">۳. تنظیمات متن روی کارت</h2>
          <button
            type="button"
            onClick={() =>
              onChangeStyle({
                x: 50,
                y: 50,
                rotation: 0,
                fontSize: 56,
                maxWidthPercent: 68,
              })
            }
            title="بازنشانی چیدمان"
            className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>بازنشانی</span>
          </button>
        </div>

        {/* Font family + Custom font upload */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="font-family-select" className="text-xs font-medium text-slate-700">
              قلم (فونت)
            </label>
            <button
              type="button"
              onClick={() => fontInputRef.current?.click()}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F4C5C] hover:text-[#0B3945] cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3 h-3" />
              <span>آپلود فونت دلخواه</span>
            </button>
          </div>

          <input
            ref={fontInputRef}
            type="file"
            accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                void onUploadFontFiles(e.target.files);
              }
              e.target.value = '';
            }}
          />

          <select
            id="font-family-select"
            value={style.fontFamily}
            onChange={(e) => onChangeStyle({ fontFamily: e.target.value as FontFamilyId })}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-[#0F4C5C] focus:ring-1 focus:ring-[#0F4C5C] cursor-pointer"
          >
            {customFonts.length > 0 && (
              <optgroup label="فونت‌های آپلودشده شما">
                {customFonts.map((font) => (
                  <option key={font.id} value={font.family}>
                    {font.label} (دلخواه)
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="فونت‌های آماده">
              {FONT_OPTIONS.map((font) => (
                <option key={font.id} value={font.id}>
                  {font.label} — {font.note}
                </option>
              ))}
            </optgroup>
          </select>

          <p className="mt-1.5 text-[11px] text-slate-400">
            فرمت‌های مجاز: TTF، OTF، WOFF و WOFF2
          </p>

          {fontUploadError && (
            <p className="mt-1.5 text-[11px] text-red-600 leading-relaxed">{fontUploadError}</p>
          )}

          {customFonts.length > 0 && (
            <div className="mt-2 pt-2 border-t border-slate-100 space-y-1">
              {customFonts.map((font) => {
                const isSelected = style.fontFamily === font.family;
                return (
                  <div
                    key={font.id}
                    className="flex items-center justify-between gap-2 text-[11px] py-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => onChangeStyle({ fontFamily: font.family })}
                      className={`truncate text-right cursor-pointer transition-colors ${
                        isSelected
                          ? 'text-[#0F4C5C] font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {font.label}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveCustomFont(font.id)}
                      title={`حذف فونت ${font.label}`}
                      aria-label={`حذف فونت ${font.label}`}
                      className="p-0.5 text-slate-400 hover:text-red-600 transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Font size slider */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <label htmlFor="font-size-slider" className="font-medium text-slate-700">
              اندازه قلم
            </label>
            <span className="font-mono-num text-slate-600">{toPersianDigits(style.fontSize)}</span>
          </div>
          <input
            id="font-size-slider"
            type="range"
            min={20}
            max={130}
            step={1}
            value={style.fontSize}
            onChange={(e) => onChangeStyle({ fontSize: Number(e.target.value) })}
            className="w-full studio-slider"
          />
        </div>

        {/* Alignment & Font Weight */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">تراز متن</span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md">
              {(
                [
                  { id: 'right', icon: AlignRight, label: 'راست‌چین' },
                  { id: 'center', icon: AlignCenter, label: 'وسط‌چین' },
                  { id: 'left', icon: AlignLeft, label: 'چپ‌چین' },
                ] as { id: TextAlignMode; icon: typeof AlignRight; label: string }[]
              ).map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-label={label}
                  title={label}
                  onClick={() => onChangeStyle({ textAlign: id })}
                  className={`py-1.5 rounded flex items-center justify-center transition-colors cursor-pointer ${
                    style.textAlign === id
                      ? 'bg-white text-[#0F4C5C] shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">ضخامت قلم</span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md text-[11px]">
              {([400, 600, 700] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  disabled={weightDisabled}
                  onClick={() => onChangeStyle({ fontWeight: w })}
                  className={`py-1.5 rounded font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    (weightDisabled ? w === 400 : style.fontWeight === w)
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {w === 400 ? 'عادی' : w === 600 ? 'متوسط' : 'ضخیم'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Color Swatches + Custom Color Picker */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium text-slate-700">رنگ متن</span>
            <span className="text-[11px] font-mono-num text-slate-500 uppercase" dir="ltr">
              {style.color}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {COLOR_SWATCHES.map((swatch) => {
              const active = style.color.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  title={swatch.label}
                  aria-label={`رنگ ${swatch.label}`}
                  onClick={() => onChangeStyle({ color: swatch.hex })}
                  style={{ backgroundColor: swatch.hex }}
                  className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                    active
                      ? 'ring-2 ring-offset-2 ring-[#0F4C5C] border-slate-300 scale-105'
                      : 'border-slate-300 hover:scale-105'
                  }`}
                />
              );
            })}
            <label
              title="انتخاب رنگ دلخواه"
              className="w-6 h-6 rounded-full border border-dashed border-slate-400 flex items-center justify-center text-[10px] text-slate-600 cursor-pointer overflow-hidden relative hover:border-slate-600"
            >
              <span>+</span>
              <input
                type="color"
                value={style.color}
                onChange={(e) => onChangeStyle({ color: e.target.value })}
                className="opacity-0 absolute inset-0 cursor-pointer"
                aria-label="رنگ دلخواه متن"
              />
            </label>
          </div>
        </div>

        {/* Auto-fit max width control */}
        <div className="pt-2 border-t border-slate-100 space-y-2.5">
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="text-xs font-medium text-slate-700">تطبیق خودکار اسامی طولانی</span>
            <input
              type="checkbox"
              checked={style.autoFit}
              onChange={(e) => onChangeStyle({ autoFit: e.target.checked })}
              className="w-4 h-4 accent-[#0F4C5C] rounded cursor-pointer"
            />
          </label>

          {style.autoFit && (
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                <span>حداکثر عرض کادر متن</span>
                <span className="font-mono-num">{toPersianDigits(style.maxWidthPercent)}٪</span>
              </div>
              <input
                type="range"
                min={25}
                max={94}
                step={1}
                value={style.maxWidthPercent}
                onPointerDown={() => onToggleMaxWidthPreview(true)}
                onPointerUp={() => onToggleMaxWidthPreview(false)}
                onBlur={() => onToggleMaxWidthPreview(false)}
                onChange={(e) => onChangeStyle({ maxWidthPercent: Number(e.target.value) })}
                className="w-full studio-slider"
              />
            </div>
          )}
        </div>

        {/* Coordinates & Rotation */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
          <div>
            <label htmlFor="pos-x" className="block text-[11px] text-slate-500 mb-1">
              افقی (٪)
            </label>
            <input
              id="pos-x"
              type="number"
              min={0}
              max={100}
              step={0.5}
              value={style.x}
              onChange={(e) =>
                onChangeStyle({ x: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })
              }
              className="w-full px-2 py-1 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded text-slate-900 focus:bg-white focus:outline-none focus:border-[#0F4C5C]"
              dir="ltr"
            />
          </div>
          <div>
            <label htmlFor="pos-y" className="block text-[11px] text-slate-500 mb-1">
              عمودی (٪)
            </label>
            <input
              id="pos-y"
              type="number"
              min={0}
              max={100}
              step={0.5}
              value={style.y}
              onChange={(e) =>
                onChangeStyle({ y: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })
              }
              className="w-full px-2 py-1 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded text-slate-900 focus:bg-white focus:outline-none focus:border-[#0F4C5C]"
              dir="ltr"
            />
          </div>
          <div>
            <label htmlFor="rot-deg" className="block text-[11px] text-slate-500 mb-1">
              چرخش (°)
            </label>
            <input
              id="rot-deg"
              type="number"
              min={-45}
              max={45}
              step={1}
              value={style.rotation}
              onChange={(e) =>
                onChangeStyle({
                  rotation: Math.max(-45, Math.min(45, Number(e.target.value) || 0)),
                })
              }
              className="w-full px-2 py-1 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded text-slate-900 focus:bg-white focus:outline-none focus:border-[#0F4C5C]"
              dir="ltr"
            />
          </div>
        </div>

        {/* Optional Shadow & Stroke toggles */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-4 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700">
            <input
              type="checkbox"
              checked={style.shadowEnabled}
              onChange={(e) => onChangeStyle({ shadowEnabled: e.target.checked })}
              className="w-3.5 h-3.5 accent-[#0F4C5C] rounded cursor-pointer"
            />
            <span>سایه نرم متن</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700">
            <input
              type="checkbox"
              checked={style.strokeEnabled}
              onChange={(e) => onChangeStyle({ strokeEnabled: e.target.checked })}
              className="w-3.5 h-3.5 accent-[#0F4C5C] rounded cursor-pointer"
            />
            <span>دورخط خوانایی</span>
          </label>
        </div>
      </div>

      {/* Section 4: Lightweight Output Configuration */}
      <div className="p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">۴. تنظیمات خروجی سبک</h2>

        {/* Export format selector */}
        <div className="space-y-1.5">
          {(
            [
              {
                id: 'single-pdf',
                title: 'یک فایل PDF یکپارچه و فوق‌سبک',
                desc: 'تصویر پایه فقط یک‌بار ذخیره می‌شود؛ عالی برای ۱۰۰+ نام',
              },
              {
                id: 'zip-pdfs',
                title: 'فایل‌های PDF جداگانه (در یک ZIP)',
                desc: 'یک PDF مجزا با نام هر فرد برای ارسال تکی',
              },
              {
                id: 'zip-jpgs',
                title: 'تصاویر JPG جداگانه (در یک ZIP)',
                desc: 'مناسب ارسال مستقیم در تلگرام و واتساپ',
              },
            ] as { id: ExportFormat; title: string; desc: string }[]
          ).map((option) => {
            const selected = exportFormat === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onChangeExportFormat(option.id)}
                className={`w-full text-right p-2.5 rounded-lg border transition-colors cursor-pointer ${
                  selected
                    ? 'border-[#0F4C5C] bg-[#0F4C5C]/5'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="text-xs font-semibold text-slate-900">{option.title}</div>
                <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  {option.desc}
                </div>
              </button>
            );
          })}
        </div>

        {/* Quality / Size mode */}
        <div>
          <span className="block text-xs font-medium text-slate-700 mb-1.5">کیفیت و حجم فایل</span>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md text-xs">
            {(
              [
                { id: 'light', label: 'فوق‌سبک' },
                { id: 'balanced', label: 'استاندارد' },
                { id: 'print', label: 'چاپ HD' },
              ] as { id: ExportQuality; label: string }[]
            ).map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => onChangeExportQuality(q.id)}
                className={`py-1.5 rounded font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  exportQuality === q.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        {/* Clean unboxed output summary */}
        <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 flex items-center justify-between">
          <span>حجم تقریبی ({toPersianDigits(namesCount)} خروجی):</span>
          <span className="font-semibold text-slate-900 font-mono-num">
            {namesCount > 0 ? `~ ${formatBytesFa(estimatedBytes)}` : '—'}
          </span>
        </div>

        <button
          type="button"
          onClick={onStartExport}
          disabled={isExporting || namesCount === 0}
          className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
        >
          {isExporting
            ? 'در حال ساخت خروجی...'
            : `تولید و دانلود (${toPersianDigits(namesCount)} صفحه)`}
        </button>
      </div>
    </aside>
  );
}
