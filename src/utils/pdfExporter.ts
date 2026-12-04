import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import {
  ExportFormat,
  ExportProgress,
  ExportQuality,
  ExportResult,
  TextStyleConfig,
} from '../types/invitation';
import { drawInvitationOnCanvas, renderTightTextOverlayPng } from './canvasRenderer';

interface QualityPreset {
  maxBgSide: number;
  jpegQuality: number;
  textRefWidth: number;
}

const QUALITY_PRESETS: Record<ExportQuality, QualityPreset> = {
  light: {
    maxBgSide: 1200,
    jpegQuality: 0.78,
    textRefWidth: 1600,
  },
  balanced: {
    maxBgSide: 1600,
    jpegQuality: 0.87,
    textRefWidth: 2000,
  },
  print: {
    maxBgSide: 2400,
    jpegQuality: 0.94,
    textRefWidth: 2400,
  },
};

function yieldToMain(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function sanitizeFileName(raw: string, index: number, total: number): string {
  const digits = Math.max(2, String(total).length);
  const num = String(index + 1).padStart(digits, '0');
  const cleaned = raw
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 48);
  return `${num}-${cleaned || 'guest'}`;
}

async function prepareBaseJpeg(
  image: HTMLImageElement,
  preset: QualityPreset
): Promise<{ jpgBytes: Uint8Array; width: number; height: number }> {
  const natW = image.naturalWidth || image.width;
  const natH = image.naturalHeight || image.height;
  const ratio = Math.min(1, preset.maxBgSide / Math.max(natW, natH));
  const targetW = Math.max(1, Math.round(natW * ratio));
  const targetH = Math.max(1, Math.round(natH * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('خطا در آماده‌سازی تصویر پس‌زمینه');
  }

  // White fill first in case uploaded PNG has transparency
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(image, 0, 0, targetW, targetH);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', preset.jpegQuality)
  );
  if (!blob) {
    throw new Error('خطا در فشرده‌سازی تصویر پایه');
  }

  return {
    jpgBytes: new Uint8Array(await blob.arrayBuffer()),
    width: targetW,
    height: targetH,
  };
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Estimates output file size so the user can see the lightweight advantage before exporting.
 */
export function estimateExportSizeBytes(
  count: number,
  format: ExportFormat,
  quality: ExportQuality
): number {
  const safeCount = Math.max(1, count);
  const baseBgKb = quality === 'light' ? 140 : quality === 'balanced' ? 280 : 540;
  const perTextOverlayKb = quality === 'light' ? 5.5 : quality === 'balanced' ? 7.5 : 10;

  if (format === 'single-pdf') {
    // Background embedded ONCE + tiny text overlays!
    return Math.round((baseBgKb + safeCount * perTextOverlayKb) * 1024);
  }
  if (format === 'zip-pdfs') {
    return Math.round(safeCount * (baseBgKb + perTextOverlayKb) * 1024);
  }
  // zip-jpgs
  return Math.round(safeCount * (baseBgKb * 1.06) * 1024);
}

/**
 * Exports a single guest invitation immediately as a JPG or single-page PDF.
 */
export async function exportSingleInvitationJpg(
  image: HTMLImageElement,
  guestName: string,
  style: TextStyleConfig,
  quality: ExportQuality
): Promise<void> {
  await document.fonts.ready;
  const preset = QUALITY_PRESETS[quality];
  const natW = image.naturalWidth || image.width;
  const natH = image.naturalHeight || image.height;
  const ratio = Math.min(1, preset.maxBgSide / Math.max(natW, natH));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(natW * ratio));
  canvas.height = Math.max(1, Math.round(natH * ratio));

  drawInvitationOnCanvas(canvas, image, guestName, style);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', preset.jpegQuality)
  );
  if (!blob) throw new Error('تولید تصویر با خطا مواجه شد');
  triggerBlobDownload(blob, `${sanitizeFileName(guestName, 0, 1)}.jpg`);
}

/**
 * Main batch exporter:
 * - 'single-pdf': Embeds the base image ONCE as a shared PDF XObject and stamps crisp tight PNG
 *   text overlays per page -> 100 invitations in ~0.8-1.5 MB!
 * - 'zip-pdfs': Individual named single-page PDFs bundled in a .zip archive.
 * - 'zip-jpgs': Individual named JPG images bundled in a .zip archive.
 */
