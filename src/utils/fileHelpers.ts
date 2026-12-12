import { jsPDF } from 'jspdf';
import { VaultDocument } from '../types';
import {
  computeAutoCropRect,
  getMaskZonesForOptions,
  MaskOptions,
  maskSensitiveText,
} from './documentProcessing';

export function formatBytesLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatTodayLabel(): string {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return `${day} ${months[now.getMonth()]} ${now.getFullYear()}`;
}

export function renderDocumentCardToDataUrl(
  doc: VaultDocument,
  masked = false
): string {
  if (!masked && doc.dataUrl && doc.dataUrl.startsWith('data:image/')) {
    return doc.dataUrl;
  }
  if (!masked && doc.pages && doc.pages.length > 0) {
    return doc.pages[0];
  }

  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Clean document sheet background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header band using clean slate #0F172A and crisp orange #EA580C accent bar
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, canvas.width, 96);
  ctx.fillStyle = '#EA580C';
  ctx.fillRect(0, 92, canvas.width, 6);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(
    masked
      ? 'DOC STORE — MASKED VERIFICATION COPY'
      : 'DOC STORE — END-TO-END ENCRYPTED RECORD',
    44,
    58
  );

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 32px sans-serif';
  const displayName = masked ? maskSensitiveText(doc.name) : doc.name;
  ctx.fillText(displayName, 44, 168);

  ctx.fillStyle = '#475569';
  ctx.font = '22px sans-serif';
  ctx.fillText(`Category: ${doc.category}`, 44, 224);
  ctx.fillText(`File Type: ${doc.fileType}   |   Size: ${doc.sizeLabel}`, 44, 264);
  ctx.fillText(`Upload Date: ${doc.uploadDate}`, 44, 304);
  ctx.fillText(`Security: ${doc.storageStatus}`, 44, 344);

  if (doc.metadata) {
    let y = 410;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(44, 376);
    ctx.lineTo(916, 376);
    ctx.stroke();

    if (doc.metadata.holderName) {
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(`Holder: ${doc.metadata.holderName}`, 44, y);
      y += 40;
    }
    if (doc.metadata.docNumber) {
      ctx.fillStyle = '#EA580C';
      ctx.font = 'bold 26px monospace';
      const idNum = masked
        ? maskSensitiveText(doc.metadata.docNumber)
        : doc.metadata.docNumber;
      ctx.fillText(`ID Number: ${idNum}`, 44, y);
      y += 40;
    }
    if (doc.metadata.issuer) {
      ctx.fillStyle = '#475569';
      ctx.font = '20px sans-serif';
      ctx.fillText(`Issuer: ${doc.metadata.issuer}`, 44, y);
    }
  }

  if (masked) {
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(-0.28);
    ctx.fillStyle = 'rgba(234, 88, 12, 0.18)';
    ctx.font = 'bold 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MASKED COPY • PRIVACY PROTECTED', 0, 0);
    ctx.restore();
  }

  return canvas.toDataURL('image/png');
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function detectDocumentContentBounds(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): { minX: number; minY: number; maxX: number; maxY: number } | undefined {
  try {
    // Sample a coarse grid for speed
    const step = Math.max(4, Math.floor(Math.min(width, height) / 60));
    const data = ctx.getImageData(0, 0, width, height).data;

    const sampleLuma = (x: number, y: number) => {
      const idx = (y * width + x) * 4;
      return 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
    };

    // Average outer edge brightness to estimate background
    const cornerLumas = [
      sampleLuma(2, 2),
      sampleLuma(width - 3, 2),
      sampleLuma(2, height - 3),
      sampleLuma(width - 3, height - 3),
    ];
    const bgLuma = cornerLumas.reduce((a, b) => a + b, 0) / 4;

    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    let hits = 0;

    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        const luma = sampleLuma(x, y);
        if (Math.abs(luma - bgLuma) > 28) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
          hits++;
        }
      }
    }

    if (hits > 15 && maxX > minX && maxY > minY) {
      return { minX, minY, maxX, maxY };
    }
  } catch {
    // Ignore CORS or canvas pixel access errors
  }
  return undefined;
}

