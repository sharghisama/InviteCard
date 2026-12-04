import { TextDirectionMode, TextStyleConfig } from '../types/invitation';

const RTL_CHAR_REGEX = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;

export function resolveTextDirection(text: string, mode: TextDirectionMode): 'rtl' | 'ltr' {
  if (mode === 'rtl' || mode === 'ltr') return mode;
  return RTL_CHAR_REGEX.test(text) ? 'rtl' : 'ltr';
}

export function formatGuestText(rawName: string, style: Pick<TextStyleConfig, 'prefix' | 'suffix'>): string {
  return `${style.prefix}${rawName}${style.suffix}`;
}

export function parseNamesList(rawInput: string): string[] {
  return rawInput
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function findLongestNameIndex(names: string[], style: Pick<TextStyleConfig, 'prefix' | 'suffix'>): number {
  if (names.length === 0) return 0;
  let longestIdx = 0;
  let longestLen = -1;
  for (let i = 0; i < names.length; i++) {
    const full = formatGuestText(names[i], style);
    if (full.length > longestLen) {
      longestLen = full.length;
      longestIdx = i;
    }
  }
  return longestIdx;
}

export function buildCanvasFont(fontSizePx: number, style: TextStyleConfig): string {
  // Gulzar and Lalezar only provide weight 400 on Google Fonts; forcing 700 triggers ugly synthetic bold
  const effectiveWeight =
    style.fontFamily === 'Gulzar' || style.fontFamily === 'Lalezar' ? 400 : style.fontWeight;
  return `${effectiveWeight} ${fontSizePx}px "${style.fontFamily}", "Vazirmatn", sans-serif`;
}

export function computeEffectiveFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  style: TextStyleConfig,
  canvasWidth: number
): { fontSizePx: number; textWidthPx: number } {
  const scale = canvasWidth / 1000;
  const baseFontSize = Math.max(8, style.fontSize * scale);
  const maxWidthPx = (style.maxWidthPercent / 100) * canvasWidth;

  ctx.direction = resolveTextDirection(text, style.direction);
  ctx.font = buildCanvasFont(baseFontSize, style);
  const measured = ctx.measureText(text).width;

  if (style.autoFit && measured > maxWidthPx && maxWidthPx > 0) {
    const fittedSize = Math.max(8, baseFontSize * (maxWidthPx / measured));
    ctx.font = buildCanvasFont(fittedSize, style);
    return {
      fontSizePx: fittedSize,
      textWidthPx: ctx.measureText(text).width,
    };
  }

  return {
    fontSizePx: baseFontSize,
    textWidthPx: measured,
  };
}

/**
 * Draws a single invitation card (background image + formatted guest text) onto a 2D canvas.
 * Shared across live stage preview, grid cards, and JPG export for 100% WYSIWYG accuracy.
 */
export function drawInvitationOnCanvas(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  rawName: string,
  style: TextStyleConfig,
  options?: {
    showGuides?: boolean;
    snapCenterX?: boolean;
    snapCenterY?: boolean;
    showMaxWidthBox?: boolean;
  }
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Draw base image full-bleed
  ctx.drawImage(image, 0, 0, w, h);

  const scale = w / 1000;
  const anchorX = (style.x / 100) * w;
  const anchorY = (style.y / 100) * h;

  // Optional alignment snap guides during drag
  if (options?.snapCenterX) {
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 76, 92, 0.75)';
    ctx.lineWidth = Math.max(1.5, 1.5 * scale);
    ctx.setLineDash([6 * scale, 5 * scale]);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();
    ctx.restore();
  }

  if (options?.snapCenterY) {
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 76, 92, 0.75)';
    ctx.lineWidth = Math.max(1.5, 1.5 * scale);
    ctx.setLineDash([6 * scale, 5 * scale]);
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
    ctx.restore();
  }

  const fullText = formatGuestText(rawName || 'نام میهمان', style);
  const { fontSizePx, textWidthPx } = computeEffectiveFontSize(ctx, fullText, style, w);

  ctx.save();
  ctx.translate(anchorX, anchorY);
  if (style.rotation !== 0) {
    ctx.rotate((style.rotation * Math.PI) / 180);
  }

  // Optional max-width bounding guide when dragging or adjusting layout
  if (options?.showMaxWidthBox) {
    const maxWidthPx = (style.maxWidthPercent / 100) * w;
    const boxH = fontSizePx * 1.65;
    let boxLeft = -maxWidthPx / 2;
    if (style.textAlign === 'right') boxLeft = -maxWidthPx;
    if (style.textAlign === 'left') boxLeft = 0;

    ctx.save();
    ctx.strokeStyle = 'rgba(15, 76, 92, 0.55)';
    ctx.fillStyle = 'rgba(15, 76, 92, 0.05)';
    ctx.lineWidth = Math.max(1, 1.2 * scale);
    ctx.setLineDash([5 * scale, 4 * scale]);
    ctx.fillRect(boxLeft, -boxH / 2, maxWidthPx, boxH);
    ctx.strokeRect(boxLeft, -boxH / 2, maxWidthPx, boxH);

    // Subtle anchor crosshair dot
    ctx.setLineDash([]);
    ctx.fillStyle = '#0F4C5C';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(3, 4 * scale), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Render text
  ctx.direction = resolveTextDirection(fullText, style.direction);
  ctx.font = buildCanvasFont(fontSizePx, style);
  ctx.textAlign = style.textAlign;
  ctx.textBaseline = 'middle';

  if (style.shadowEnabled) {
    ctx.shadowColor = style.shadowColor;
    ctx.shadowBlur = style.shadowBlur * scale;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(1, 2 * scale);
  } else {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
  }

  if (style.strokeEnabled && style.strokeWidth > 0) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = style.strokeWidth * 2 * scale;
    ctx.strokeStyle = style.strokeColor;
    ctx.strokeText(fullText, 0, 0);
  }

  ctx.fillStyle = style.color;
  ctx.fillText(fullText, 0, 0);

  // Subtle selection outline around actual rendered text when hovered/active
  if (options?.showGuides && !options?.showMaxWidthBox) {
    const padX = Math.max(8, 12 * scale);
    const padY = Math.max(6, 10 * scale);
    const boxW = textWidthPx + padX * 2;
    const boxH = fontSizePx * 1.45 + padY;
    let boxLeft = -boxW / 2;
    if (style.textAlign === 'right') boxLeft = -textWidthPx - padX;
    if (style.textAlign === 'left') boxLeft = -padX;

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(15, 76, 92, 0.45)';
    ctx.lineWidth = Math.max(1, 1.2 * scale);
    ctx.setLineDash([4 * scale, 4 * scale]);
    ctx.strokeRect(boxLeft, -boxH / 2, boxW, boxH);
  }

  ctx.restore();
}

