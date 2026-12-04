import { CheckCircle2, FileDown, X } from 'lucide-react';
import { formatBytesFa, toPersianDigits } from '../data/presets';
import { ExportProgress, ExportResult } from '../types/invitation';

interface ExportModalProps {
  isOpen: boolean;
  progress: ExportProgress | null;
  result: ExportResult | null;
  error: string | null;
  onCancel: () => void;
  onClose: () => void;
}

export function ExportModal({
  isOpen,
  progress,
  result,
  error,
  onCancel,
  onClose,
}: ExportModalProps) {
  if (!isOpen) return null;

  const isRunning = !result && !error;
  const percent =
    progress && progress.total > 0
      ? Math.min(100, Math.round((progress.current / progress.total) * 100))
      : 0;

  const stageLabel =
    progress?.stage === 'preparing'
      ? 'در حال بهینه‌سازی تصویر پایه...'
      : progress?.stage === 'packaging'
        ? 'در حال بسته‌بندی نهایی فایل سبک...'
        : 'در حال درج اسامی روی صفحات...';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl p-6">
        <div className="flex items-start justify-between gap-4">
          <h3 id="export-modal-title" className="text-base font-bold text-slate-900">
            {isRunning
              ? 'در حال تولید دعوت‌نامه‌ها'
              : error
                ? 'خطا در تولید خروجی'
                : 'خروجی با موفقیت آماده و دانلود شد'}
          </h3>
          {!isRunning && (
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن"
              className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {isRunning && (
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
              <span>{stageLabel}</span>
              <span className="font-mono-num font-semibold text-slate-900">
                {progress
                  ? `${toPersianDigits(progress.current)} از ${toPersianDigits(progress.total)}`
                  : '۰٪'}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0F4C5C] transition-all duration-150"
                style={{ width: `${Math.max(4, percent)}%` }}
              />
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={onCancel}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4">
            <p className="text-sm text-red-700 leading-relaxed">{error}</p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                متوجه شدم
              </button>
            </div>
          </div>
        )}

        {result && (
          <div className="mt-4">
            <div className="flex items-center gap-2 text-emerald-700 text-sm font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>فایل روی دستگاه شما ذخیره شد.</span>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">نام فایل:</span>
                <span className="font-mono-num text-slate-900 font-medium truncate max-w-[230px]" dir="ltr">
                  {result.fileName}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">تعداد دعوت‌نامه:</span>
                <span className="font-mono-num text-slate-900 font-semibold">
                  {toPersianDigits(result.pageCount)} صفحه
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">حجم نهایی فایل:</span>
                <span className="font-mono-num text-[#0F4C5C] font-bold">
                  {formatBytesFa(result.fileSizeBytes)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">زمان تولید:</span>
                <span className="font-mono-num text-slate-700">
                  {toPersianDigits((result.durationMs / 1000).toFixed(1))} ثانیه
                </span>
              </div>
            </div>

            {result.format === 'single-pdf' && (
              <p className="mt-3 text-[11px] text-slate-500 leading-relaxed flex items-start gap-1.5">
                <FileDown className="w-3.5 h-3.5 text-[#0F4C5C] shrink-0 mt-0.5" />
                <span>
                  تصویر پس‌زمینه فقط یک‌بار در ساختار PDF ذخیره شده و در تمام صفحات تکرار شده است تا حجم فایل بسیار سبک بماند.
                </span>
              </p>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
