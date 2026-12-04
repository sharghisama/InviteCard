import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Eye, Search } from 'lucide-react';
import { toPersianDigits } from '../data/presets';
import { LoadedImageInfo, TextStyleConfig } from '../types/invitation';
import { drawInvitationOnCanvas } from '../utils/canvasRenderer';

interface GridCardThumbnailProps {
  image: LoadedImageInfo;
  name: string;
  index: number;
  style: TextStyleConfig;
  fontsReadyTick: number;
  onInspect: () => void;
  onDownload: () => void;
}

function GridCardThumbnail({
  image,
  name,
  index,
  style,
  fontsReadyTick,
  onInspect,
  onDownload,
}: GridCardThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const targetW = 420;
    const targetH = Math.round(targetW * (image.height / image.width));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    drawInvitationOnCanvas(canvas, image.element, name, style);
  }, [image, name, style, fontsReadyTick]);

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
      <button
        type="button"
        onClick={onInspect}
        className="relative bg-slate-100 overflow-hidden group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C]"
      >
        <canvas ref={canvasRef} className="w-full h-auto block" />
        <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/20 transition-colors flex items-center justify-center">
          <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-white text-slate-900 text-xs font-medium px-3 py-1.5 rounded-md shadow-sm inline-flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" />
            <span>مشاهده در ویرایشگر</span>
          </span>
        </div>
      </button>

      <div className="px-3 py-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
        <div className="min-w-0 flex items-center gap-1.5 text-xs">
          <span className="font-mono-num text-slate-400 shrink-0">
            {toPersianDigits(index + 1)}.
          </span>
          <span className="font-medium text-slate-800 truncate">{name}</span>
        </div>
        <button
          type="button"
          onClick={onDownload}
          title="دانلود تصویر این کارت"
          aria-label={`دانلود کارت ${name}`}
          className="p-1.5 text-slate-500 hover:text-[#0F4C5C] rounded hover:bg-slate-50 transition-colors shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

interface BatchGridPreviewProps {
  image: LoadedImageInfo | null;
  names: string[];
  style: TextStyleConfig;
  fontsReadyTick: number;
  onInspectGuest: (index: number) => void;
  onDownloadSingleGuest: (guestName: string) => void;
  onBackToEditor: () => void;
}

const PAGE_SIZE = 24;

export function BatchGridPreview({
  image,
  names,
  style,
  fontsReadyTick,
  onInspectGuest,
  onDownloadSingleGuest,
  onBackToEditor,
}: BatchGridPreviewProps) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return names
      .map((name, originalIndex) => ({ name, originalIndex }))
      .filter((item) => !q || item.name.toLowerCase().includes(q));
  }, [names, query]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleItems = filteredItems.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  if (!image || names.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[#F4F6F8]">
        <p className="text-base font-semibold text-slate-800">
          هنوز اسمی برای پیش‌نمایش ثبت نشده است
        </p>
        <p className="text-sm text-slate-500 mt-1.5 max-w-md">
          به بخش ویرایشگر برگردید و لیست اسامی میهمانان را وارد یا پیست کنید تا تمام کارت‌ها اینجا نمایش داده شوند.
        </p>
        <button
          type="button"
          onClick={onBackToEditor}
          className="mt-5 px-4 py-2 text-sm font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3945] rounded-lg transition-colors cursor-pointer"
        >
          بازگشت به ویرایشگر
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-[#F4F6F8]">
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 py-6">
        {/* Toolbar row */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h1 className="text-lg font-bold text-slate-900">پیش‌نمایش همه دعوت‌نامه‌ها</h1>
            <p className="text-xs text-slate-500 mt-0.5 font-mono-num">
              {toPersianDigits(filteredItems.length)} کارت از {toPersianDigits(names.length)} میهمان
              {totalPages > 1
                ? ` · صفحه ${toPersianDigits(safePage + 1)} از ${toPersianDigits(totalPages)}`
                : ''}
            </p>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder="جستجو در نام میهمانان..."
                className="w-full pr-9 pl-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C5C] focus:ring-1 focus:ring-[#0F4C5C]"
              />
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={safePage === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  aria-label="صفحه قبلی"
                  className="w-9 h-9 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 flex items-center justify-center text-slate-700 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  aria-label="صفحه بعدی"
                  className="w-9 h-9 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 flex items-center justify-center text-slate-700 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Cards Grid */}
        {visibleItems.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
            {visibleItems.map((item) => (
              <GridCardThumbnail
                key={`${item.originalIndex}-${item.name}`}
                image={image}
                name={item.name}
                index={item.originalIndex}
                style={style}
                fontsReadyTick={fontsReadyTick}
                onInspect={() => onInspectGuest(item.originalIndex)}
                onDownload={() => onDownloadSingleGuest(item.name)}
              />
            ))}
          </div>
        ) : (
          <div className="py-16 text-center text-sm text-slate-500">
            هیچ نامی با عبارت «{query}» پیدا نشد.
          </div>
        )}
      </div>
    </div>
  );
}
