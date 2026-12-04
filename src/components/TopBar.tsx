import { Download } from 'lucide-react';
import { toPersianDigits } from '../data/presets';
import { ExportFormat } from '../types/invitation';

export type WorkspaceTab = 'editor' | 'grid';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onChangeTab: (tab: WorkspaceTab) => void;
  namesCount: number;
  exportFormat: ExportFormat;
  isExporting: boolean;
  onStartExport: () => void;
}

export function TopBar({
  activeTab,
  onChangeTab,
  namesCount,
  exportFormat,
  isExporting,
  onStartExport,
}: TopBarProps) {
  const ctaLabel =
    exportFormat === 'single-pdf'
      ? `ساخت PDF سبک (${toPersianDigits(namesCount)})`
      : exportFormat === 'zip-pdfs'
        ? `ساخت ZIP از PDFها (${toPersianDigits(namesCount)})`
        : `ساخت ZIP تصاویر (${toPersianDigits(namesCount)})`;

  return (
    <header className="h-14 bg-white border-b border-slate-200 px-5 flex items-center justify-between gap-8 shrink-0">
      {/* Zone 1: Single-element brand wordmark */}
      <button
        type="button"
        onClick={() => onChangeTab('editor')}
        className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] rounded"
      >
        دعوت‌نگار
      </button>

      {/* Zone 2: Clean single-line text navigation links */}
      <nav aria-label="بخش‌های برنامه" className="flex items-center gap-7 text-sm font-medium">
        <button
          type="button"
          onClick={() => onChangeTab('editor')}
          className={`py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'editor'
              ? 'border-[#0F4C5C] text-slate-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          ویرایشگر دعوت‌نامه
        </button>
        <button
          type="button"
          onClick={() => onChangeTab('grid')}
          className={`py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'grid'
              ? 'border-[#0F4C5C] text-slate-900 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          پیش‌نمایش همه کارت‌ها ({toPersianDigits(namesCount)})
        </button>
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onStartExport}
          disabled={isExporting || namesCount === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] focus-visible:ring-offset-2"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{isExporting ? 'در حال تولید...' : ctaLabel}</span>
        </button>
      </div>
    </header>
  );
}