export async function exportBatchInvitations(params: {
  image: HTMLImageElement;
  names: string[];
  style: TextStyleConfig;
  format: ExportFormat;
  quality: ExportQuality;
  onProgress?: (progress: ExportProgress) => void;
  signal?: AbortSignal;
}): Promise<ExportResult> {
  const { image, names, style, format, quality, onProgress, signal } = params;
  const startTime = performance.now();

  if (names.length === 0) {
    throw new Error('لیست اسامی خالی است. لطفاً حداقل یک نام وارد کنید.');
  }

  onProgress?.({ current: 0, total: names.length, stage: 'preparing' });
  await document.fonts.ready;
  await yieldToMain();

  const preset = QUALITY_PRESETS[quality];
  const { jpgBytes, width: bgW, height: bgH } = await prepareBaseJpeg(image, preset);

  // Page size in PDF points (max side ~612pt so PDF opens nicely on mobile & print)
  const maxPagePt = 612;
  const ptScale = maxPagePt / Math.max(bgW, bgH);
  const pageW = bgW * ptScale;
  const pageH = bgH * ptScale;

  if (format === 'single-pdf') {
    const pdfDoc = await PDFDocument.create();
    pdfDoc.setTitle('دعوت‌نامه‌های گروهی — دعوت‌نگار');
    pdfDoc.setCreator('DavatNegar Studio');

    // Embed the invitation image ONCE and reuse across all N pages!
    const sharedBg = await pdfDoc.embedJpg(jpgBytes);

    for (let i = 0; i < names.length; i++) {
      if (signal?.aborted) throw new Error('عملیات توسط کاربر لغو شد.');

      const page = pdfDoc.addPage([pageW, pageH]);
      page.drawImage(sharedBg, {
        x: 0,
        y: 0,
        width: pageW,
        height: pageH,
      });

      const overlay = await renderTightTextOverlayPng(names[i], style, preset.textRefWidth);
      if (overlay) {
        const embeddedText = await pdfDoc.embedPng(overlay.pngBytes);
        const anchorPdfX = (style.x / 100) * pageW;
        const anchorPdfY = pageH - (style.y / 100) * pageH;

        const overlayPdfW = (overlay.widthPx / preset.textRefWidth) * pageW;
        const overlayPdfH = (overlay.heightPx / preset.textRefWidth) * pageW;
        const offsetPdfX = (overlay.anchorOffsetXPx / preset.textRefWidth) * pageW;
        const offsetPdfYFromTop = (overlay.anchorOffsetYPx / preset.textRefWidth) * pageW;

        page.drawImage(embeddedText, {
          x: anchorPdfX - offsetPdfX,
          y: anchorPdfY - (overlayPdfH - offsetPdfYFromTop),
          width: overlayPdfW,
          height: overlayPdfH,
        });
      }

      if (i % 4 === 0 || i === names.length - 1) {
        onProgress?.({ current: i + 1, total: names.length, stage: 'rendering' });
        await yieldToMain();
      }
    }

    onProgress?.({ current: names.length, total: names.length, stage: 'packaging' });
    await yieldToMain();

    const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
    const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
    const fileName = `invitations-${names.length}-pages.pdf`;
    triggerBlobDownload(blob, fileName);

    onProgress?.({ current: names.length, total: names.length, stage: 'done' });
    return {
      fileName,
      fileSizeBytes: blob.size,
      pageCount: names.length,
      format,
      durationMs: Math.round(performance.now() - startTime),
    };
  }

  if (format === 'zip-pdfs') {
    const zip = new JSZip();

    for (let i = 0; i < names.length; i++) {
      if (signal?.aborted) throw new Error('عملیات توسط کاربر لغو شد.');

      const singlePdf = await PDFDocument.create();
      const bg = await singlePdf.embedJpg(jpgBytes);
      const page = singlePdf.addPage([pageW, pageH]);
      page.drawImage(bg, { x: 0, y: 0, width: pageW, height: pageH });

      const overlay = await renderTightTextOverlayPng(names[i], style, preset.textRefWidth);
      if (overlay) {
        const embeddedText = await singlePdf.embedPng(overlay.pngBytes);
        const anchorPdfX = (style.x / 100) * pageW;
        const anchorPdfY = pageH - (style.y / 100) * pageH;
        const overlayPdfW = (overlay.widthPx / preset.textRefWidth) * pageW;
        const overlayPdfH = (overlay.heightPx / preset.textRefWidth) * pageW;
        const offsetPdfX = (overlay.anchorOffsetXPx / preset.textRefWidth) * pageW;
        const offsetPdfYFromTop = (overlay.anchorOffsetYPx / preset.textRefWidth) * pageW;

        page.drawImage(embeddedText, {
          x: anchorPdfX - offsetPdfX,
          y: anchorPdfY - (overlayPdfH - offsetPdfYFromTop),
          width: overlayPdfW,
          height: overlayPdfH,
        });
      }

      const bytes = await singlePdf.save({ useObjectStreams: true });
      zip.file(`${sanitizeFileName(names[i], i, names.length)}.pdf`, bytes);

      if (i % 3 === 0 || i === names.length - 1) {
        onProgress?.({ current: i + 1, total: names.length, stage: 'rendering' });
        await yieldToMain();
      }
    }

    onProgress?.({ current: names.length, total: names.length, stage: 'packaging' });
    await yieldToMain();

    const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    const fileName = `invitations-pdf-${names.length}.zip`;
    triggerBlobDownload(zipBlob, fileName);

    onProgress?.({ current: names.length, total: names.length, stage: 'done' });
    return {
      fileName,
      fileSizeBytes: zipBlob.size,
      pageCount: names.length,
      format,
      durationMs: Math.round(performance.now() - startTime),
    };
  }

  // 'zip-jpgs'
  const zip = new JSZip();
  const canvas = document.createElement('canvas');
  canvas.width = bgW;
  canvas.height = bgH;

  for (let i = 0; i < names.length; i++) {
    if (signal?.aborted) throw new Error('عملیات توسط کاربر لغو شد.');

    drawInvitationOnCanvas(canvas, image, names[i], style);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', preset.jpegQuality)
    );
    if (blob) {
      zip.file(`${sanitizeFileName(names[i], i, names.length)}.jpg`, blob);
    }

    if (i % 3 === 0 || i === names.length - 1) {
      onProgress?.({ current: i + 1, total: names.length, stage: 'rendering' });
      await yieldToMain();
    }
  }

  onProgress?.({ current: names.length, total: names.length, stage: 'packaging' });
  await yieldToMain();

  const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  const fileName = `invitations-jpg-${names.length}.zip`;
  triggerBlobDownload(zipBlob, fileName);

  onProgress?.({ current: names.length, total: names.length, stage: 'done' });
  return {
    fileName,
    fileSizeBytes: zipBlob.size,
    pageCount: names.length,
    format,
    durationMs: Math.round(performance.now() - startTime),
  };
}