export async function applyCanvasFilterAndCrop(
  imageSrc: string,
  cssFilter: string,
  autoCrop: boolean
): Promise<string> {
  try {
    const img = await loadImage(imageSrc);
    const origW = img.naturalWidth || 720;
    const origH = img.naturalHeight || 960;

    // Step 1: draw source onto a working canvas for edge/content analysis
    const workCanvas = document.createElement('canvas');
    workCanvas.width = origW;
    workCanvas.height = origH;
    const workCtx = workCanvas.getContext('2d');
    if (!workCtx) return imageSrc;
    workCtx.drawImage(img, 0, 0, origW, origH);

    const detected = autoCrop
      ? detectDocumentContentBounds(workCtx, origW, origH)
      : undefined;
    const rect = computeAutoCropRect(origW, origH, autoCrop, detected);

    // Step 2: render cropped + filtered image capped at 820px max width for cloud efficiency
    const maxWidth = 820;
    const scale = Math.min(1, maxWidth / rect.sw);
    const outCanvas = document.createElement('canvas');
    outCanvas.width = Math.max(1, Math.round(rect.sw * scale));
    outCanvas.height = Math.max(1, Math.round(rect.sh * scale));

    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) return imageSrc;
    outCtx.filter = cssFilter === 'none' ? 'none' : cssFilter;
    outCtx.drawImage(
      workCanvas,
      rect.sx,
      rect.sy,
      rect.sw,
      rect.sh,
      0,
      0,
      outCanvas.width,
      outCanvas.height
    );

    return outCanvas.toDataURL('image/jpeg', 0.8);
  } catch {
    return imageSrc;
  }
}

export async function renderMaskedImageDataUrl(
  imageSrc: string,
  options: MaskOptions,
  sideLabel?: string
): Promise<string> {
  try {
    const img = await loadImage(imageSrc);
    const w = img.naturalWidth || 720;
    const h = img.naturalHeight || 960;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return imageSrc;

    ctx.drawImage(img, 0, 0, w, h);

    // Apply solid privacy mask strips over sensitive areas
    const zones = getMaskZonesForOptions(options);
    for (const z of zones) {
      const rx = Math.round(w * z.xRatio);
      const ry = Math.round(h * z.yRatio);
      const rw = Math.round(w * z.wRatio);
      const rh = Math.round(h * z.hRatio);

      // Clean dark redaction box with orange border
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(rx, ry, rw, rh);

      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = Math.max(2, Math.round(w * 0.004));
      ctx.strokeRect(rx, ry, rw, rh);

      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.max(14, Math.round(rh * 0.42))}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(z.label, rx + rw / 2, ry + rh / 2);
    }

    // Diagonal privacy watermark
    if (options.addWatermark) {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-0.32);
      ctx.fillStyle = 'rgba(234, 88, 12, 0.24)';
      ctx.font = `bold ${Math.max(22, Math.round(w * 0.055))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(
        options.watermarkText || 'MASKED COPY • DOC STORE E2EE',
        0,
        0
      );
      ctx.font = `bold ${Math.max(14, Math.round(w * 0.032))}px monospace`;
      ctx.fillText(`FOR VERIFICATION • ${formatTodayLabel()}`, 0, Math.round(w * 0.065));
      ctx.restore();
    }

    // Bottom stamp badge
    if (sideLabel) {
      const barH = Math.max(28, Math.round(h * 0.055));
      ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
      ctx.fillRect(0, h - barH, w, barH);
      ctx.fillStyle = '#FB923C';
      ctx.font = `bold ${Math.max(11, Math.round(barH * 0.45))}px sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `MASKED ${sideLabel.toUpperCase()} • E2EE`,
        12,
        h - barH / 2,
        Math.max(40, w - 24)
      );
    }

    return canvas.toDataURL('image/jpeg', 0.85);
  } catch {
    return imageSrc;
  }
}

export async function generateMaskedPagesForDocument(
  doc: VaultDocument,
  options: MaskOptions
): Promise<string[]> {
  const rawPages =
    doc.pages && doc.pages.length > 0
      ? doc.pages
      : doc.dataUrl && doc.dataUrl.startsWith('data:image/')
      ? [doc.dataUrl]
      : [];

  if (rawPages.length === 0) {
    return [renderDocumentCardToDataUrl(doc, true)];
  }

  const results: string[] = [];
  for (let i = 0; i < rawPages.length; i++) {
    const label =
      rawPages.length === 2
        ? i === 0
          ? 'Front Side'
          : 'Back Side'
        : `Page ${i + 1}`;
    const masked = await renderMaskedImageDataUrl(rawPages[i], options, label);
    results.push(masked);
  }
  return results;
}

