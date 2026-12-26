/**
 * Client-side Canvas preprocessing for photographed textbook index pages:
 * 1. Upscales small photos for sharper Tesseract character recognition
 * 2. Converts to high-contrast grayscale (white paper, crisp dark ink)
 * 3. Splits 2-column indexes down the vertical center gutter so left & right
 *    chapters are NEVER glued together on the same line!
 */

export type ColumnLayout = 'auto' | 'single' | 'double';

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode uploaded image.'));
    img.src = dataUrl;
  });
}

function enhanceCanvas(ctx: CanvasRenderingContext2D, width: number, height: number): ImageData {
  const imageData = ctx.getImageData(0, 0, width, height);
  const d = imageData.data;

  // First pass: estimate page luminance percentiles
  let sum = 0;
  const count = width * height;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    sum += lum;
  }
  const mean = sum / Math.max(1, count);
  const threshold = Math.min(200, Math.max(95, mean * 0.88));

  // Second pass: crisp high-contrast soft thresholding (preserves anti-aliased strokes)
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    let out: number;
    if (lum > threshold + 28) out = 255;
    else if (lum < threshold - 38) out = 18;
    else {
      out = Math.round(((lum - (threshold - 38)) / 66) * 237 + 18);
    }
    d[i] = out;
    d[i + 1] = out;
    d[i + 2] = out;
    d[i + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);
  return imageData;
}

/**
 * Checks whether the middle strip (38%..62% X) contains a clean white gutter
 * or a thin vertical dividing rule indicating a 2-column textbook layout.
 */
function detectTwoColumnSplitX(imageData: ImageData, width: number, height: number): number | null {
  if (width < 450) return null;
  const d = imageData.data;
  const startX = Math.floor(width * 0.38);
  const endX = Math.floor(width * 0.62);
  const sampleStepY = Math.max(1, Math.floor(height / 300));
  const yStart = Math.floor(height * 0.12);
  const yEnd = Math.floor(height * 0.9);

  let bestWhiteX = -1;
  let minDarkRatio = 1;
  let bestRuleX = -1;
  let maxDarkRatio = 0;
  let avgDarkRatio = 0;
  let colsChecked = 0;

  for (let x = startX; x <= endX; x++) {
    let dark = 0;
    let total = 0;
    for (let y = yStart; y < yEnd; y += sampleStepY) {
      const idx = (y * width + x) * 4;
      if (d[idx] < 180) dark += 1;
      total += 1;
    }
    const ratio = dark / Math.max(1, total);
    avgDarkRatio += ratio;
    colsChecked += 1;
    if (ratio < minDarkRatio) {
      minDarkRatio = ratio;
      bestWhiteX = x;
    }
    if (ratio > maxDarkRatio) {
      maxDarkRatio = ratio;
      bestRuleX = x;
    }
  }

  avgDarkRatio /= Math.max(1, colsChecked);
  // Ruled 2-column textbook divider (solid vertical line in the middle strip)
  if (bestRuleX > 0 && maxDarkRatio > 0.65 && maxDarkRatio > avgDarkRatio * 2.8) {
    return bestRuleX;
  }
  // Clean white gutter noticeably emptier than surrounding text columns
  if (bestWhiteX > 0 && minDarkRatio < 0.045 && avgDarkRatio > 0.06) {
    return bestWhiteX;
  }
  return null;
}

function cropToDataUrl(
  source: HTMLCanvasElement,
  sx: number,
  sw: number
): string {
  const c = document.createElement('canvas');
  c.width = sw;
  c.height = source.height;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(source, sx, 0, sw, source.height, 0, 0, sw, source.height);
  return c.toDataURL('image/png');
}

export async function prepareIndexImages(
  dataUrl: string,
  layout: ColumnLayout
): Promise<{ images: string[]; detectedColumns: 1 | 2 }> {
  const img = await loadImage(dataUrl);
  const maxWidth = 2000;
  const minWidth = 1400;
  let targetW = img.width;
  if (targetW > maxWidth) targetW = maxWidth;
  else if (targetW < minWidth) targetW = Math.min(maxWidth, Math.round(targetW * 1.6));
  const scale = targetW / Math.max(1, img.width);
  const targetH = Math.round(img.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const enhanced = enhanceCanvas(ctx, targetW, targetH);

  if (layout === 'single') {
    return { images: [canvas.toDataURL('image/png')], detectedColumns: 1 };
  }

  const autoSplit = detectTwoColumnSplitX(enhanced, targetW, targetH);
  if (layout === 'double' || autoSplit !== null) {
    const splitX = autoSplit ?? Math.floor(targetW / 2);
    const pad = 6;
    const left = cropToDataUrl(canvas, 0, Math.max(1, splitX - pad));
    const right = cropToDataUrl(canvas, Math.min(targetW - 1, splitX + pad), Math.max(1, targetW - splitX - pad));
    return { images: [left, right], detectedColumns: 2 };
  }

  return { images: [canvas.toDataURL('image/png')], detectedColumns: 1 };
}
