import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  ChevronLeft,
  ChevronRight,
  Download,
  Maximize2,
  Move,
} from 'lucide-react';
import { toPersianDigits } from '../data/presets';
import { LoadedImageInfo, TextStyleConfig } from '../types/invitation';
import { drawInvitationOnCanvas } from '../utils/canvasRenderer';

interface InteractiveStageProps {
  image: LoadedImageInfo | null;
  names: string[];
  activeGuestIndex: number;
  onSelectGuestIndex: (index: number) => void;
  style: TextStyleConfig;
  onChangeStyle: (patch: Partial<TextStyleConfig>) => void;
  showMaxWidthBox: boolean;
  onJumpToLongestName: () => void;
  onDownloadCurrentCard: () => void;
  fontsReadyTick: number;
}

export function InteractiveStage({
  image,
  names,
  activeGuestIndex,
  onSelectGuestIndex,
  style,
  onChangeStyle,
  showMaxWidthBox,
  onJumpToLongestName,
  onDownloadCurrentCard,
  fontsReadyTick,
}: InteractiveStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isHoveringCanvas, setIsHoveringCanvas] = useState(false);
  const [snapState, setSnapState] = useState({ x: false, y: false });
  const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null);

  const currentName = names[activeGuestIndex] ?? 'میهمان نمونه';

  // Render high-DPI invitation preview whenever image, text, style, or fonts update
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;

    const targetWidth = Math.min(1200, Math.max(900, image.width));
    const aspect = image.height / image.width;
    const targetHeight = Math.round(targetWidth * aspect);

    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }

    drawInvitationOnCanvas(canvas, image.element, currentName, style, {
      showGuides: isHoveringCanvas || isDragging,
      snapCenterX: isDragging && snapState.x,
      snapCenterY: isDragging && snapState.y,
      showMaxWidthBox: showMaxWidthBox || isDragging,
    });
  }, [image, currentName, style, isHoveringCanvas, isDragging, snapState, showMaxWidthBox, fontsReadyTick]);

  const getPointerPercent = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { px: 50, py: 50 };
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * 100;
    const py = ((e.clientY - rect.top) / rect.height) * 100;
    return { px, py };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    canvasRef.current.setPointerCapture(e.pointerId);
    const { px, py } = getPointerPercent(e);

    // If user clicks near the text anchor, preserve relative offset for smooth drag;
    // if clicking far away on the card, smoothly move the text directly under cursor!
    const dist = Math.hypot(px - style.x, py - style.y);
    if (dist < 18) {
      dragOffsetRef.current = { dx: style.x - px, dy: style.y - py };
    } else {
      dragOffsetRef.current = { dx: 0, dy: 0 };
      const snappedX = Math.abs(px - 50) < 1.6 ? 50 : Number(Math.max(2, Math.min(98, px)).toFixed(1));
      const snappedY = Math.abs(py - 50) < 1.6 ? 50 : Number(Math.max(2, Math.min(98, py)).toFixed(1));
      setSnapState({ x: snappedX === 50, y: snappedY === 50 });
      onChangeStyle({ x: snappedX, y: snappedY });
    }
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDragging || !dragOffsetRef.current) return;
    const { px, py } = getPointerPercent(e);
    let nextX = px + dragOffsetRef.current.dx;
    let nextY = py + dragOffsetRef.current.dy;

    nextX = Math.max(2, Math.min(98, nextX));
    nextY = Math.max(2, Math.min(98, nextY));

    // Magnetic snap to exact horizontal/vertical center
    const snapX = Math.abs(nextX - 50) < 1.6;
    const snapY = Math.abs(nextY - 50) < 1.6;
    if (snapX) nextX = 50;
    if (snapY) nextY = 50;

    setSnapState({ x: snapX, y: snapY });
    onChangeStyle({
      x: Number(nextX.toFixed(1)),
      y: Number(nextY.toFixed(1)),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (canvasRef.current?.hasPointerCapture(e.pointerId)) {
      canvasRef.current.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
    setSnapState({ x: false, y: false });
    dragOffsetRef.current = null;
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 2 : 0.4;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      onChangeStyle({ y: Number(Math.max(2, style.y - step).toFixed(1)) });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      onChangeStyle({ y: Number(Math.min(98, style.y + step).toFixed(1)) });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onChangeStyle({ x: Number(Math.max(2, style.x - step).toFixed(1)) });
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onChangeStyle({ x: Number(Math.min(98, style.x + step).toFixed(1)) });
    }
  };

  const handlePrev = () => {
    if (names.length === 0) return;
    onSelectGuestIndex((activeGuestIndex - 1 + names.length) % names.length);
  };

  const handleNext = () => {
    if (names.length === 0) return;
    onSelectGuestIndex((activeGuestIndex + 1) % names.length);
  };

  return (
    <section className="flex-1 flex flex-col min-w-0 lg:h-full bg-[#EFF2F5]">
      {/* Top quiet contextual helper strip */}
      <div className="px-5 py-2.5 bg-white/90 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 shrink-0">
        <div className="flex items-center gap-2">
          <Move className="w-3.5 h-3.5 text-[#0F4C5C] shrink-0" />
          <span>برای جابه‌جایی نام، روی تصویر کلیک کنید و بکشید</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onChangeStyle({ x: 50, textAlign: 'center' })}
            className="inline-flex items-center gap-1.5 text-slate-700 hover:text-[#0F4C5C] font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <AlignCenterHorizontal className="w-3.5 h-3.5" />
            <span>وسط‌چین افقی</span>
          </button>

          <span className="text-slate-300" aria-hidden="true">·</span>

          <button
            type="button"
            onClick={onJumpToLongestName}
            disabled={names.length === 0}
            className="inline-flex items-center gap-1.5 text-slate-700 hover:text-[#0F4C5C] disabled:opacity-40 font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>طولانی‌ترین اسم</span>
          </button>

          <span className="text-slate-300" aria-hidden="true">·</span>

          <button
            type="button"
            onClick={onDownloadCurrentCard}
            disabled={!image}
            className="inline-flex items-center gap-1.5 text-[#0F4C5C] hover:text-[#0B3945] disabled:opacity-40 font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>دانلود همین کارت</span>
          </button>
        </div>
      </div>

      {/* Main Drafting Stage */}
      <div
        ref={stageContainerRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        aria-label="بوم پیش‌نمایش دعوت‌نامه (با کلیدهای جهت‌نما قابل تنظیم است)"
        className="flex-1 studio-mat p-5 sm:p-8 flex items-center justify-center overflow-hidden focus:outline-none min-h-[420px]"
      >
        {image ? (
          <div className="relative max-w-full max-h-full flex items-center justify-center">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onPointerEnter={() => setIsHoveringCanvas(true)}
              onPointerLeave={() => setIsHoveringCanvas(false)}
              style={{
                maxHeight: 'calc(100vh - 205px)',
                maxWidth: '100%',
                width: 'auto',
                height: 'auto',
                touchAction: 'none',
              }}
              className={`rounded shadow-[0_14px_40px_rgba(15,23,42,0.14)] ring-1 ring-slate-900/10 select-none ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            />
          </div>
        ) : (
          <div className="text-center max-w-xs">
            <p className="text-sm font-medium text-slate-700">در حال بارگذاری تصویر...</p>
          </div>
        )}
      </div>

      {/* Bottom Guest Preview Stepper Bar */}
      <div className="px-5 py-3 bg-white border-t border-slate-200 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handlePrev}
            disabled={names.length <= 1}
            aria-label="میهمان قبلی"
            className="w-8 h-8 rounded-md border border-slate-200 hover:bg-slate-50 disabled:opacity-40 flex items-center justify-center text-slate-700 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleNext}
            disabled={names.length <= 1}
            aria-label="میهمان بعدی"
            className="w-8 h-8 rounded-md border border-slate-200 hover:bg-slate-50 disabled:opacity-40 flex items-center justify-center text-slate-700 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Selectable guest dropdown */}
        <div className="flex-1 min-w-0 max-w-md flex items-center gap-2.5">
          {names.length > 0 ? (
            <select
              aria-label="انتخاب میهمان برای پیش‌نمایش"
              value={Math.min(activeGuestIndex, names.length - 1)}
              onChange={(e) => onSelectGuestIndex(Number(e.target.value))}
              className="w-full px-3 py-1.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 font-medium focus:outline-none focus:border-[#0F4C5C] truncate cursor-pointer"
            >
              {names.map((guest, idx) => (
                <option key={`${idx}-${guest}`} value={idx}>
                  {toPersianDigits(idx + 1)}. {guest}
                </option>
              ))}
            </select>
          ) : (
            <div className="text-xs text-slate-400">
              لیست اسامی خالی است — نامی در پنل راست وارد کنید
            </div>
          )}
        </div>

        {/* Clean tabular counter */}
        <div className="text-xs text-slate-500 font-mono-num whitespace-nowrap shrink-0">
          {names.length > 0
            ? `صفحه ${toPersianDigits(activeGuestIndex + 1)} از ${toPersianDigits(names.length)}`
            : '۰ صفحه'}
        </div>
      </div>
    </section>
  );
}
