/** Longest side, in pixels, a stored product photo may have. */
export const MAX_PHOTO_SIDE = 1600;
/** Encoder quality (0–1). WebP at 0.8 looks like JPEG at ~0.85 but is much smaller. */
const QUALITY = 0.8;

/** Shrinks a photo's size to fit MAX_PHOTO_SIDE, keeping its proportions; never enlarges. */
export function fitWithin(width: number, height: number, max = MAX_PHOTO_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Re-saves a photo smaller before upload, to keep stored bytes down. It resizes to
 * MAX_PHOTO_SIDE, then encodes as WebP (25–35% smaller than JPEG at the same quality),
 * falling back to JPEG on browsers that can't make WebP. Returns whichever is smallest —
 * and the original file if it cannot be read or would not get smaller.
 */
/** Draws a subtle repeated/anchored watermark in the bottom-right so photos are hard to reuse. */
function drawWatermark(ctx: CanvasRenderingContext2D, width: number, height: number, text: string) {
  const fontSize = Math.max(14, Math.round(Math.min(width, height) * 0.045));
  ctx.save();
  ctx.font = `600 ${fontSize}px Manrope, Arial, sans-serif`;
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  const pad = Math.round(fontSize * 0.6);
  // Dark shadow + light text so it stays legible on both light and dark photos.
  ctx.shadowColor = "rgba(0,0,0,0.55)";
  ctx.shadowBlur = Math.round(fontSize * 0.25);
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = 1;
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.fillText(text, width - pad, height - pad);
  ctx.restore();
}

export async function compressImage(file: File, opts?: { watermark?: string | undefined }): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const { width, height } = fitWithin(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const mark = opts?.watermark?.trim();
    if (mark) drawWatermark(ctx, width, height, mark);

    // Prefer WebP; a browser without WebP support returns a non-WebP blob, which we ignore.
    const webp = await encode(canvas, "image/webp", QUALITY);
    const jpeg = await encode(canvas, "image/jpeg", QUALITY);
    const candidates = [
      webp && webp.type === "image/webp" ? { blob: webp, ext: "webp" } : null,
      jpeg ? { blob: jpeg, ext: "jpg" } : null,
    ].filter((c): c is { blob: Blob; ext: string } => c !== null);
    if (candidates.length === 0) return file;

    const best = candidates.reduce((a, b) => (b.blob.size < a.blob.size ? b : a));
    // Keep the original only when it is smaller AND no watermark was requested (the original
    // has no watermark, so if one was asked for we must return the drawn version).
    if (!mark && best.blob.size >= file.size) return file;
    const base = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([best.blob], `${base}.${best.ext}`, { type: best.blob.type });
  } catch {
    return file;
  }
}
