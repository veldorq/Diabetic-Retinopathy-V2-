import { evaluateImageMetrics, type ImageQualityReport } from './screeningLogic';

/**
 * Lightweight client-side image quality check.
 * Samples luminance strictly inside a central circular region so the normal
 * dark corners surrounding a retinal fundus photo do not trigger false warnings.
 */
export function analyzeImageElement(img: HTMLImageElement): ImageQualityReport {
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;

  const sampleSize = 160;
  const canvas = document.createElement('canvas');
  canvas.width = sampleSize;
  canvas.height = sampleSize;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  if (!ctx || width === 0 || height === 0) {
    return evaluateImageMetrics({
      width,
      height,
      avgBrightness: 128,
      darkPixelRatio: 0,
      brightPixelRatio: 0,
    });
  }

  ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
  const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);

  const cx = sampleSize / 2;
  const cy = sampleSize / 2;
  const radius = sampleSize * 0.36;
  const radiusSq = radius * radius;

  let totalLum = 0;
  let darkCount = 0;
  let brightCount = 0;
  let sampledCount = 0;

  for (let y = 0; y < sampleSize; y++) {
    const dy = y - cy;
    for (let x = 0; x < sampleSize; x++) {
      const dx = x - cx;
      if (dx * dx + dy * dy > radiusSq) continue;

      const idx = (y * sampleSize + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      // Perceived luminance (Rec. 709)
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      totalLum += lum;
      if (lum < 28) darkCount++;
      if (lum > 240) brightCount++;
      sampledCount++;
    }
  }

  const avgBrightness = sampledCount > 0 ? totalLum / sampledCount : 0;
  const darkPixelRatio = sampledCount > 0 ? darkCount / sampledCount : 0;
  const brightPixelRatio = sampledCount > 0 ? brightCount / sampledCount : 0;

  return evaluateImageMetrics({
    width,
    height,
    avgBrightness,
    darkPixelRatio,
    brightPixelRatio,
  });
}

export function loadImageFromDataUrl(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read the selected image file.'));
    img.src = dataUrl;
  });
}
