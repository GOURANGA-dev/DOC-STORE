export interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/**
 * Computes an auto-crop rectangle. When `detectFromPixels` finds non-uniform document
 * margins on a light/dark background, it trims outer background borders; otherwise
 * it applies a safe 6% document-frame inset crop matching the scanner corner guides.
 */
export function computeAutoCropRect(
  width: number,
  height: number,
  enabled: boolean,
  detectedBounds?: { minX: number; minY: number; maxX: number; maxY: number }
): CropRect {
  if (!enabled || width <= 0 || height <= 0) {
    return { sx: 0, sy: 0, sw: width, sh: height };
  }

  if (detectedBounds) {
    const bw = detectedBounds.maxX - detectedBounds.minX;
    const bh = detectedBounds.maxY - detectedBounds.minY;
    // Only use detected bounds if they form a plausible document (>= 35% of frame)
    if (bw >= width * 0.35 && bh >= height * 0.35) {
      const padX = Math.round(bw * 0.02);
      const padY = Math.round(bh * 0.02);
      const sx = Math.max(0, detectedBounds.minX - padX);
      const sy = Math.max(0, detectedBounds.minY - padY);
      const maxEx = Math.min(width, detectedBounds.maxX + padX);
      const maxEy = Math.min(height, detectedBounds.maxY + padY);
      return {
        sx,
        sy,
        sw: Math.max(1, maxEx - sx),
        sh: Math.max(1, maxEy - sy),
      };
    }
  }

  // Fallback aligned with viewfinder guide inset (6% horizontal, 5% vertical)
  const insetX = Math.round(width * 0.06);
  const insetY = Math.round(height * 0.05);
  return {
    sx: insetX,
    sy: insetY,
    sw: Math.max(1, width - insetX * 2),
    sh: Math.max(1, height - insetY * 2),
  };
}

/**
 * Masks sensitive numbers (Aadhaar 12-digit, phone 10-digit, PAN, generic long IDs),
 * preserving only the final 4 characters.
 */
export function maskSensitiveText(value: string): string {
  if (!value) return '';
  return value.replace(/[A-Z0-9]{6,}|\d[\d\s-]{5,}\d/g, (match) => {
    const compact = match.replace(/[\s-]/g, '');
    if (compact.length <= 4) return 'XXXX';
    const visibleTail = compact.slice(-4);
    const maskedHead = 'X'.repeat(Math.max(4, compact.length - 4));
    // Format in groups of 4 for readability if numeric 12-digit
    if (/^\d{12}$/.test(compact)) {
      return `XXXX XXXX ${visibleTail}`;
    }
    return `${maskedHead}${visibleTail}`;
  });
}

export interface MaskZone {
  xRatio: number;
  yRatio: number;
  wRatio: number;
  hRatio: number;
  label: string;
}

export interface MaskOptions {
  maskIdNumberZone: boolean;
  maskPersonalDetailsZone: boolean;
  addWatermark: boolean;
  watermarkText?: string;
}

export function getMaskZonesForOptions(options: MaskOptions): MaskZone[] {
  const zones: MaskZone[] = [];
  if (options.maskIdNumberZone) {
    // Primary ID number strip (lower-center band common on Aadhaar/ID cards)
    zones.push({
      xRatio: 0.14,
      yRatio: 0.68,
      wRatio: 0.72,
      hRatio: 0.14,
      label: 'XXXX XXXX ****',
    });
  }
  if (options.maskPersonalDetailsZone) {
    // Secondary details band (DOB / address / secondary ID fields)
    zones.push({
      xRatio: 0.32,
      yRatio: 0.42,
      wRatio: 0.56,
      hRatio: 0.16,
      label: 'REDACTED',
    });
  }
  return zones;
}
