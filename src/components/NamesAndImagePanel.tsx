import React, { useRef, useState } from 'react';
import { FileText, ImagePlus, ListFilter, Trash2, Upload, Users } from 'lucide-react';
import {
  SAMPLE_TEMPLATES,
  generateSampleHundredNames,
  toPersianDigits,
} from '../data/presets';
import { LoadedImageInfo, SampleTemplate, TextStyleConfig } from '../types/invitation';

interface NamesAndImagePanelProps {
  currentImage: LoadedImageInfo | null;
  activeTemplateId: string | null;
  onUploadImageFile: (file: File) => void;
  onSelectTemplate: (template: SampleTemplate) => void;
  rawNamesText: string;
  onChangeRawNamesText: (text: string) => void;
  names: string[];
  activeGuestIndex: number;
  onSelectGuestIndex: (index: number) => void;
  style: TextStyleConfig;
  onChangeStyle: (patch: Partial<TextStyleConfig>) => void;
  onJumpToLongestName: () => void;
}

export function NamesAndImagePanel({
  currentImage,
  activeTemplateId,
  onUploadImageFile,
  onSelectTemplate,
  rawNamesText,
  onChangeRawNamesText,
  names,
  activeGuestIndex,
  onSelectGuestIndex,
  style,
  onChangeStyle,
  onJumpToLongestName,
}: NamesAndImagePanelProps) {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const textFileInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [dedupeMessage, setDedupeMessage] = useState<string | null>(null);

  const handleImageDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onUploadImageFile(file);
    }
  };

  const handleImportTextFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    // Support both newline-separated TXT and simple CSV (first column or comma separated)
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.split(',')[0].replace(/^["']|["']$/g, '').trim())
      .filter(Boolean);
    if (lines.length > 0) {
      onChangeRawNamesText(lines.join('\n'));
      onSelectGuestIndex(0);
    }
    e.target.value = '';
  };

  const handleDeduplicate = () => {
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const name of names) {
      const normalized = name.replace(/\s+/g, ' ').trim();
      if (!seen.has(normalized)) {
        seen.add(normalized);
        unique.push(normalized);
      }
    }
    const removed = names.length - unique.length;
    onChangeRawNamesText(unique.join('\n'));
    if (removed > 0) {
      setDedupeMessage(`${toPersianDigits(removed)} مورد تکراری حذف شد`);
    } else {
      setDedupeMessage('نام تکراری وجود نداشت');
    }
    setTimeout(() => setDedupeMessage(null), 2600);
  };

  const handleLoad100Samples = () => {
    onChangeRawNamesText(generateSampleHundredNames());
    onSelectGuestIndex(0);
  };

  return (
    <aside className="w-full lg:w-[340px] xl:w-[360px] bg-white lg:border-l border-slate-200 flex flex-col shrink-0 lg:h-full lg:overflow-y-auto">
      {/* Section 1: Base Invitation Image */}
      <div className="p-5 border-b border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-slate-900">۱. تصویر دعوت‌نامه</h2>
          {currentImage && (
            <span className="text-xs text-slate-500 font-mono-num" dir="ltr">
              {currentImage.width} × {currentImage.height}
            </span>
          )}
        </div>

        <input
          ref={imageInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUploadImageFile(file);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          onClick={() => imageInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={handleImageDrop}
          className={`w-full px-4 py-3.5 rounded-lg border border-dashed text-right transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] ${
            isDraggingFile
              ? 'border-[#0F4C5C] bg-[#0F4C5C]/5'
              : 'border-slate-300 hover:border-slate-400 bg-slate-50/70 hover:bg-slate-50'
          }`}
        >
          <div className="w-9 h-9 rounded-md bg-white border border-slate-200 flex items-center justify-center text-[#0F4C5C] shrink-0">
            <ImagePlus className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-900 truncate">
              {currentImage?.isCustom ? currentImage.name : 'بارگذاری تصویر کارت شما'}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              کلیک کنید یا تصویر JPG / PNG را اینجا بکشید
            </div>
          </div>
          <Upload className="w-4 h-4 text-slate-400 shrink-0" />
        </button>

        {/* Built-in sample templates */}
        <div className="mt-3">
          <div className="text-[11px] text-slate-500 mb-2">یا انتخاب از قالب‌های آماده:</div>
          <div className="grid grid-cols-2 gap-2">
            {SAMPLE_TEMPLATES.map((tpl) => {
              const isSelected = activeTemplateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onSelectTemplate(tpl)}
                  className={`group text-right p-1.5 rounded-lg border transition-colors flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] ${
                    isSelected
                      ? 'border-[#0F4C5C] bg-[#0F4C5C]/5'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="w-8 h-10 rounded overflow-hidden bg-slate-100 shrink-0 border border-slate-200/80">
                    <img
                      src={tpl.src}
                      alt={tpl.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-700 leading-snug line-clamp-2">
                    {tpl.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Section 2: Bulk Paste Names List */}
      <div className="p-5 flex-1 flex flex-col min-h-[340px]">
        <div className="flex items-center justify-between mb-1.5">
          <h2 className="text-sm font-bold text-slate-900">۲. لیست اسامی میهمانان</h2>
          <div className="text-xs text-slate-600 font-mono-num">
            {toPersianDigits(names.length)} نفر
          </div>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed mb-3">
          اسامی را یکجا کپی و پیست کنید؛ هر سطر معادل یک صفحه دعوت‌نامه در خروجی است.
        </p>

        {/* Prefix & Suffix */}
        <div className="grid grid-cols-2 gap-2.5 mb-3">
          <div>
            <label htmlFor="guest-prefix" className="block text-[11px] font-medium text-slate-600 mb-1">
              پیشوند ثابت (اختیاری)
            </label>
            <input
              id="guest-prefix"
              type="text"
              value={style.prefix}
              onChange={(e) => onChangeStyle({ prefix: e.target.value })}
              placeholder="مثلاً: جناب آقای "
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C5C] focus:ring-1 focus:ring-[#0F4C5C]"
            />
          </div>
          <div>
            <label htmlFor="guest-suffix" className="block text-[11px] font-medium text-slate-600 mb-1">
              پسوند ثابت (اختیاری)
            </label>
            <input
              id="guest-suffix"
              type="text"
              value={style.suffix}
              onChange={(e) => onChangeStyle({ suffix: e.target.value })}
              placeholder="مثلاً:  عزیز"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F4C5C] focus:ring-1 focus:ring-[#0F4C5C]"
            />
          </div>
        </div>

        {/* Bulk paste textarea */}
        <div className="relative flex-1 flex flex-col min-h-[190px]">
          <textarea
            value={rawNamesText}
            onChange={(e) => {
              onChangeRawNamesText(e.target.value);
              const nextCount = e.target.value
                .split(/\r?\n/)
                .map((l) => l.trim())
                .filter(Boolean).length;
              if (activeGuestIndex >= nextCount && nextCount > 0) {
                onSelectGuestIndex(nextCount - 1);
              }
            }}
            placeholder={'علیرضا رضایی\nسارا احمدی\nمهندس محمدحسین کریمی\nخانواده محترم فرهادی\n...'}
            aria-label="لیست اسامی میهمانان"
            spellCheck={false}
            className="w-full flex-1 min-h-[190px] p-3 text-xs sm:text-sm leading-7 bg-slate-50/70 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 resize-y focus:bg-white focus:outline-none focus:border-[#0F4C5C] focus:ring-1 focus:ring-[#0F4C5C]"
          />
        </div>

        {/* Quick list utilities */}
        <input
          ref={textFileInputRef}
          type="file"
          accept=".txt,.csv,text/plain,text/csv"
          className="hidden"
          onChange={handleImportTextFile}
        />

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
          <button
            type="button"
            onClick={() => textFileInputRef.current?.click()}
            className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>ورود از TXT/CSV</span>
          </button>

          <span className="text-slate-300" aria-hidden="true">·</span>

          <button
            type="button"
            onClick={handleDeduplicate}
            disabled={names.length < 2}
            className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ListFilter className="w-3.5 h-3.5" />
            <span>حذف تکراری‌ها</span>
          </button>

          <span className="text-slate-300" aria-hidden="true">·</span>

          <button
            type="button"
            onClick={handleLoad100Samples}
            className="inline-flex items-center gap-1 text-[#0F4C5C] hover:text-[#0B3945] font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <Users className="w-3.5 h-3.5" />
            <span>نمونه ۱۰۰ اسم</span>
          </button>

          <span className="text-slate-300" aria-hidden="true">·</span>

          <button
            type="button"
            onClick={() => {
              onChangeRawNamesText('');
              onSelectGuestIndex(0);
            }}
            disabled={rawNamesText.length === 0}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-red-600 disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>پاک کردن</span>
          </button>
        </div>

        {dedupeMessage && (
          <div className="mt-2 text-[11px] text-[#0F4C5C] font-medium">{dedupeMessage}</div>
        )}

        {/* Quick longest name check */}
        {names.length > 1 && (
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">بررسی جا شدن اسامی بلند:</span>
            <button
              type="button"
              onClick={onJumpToLongestName}
              className="font-semibold text-[#0F4C5C] hover:underline cursor-pointer whitespace-nowrap"
            >
              نمایش طولانی‌ترین اسم
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