export async function buildDocumentPdfBlob(
  doc: VaultDocument,
  mode: 'original' | 'masked',
  maskOptions: MaskOptions
): Promise<{ blob: Blob; filename: string }> {
  const baseName = doc.name.replace(/\.[^/.]+$/, '');
  const filename =
    mode === 'masked' ? `${baseName}_MASKED.pdf` : `${baseName}.pdf`;

  // If user uploaded an exact raw PDF file and requests "original" as-is PDF
  if (
    mode === 'original' &&
    doc.dataUrl &&
    doc.dataUrl.startsWith('data:application/pdf')
  ) {
    const res = await fetch(doc.dataUrl);
    const blob = await res.blob();
    return { blob, filename };
  }

  const pageSources =
    mode === 'masked'
      ? await generateMaskedPagesForDocument(doc, maskOptions)
      : doc.pages && doc.pages.length > 0
      ? doc.pages
      : doc.dataUrl && doc.dataUrl.startsWith('data:image/')
      ? [doc.dataUrl]
      : [renderDocumentCardToDataUrl(doc, false)];

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 28;
  const maxW = pageWidth - margin * 2;
  const maxH = pageHeight - margin * 2 - 42;

  for (let i = 0; i < pageSources.length; i++) {
    if (i > 0) pdf.addPage();

    // Header strip on every PDF page
    pdf.setFillColor(234, 88, 12); // #EA580C
    pdf.rect(0, 0, pageWidth, 34, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(10);
    const headerTitle =
      mode === 'masked'
        ? `DOC STORE • MASKED COPY (${i + 1}/${pageSources.length})`
        : `DOC STORE • END-TO-END ENCRYPTED PDF (${i + 1}/${pageSources.length})`;
    pdf.text(headerTitle, margin, 21);

    const src = pageSources[i];
    if (src.startsWith('data:image/')) {
      try {
        const img = await loadImage(src);
        const iw = img.naturalWidth || 720;
        const ih = img.naturalHeight || 960;
        const ratio = Math.min(maxW / iw, maxH / ih);
        const drawW = iw * ratio;
        const drawH = ih * ratio;
        const drawX = (pageWidth - drawW) / 2;
        const drawY = 48;
        const format = src.startsWith('data:image/png') ? 'PNG' : 'JPEG';
        pdf.addImage(src, format, drawX, drawY, drawW, drawH);
      } catch {
        pdf.setTextColor(15, 23, 42);
        pdf.setFontSize(14);
        pdf.text(doc.name, margin, 72);
      }
    }
  }

  const blob = pdf.output('blob');
  return { blob, filename };
}

export async function triggerDocumentDownload(
  doc: VaultDocument,
  mode: 'original' | 'masked' = 'original',
  maskOptions: MaskOptions = {
    maskIdNumberZone: true,
    maskPersonalDetailsZone: false,
    addWatermark: true,
  }
): Promise<string> {
  const { blob, filename } = await buildDocumentPdfBlob(doc, mode, maskOptions);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  return filename;
}

export async function shareDocumentFile(
  doc: VaultDocument,
  mode: 'original' | 'masked',
  maskOptions: MaskOptions
): Promise<{ method: 'native-share' | 'download'; filename: string }> {
  const { blob, filename } = await buildDocumentPdfBlob(doc, mode, maskOptions);
  const file = new File([blob], filename, { type: 'application/pdf' });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: filename,
        text:
          mode === 'masked'
            ? `Masked Copy of ${doc.name} (DOC STORE End-to-End Encrypted)`
            : `${doc.name} (DOC STORE End-to-End Encrypted PDF)`,
        files: [file],
      });
      return { method: 'native-share', filename };
    } catch (err) {
      // User dismissed share sheet or browser blocked share; fallback to download
      if ((err as { name?: string })?.name === 'AbortError') {
        throw err;
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  return { method: 'download', filename };
}
