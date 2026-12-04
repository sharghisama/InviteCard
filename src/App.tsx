import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BatchGridPreview } from './components/BatchGridPreview';
import { ExportModal } from './components/ExportModal';
import { InteractiveStage } from './components/InteractiveStage';
import { NamesAndImagePanel } from './components/NamesAndImagePanel';
import { TopBar, WorkspaceTab } from './components/TopBar';
import { TypographyAndExportPanel } from './components/TypographyAndExportPanel';
import {
  DEFAULT_TEXT_STYLE,
  INITIAL_SAMPLE_NAMES,
  SAMPLE_TEMPLATES,
} from './data/presets';
import {
  CustomFontEntry,
  ExportFormat,
  ExportProgress,
  ExportQuality,
  ExportResult,
  LoadedImageInfo,
  SampleTemplate,
  TextStyleConfig,
} from './types/invitation';
import { findLongestNameIndex, parseNamesList } from './utils/canvasRenderer';
import { exportBatchInvitations, exportSingleInvitationJpg } from './utils/pdfExporter';

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('بارگذاری تصویر ناموفق بود'));
    img.src = src;
  });
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('editor');
  const [currentImage, setCurrentImage] = useState<LoadedImageInfo | null>(null);
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(SAMPLE_TEMPLATES[0].id);
  const [rawNamesText, setRawNamesText] = useState<string>(INITIAL_SAMPLE_NAMES);
  const [activeGuestIndex, setActiveGuestIndex] = useState<number>(0);
  const [style, setStyle] = useState<TextStyleConfig>(DEFAULT_TEXT_STYLE);
  const [showMaxWidthBox, setShowMaxWidthBox] = useState<boolean>(false);

  const [exportFormat, setExportFormat] = useState<ExportFormat>('single-pdf');
  const [exportQuality, setExportQuality] = useState<ExportQuality>('light');
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [fontsReadyTick, setFontsReadyTick] = useState<number>(0);
  const [customFonts, setCustomFonts] = useState<CustomFontEntry[]>([]);
  const [fontUploadError, setFontUploadError] = useState<string | null>(null);

  const customObjectUrlRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const names = useMemo(() => parseNamesList(rawNamesText), [rawNamesText]);

  // Re-render canvas once Google Persian fonts finish loading
  useEffect(() => {
    let active = true;
    document.fonts.ready.then(() => {
      if (active) setFontsReadyTick((t) => t + 1);
    });
    const handleLoadingDone = () => {
      if (active) setFontsReadyTick((t) => t + 1);
    };
    document.fonts.addEventListener?.('loadingdone', handleLoadingDone);
    return () => {
      active = false;
      document.fonts.removeEventListener?.('loadingdone', handleLoadingDone);
    };
  }, []);

  // Explicitly ensure the chosen invitation font is loaded into the browser before drawing
  useEffect(() => {
    const loadStr = `${style.fontWeight} 32px "${style.fontFamily}"`;
    document.fonts.load(loadStr).then(() => {
      setFontsReadyTick((t) => t + 1);
    });
  }, [style.fontFamily, style.fontWeight]);

  // Load initial sample template image on mount
  useEffect(() => {
    let cancelled = false;
    const initial = SAMPLE_TEMPLATES[0];
    loadHtmlImage(initial.src)
      .then((img) => {
        if (cancelled) return;
        setCurrentImage({
          src: initial.src,
          name: initial.name,
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height,
          isCustom: false,
          element: img,
        });
      })
      .catch(() => {
        // Fallback: generate a clean ivory card programmatically if image asset is unavailable
        if (cancelled) return;
        const fallbackCanvas = document.createElement('canvas');
        fallbackCanvas.width = 900;
        fallbackCanvas.height = 1200;
        const ctx = fallbackCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#F7F4EE';
          ctx.fillRect(0, 0, 900, 1200);
          ctx.strokeStyle = '#C5A86E';
          ctx.lineWidth = 4;
          ctx.strokeRect(48, 48, 804, 1104);
          ctx.lineWidth = 1.5;
          ctx.strokeRect(62, 62, 776, 1076);
        }
        const dataUrl = fallbackCanvas.toDataURL('image/jpeg', 0.92);
        loadHtmlImage(dataUrl).then((fallbackImg) => {
          if (cancelled) return;
          setCurrentImage({
            src: dataUrl,
            name: 'قالب پیش‌فرض',
            width: 900,
            height: 1200,
            isCustom: false,
            element: fallbackImg,
          });
        });
      });

    return () => {
      cancelled = true;
      if (customObjectUrlRef.current) {
        URL.revokeObjectURL(customObjectUrlRef.current);
      }
    };
  }, []);

  const handleChangeStyle = useCallback((patch: Partial<TextStyleConfig>) => {
    setStyle((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUploadFontFiles = useCallback(async (files: FileList) => {
    setFontUploadError(null);
    const loadedEntries: CustomFontEntry[] = [];
    const failedNames: string[] = [];

    for (const file of Array.from(files)) {
      const extValid = /\.(ttf|otf|woff2?|TTF|OTF|WOFF2?)$/.test(file.name);
      if (!extValid) {
        failedNames.push(file.name);
        continue;
      }
      try {
        const buffer = await file.arrayBuffer();
        const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const family = `UploadedFont_${id}`;
        const label = file.name.replace(/\.[^/.]+$/, '').trim() || 'فونت دلخواه';
        const fontFace = new FontFace(family, buffer);
        const loadedFace = await fontFace.load();
        document.fonts.add(loadedFace);
        loadedEntries.push({
          id,
          family,
          label,
          fileName: file.name,
          fontFace: loadedFace,
        });
      } catch {
        failedNames.push(file.name);
      }
    }

    if (loadedEntries.length > 0) {
      setCustomFonts((prev) => [...loadedEntries, ...prev]);
      const latestFont = loadedEntries[loadedEntries.length - 1];
      setStyle((prev) => ({ ...prev, fontFamily: latestFont.family }));
      await document.fonts.ready;
      setFontsReadyTick((t) => t + 1);
    }

    if (failedNames.length > 0) {
      setFontUploadError(
        `فایل ${failedNames.join('، ')} قابل بارگذاری نبود. لطفاً فایل فونت معتبر (TTF، OTF یا WOFF2) انتخاب کنید.`
      );
    }
  }, []);

  const handleRemoveCustomFont = useCallback((id: string) => {
    setCustomFonts((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target) {
        document.fonts.delete(target.fontFace);
        setStyle((curr) =>
          curr.fontFamily === target.family ? { ...curr, fontFamily: 'Vazirmatn' } : curr
        );
      }
      return prev.filter((f) => f.id !== id);
    });
    setFontsReadyTick((t) => t + 1);
  }, []);

  const handleSelectTemplate = useCallback(async (template: SampleTemplate) => {
    try {
      const img = await loadHtmlImage(template.src);
      setActiveTemplateId(template.id);
      setCurrentImage({
        src: template.src,
        name: template.name,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        isCustom: false,
        element: img,
      });
      setStyle((prev) => ({
        ...prev,
        color: template.defaultColor,
        fontFamily: template.defaultFont,
        y: template.defaultY,
      }));
    } catch {
      // ignore load failure
    }
  }, []);

  const handleUploadImageFile = useCallback(async (file: File) => {
    const url = URL.createObjectURL(file);
    try {
      const img = await loadHtmlImage(url);
      if (customObjectUrlRef.current) {
        URL.revokeObjectURL(customObjectUrlRef.current);
      }
      customObjectUrlRef.current = url;
      setActiveTemplateId(null);
      setCurrentImage({
        src: url,
        name: file.name,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        isCustom: true,
        element: img,
      });
    } catch {
      URL.revokeObjectURL(url);
    }
  }, []);

  const handleJumpToLongestName = useCallback(() => {
    if (names.length === 0) return;
    const idx = findLongestNameIndex(names, style);
    setActiveGuestIndex(idx);
  }, [names, style]);

  const handleDownloadCurrentCard = useCallback(async () => {
    if (!currentImage) return;
    const guestName = names[activeGuestIndex] ?? 'میهمان_نمونه';
    try {
      await exportSingleInvitationJpg(currentImage.element, guestName, style, exportQuality);
    } catch {
      // silent fail
    }
  }, [currentImage, names, activeGuestIndex, style, exportQuality]);

  const handleDownloadSingleGuest = useCallback(
    async (guestName: string) => {
      if (!currentImage) return;
      try {
        await exportSingleInvitationJpg(currentImage.element, guestName, style, exportQuality);
      } catch {
        // silent fail
      }
    },
    [currentImage, style, exportQuality]
  );

  const handleStartExport = useCallback(async () => {
    if (!currentImage || names.length === 0 || isExporting) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsExporting(true);
    setIsExportModalOpen(true);
    setExportError(null);
    setExportResult(null);
    setExportProgress({ current: 0, total: names.length, stage: 'preparing' });

    try {
      const result = await exportBatchInvitations({
        image: currentImage.element,
        names,
        style,
        format: exportFormat,
        quality: exportQuality,
        onProgress: setExportProgress,
        signal: controller.signal,
      });
      setExportResult(result);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'خطای غیرمنتظره‌ای هنگام ساخت خروجی رخ داد.';
      setExportError(message);
    } finally {
      setIsExporting(false);
      abortControllerRef.current = null;
    }
  }, [currentImage, names, isExporting, style, exportFormat, exportQuality]);

  const handleCancelExport = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const safeGuestIndex = names.length > 0 ? Math.min(activeGuestIndex, names.length - 1) : 0;

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#F4F6F8] text-slate-900 lg:overflow-hidden">
      <TopBar
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        namesCount={names.length}
        exportFormat={exportFormat}
        isExporting={isExporting}
        onStartExport={handleStartExport}
      />

      {activeTab === 'editor' ? (
        <main className="flex-1 flex flex-col lg:flex-row min-h-0 lg:overflow-hidden">
          <NamesAndImagePanel
            currentImage={currentImage}
            activeTemplateId={activeTemplateId}
            onUploadImageFile={handleUploadImageFile}
            onSelectTemplate={handleSelectTemplate}
            rawNamesText={rawNamesText}
            onChangeRawNamesText={setRawNamesText}
            names={names}
            activeGuestIndex={safeGuestIndex}
            onSelectGuestIndex={setActiveGuestIndex}
            style={style}
            onChangeStyle={handleChangeStyle}
            onJumpToLongestName={handleJumpToLongestName}
          />

          <InteractiveStage
            image={currentImage}
            names={names}
            activeGuestIndex={safeGuestIndex}
            onSelectGuestIndex={setActiveGuestIndex}
            style={style}
            onChangeStyle={handleChangeStyle}
            showMaxWidthBox={showMaxWidthBox}
            onJumpToLongestName={handleJumpToLongestName}
            onDownloadCurrentCard={handleDownloadCurrentCard}
            fontsReadyTick={fontsReadyTick}
          />

          <TypographyAndExportPanel
            style={style}
            onChangeStyle={handleChangeStyle}
            onToggleMaxWidthPreview={setShowMaxWidthBox}
            customFonts={customFonts}
            onUploadFontFiles={handleUploadFontFiles}
            onRemoveCustomFont={handleRemoveCustomFont}
            fontUploadError={fontUploadError}
            exportFormat={exportFormat}
            onChangeExportFormat={setExportFormat}
            exportQuality={exportQuality}
            onChangeExportQuality={setExportQuality}
            namesCount={names.length}
            isExporting={isExporting}
            onStartExport={handleStartExport}
          />
        </main>
      ) : (
        <BatchGridPreview
          image={currentImage}
          names={names}
          style={style}
          fontsReadyTick={fontsReadyTick}
          onInspectGuest={(idx) => {
            setActiveGuestIndex(idx);
            setActiveTab('editor');
          }}
          onDownloadSingleGuest={handleDownloadSingleGuest}
          onBackToEditor={() => setActiveTab('editor')}
        />
      )}

      <ExportModal
        isOpen={isExportModalOpen}
        progress={exportProgress}
        result={exportResult}
        error={exportError}
        onCancel={handleCancelExport}
        onClose={() => setIsExportModalOpen(false)}
      />
    </div>
  );
}