export interface TightTextOverlayResult {
  pngBytes: Uint8Array;
  widthPx: number;
  heightPx: number;
  /** Horizontal distance from top-left of overlay to the text anchor point */
  anchorOffsetXPx: number;
  /** Vertical distance from top-left of overlay to the text anchor point */
  anchorOffsetYPx: number;
}

/**
 * Renders ONLY the tight transparent bounding box of the guest name as a crisp PNG.
 * Used by the lightweight PDF exporter so the base background image is embedded ONCE
 * and each of the 100+ pages only adds a ~4-8KB crisp Persian text stamp.
 */
export async function renderTightTextOverlayPng(
  rawName: string,
  style: TextStyleConfig,
  renderRefWidth: number
): Promise<TightTextOverlayResult | null> {
  const fullText = formatGuestText(rawName, style).trim();
  if (!fullText) return null;

  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) return null;

  const scale = renderRefWidth / 1000;
  const { fontSizePx, textWidthPx } = computeEffectiveFontSize(
    measureCtx,
    fullText,
    style,
    renderRefWidth
  );

  // Generous safe padding for Nastaliq (Gulzar) swashes, Persian descenders, strokes, and shadows
  const extraFx =
    (style.shadowEnabled ? style.shadowBlur * scale * 2.2 : 0) +
    (style.strokeEnabled ? style.strokeWidth * scale * 2.5 : 0);
  const padX = Math.ceil(fontSizePx * 0.45 + extraFx + 8);
  const padY = Math.ceil(fontSizePx * 0.85 + extraFx + 8);

  const localLeft =
    style.textAlign === 'center'
      ? -textWidthPx / 2 - padX
      : style.textAlign === 'right'
        ? -textWidthPx - padX
        : -padX;
  const localRight =
    style.textAlign === 'center'
      ? textWidthPx / 2 + padX
      : style.textAlign === 'right'
        ? padX
        : textWidthPx + padX;
  const localTop = -fontSizePx * 0.85 - padY;
  const localBottom = fontSizePx * 0.85 + padY;

  // Transform the 4 corners of the local box by rotation around anchor (0, 0)
  const rad = (style.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const corners = [
    [localLeft, localTop],
    [localRight, localTop],
    [localRight, localBottom],
    [localLeft, localBottom],
  ].map(([cx, cy]) => [cx * cos - cy * sin, cx * sin + cy * cos]);

  const minX = Math.floor(Math.min(...corners.map((c) => c[0])));
  const maxX = Math.ceil(Math.max(...corners.map((c) => c[0])));
  const minY = Math.floor(Math.min(...corners.map((c) => c[1])));
  const maxY = Math.ceil(Math.max(...corners.map((c) => c[1])));

  const widthPx = Math.max(4, maxX - minX);
  const heightPx = Math.max(4, maxY - minY);
  const anchorOffsetXPx = -minX;
  const anchorOffsetYPx = -minY;

  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.save();
  ctx.translate(anchorOffsetXPx, anchorOffsetYPx);
  if (style.rotation !== 0) {
    ctx.rotate(rad);
  }

  ctx.direction = resolveTextDirection(fullText, style.direction);
  ctx.font = buildCanvasFont(fontSizePx, style);
  ctx.textAlign = style.textAlign;
  ctx.textBaseline = 'middle';

  if (style.shadowEnabled) {
    ctx.shadowColor = style.shadowColor;
    ctx.shadowBlur = style.shadowBlur * scale;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(1, 2 * scale);
  }

  if (style.strokeEnabled && style.strokeWidth > 0) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = style.strokeWidth * 2 * scale;
    ctx.strokeStyle = style.strokeColor;
    ctx.strokeText(fullText, 0, 0);
  }

  ctx.fillStyle = style.color;
  ctx.fillText(fullText, 0, 0);
  ctx.restore();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return null;
  const pngBytes = new Uint8Array(await blob.arrayBuffer());

  return {
    pngBytes,
    widthPx,
    heightPx,
    anchorOffsetXPx,
    anchorOffsetYPx,
  };
}
