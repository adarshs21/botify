function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load generated image for export."));
    img.src = src;
  });
}

function drawFramedBot(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  size: number,
  background: string,
  offsetY = 0,
  rotationRad = 0,
  scale = 1,
) {
  ctx.clearRect(0, 0, size, size);

  // Backdrop fill
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, size, size);

  // Subtle studio highlight matching the UI card
  const gloss = ctx.createLinearGradient(0, 0, size, size);
  gloss.addColorStop(0, "rgba(255, 255, 255, 0.35)");
  gloss.addColorStop(0.45, "rgba(255, 255, 255, 0)");
  gloss.addColorStop(1, "rgba(0, 0, 0, 0.05)");
  ctx.fillStyle = gloss;
  ctx.fillRect(0, 0, size, size);

  // Centered image draw preserving aspect ratio
  const pad = size * 0.08;
  const maxDim = size - pad * 2;
  const aspect = img.width && img.height ? img.width / img.height : 1;
  const drawW = aspect >= 1 ? maxDim : maxDim * aspect;
  const drawH = aspect >= 1 ? maxDim / aspect : maxDim;

  ctx.save();
  ctx.translate(size / 2, size / 2 + offsetY);
  ctx.rotate(rotationRad);
  ctx.scale(scale, scale);

  // Rounded clip so opaque generated backgrounds blend neatly
  const r = size * 0.09;
  const x = -drawW / 2;
  const y = -drawH / 2;
  ctx.beginPath();
  ctx.roundRect(x, y, drawW, drawH, r);
  ctx.closePath();
  ctx.clip();

  ctx.drawImage(img, x, y, drawW, drawH);
  ctx.restore();
}

export async function renderBotPngBlob(imageUrl: string, background: string): Promise<Blob> {
  const img = await loadImage(imageUrl);
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");

  drawFramedBot(ctx, img, size, background);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to encode PNG image."));
    }, "image/png");
  });
}

export function canRecordWebm(): boolean {
  return (
    typeof MediaRecorder !== "undefined" &&
    typeof HTMLCanvasElement !== "undefined" &&
    "captureStream" in HTMLCanvasElement.prototype
  );
}

export async function renderAnimatedWebmBlob(imageUrl: string, background: string): Promise<Blob> {
  if (!canRecordWebm()) {
    throw new Error("Animated video export is not supported in this browser.");
  }

  const img = await loadImage(imageUrl);
  const size = 720;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable.");

  const mimeCandidates = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  const mimeType = mimeCandidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
  const stream = canvas.captureStream(30);
  const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  const done = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType || "video/webm" });
      if (blob.size > 0) resolve(blob);
      else reject(new Error("Recorded video was empty."));
    };
    recorder.onerror = () => reject(new Error("Failed while recording animation."));
  });

  const durationMs = 2400;
  const start = performance.now();
  recorder.start();

  await new Promise<void>((resolve) => {
    function step(now: number) {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      // 2 smooth bounce cycles matching the CSS bounce feel
      const phase = progress * Math.PI * 4;
      const offsetY = Math.sin(phase) * -18;
      const rotation = Math.cos(phase * 0.5) * 0.025;
      const scale = 1 + Math.sin(phase) * 0.02;

      drawFramedBot(ctx!, img, size, background, offsetY, rotation, scale);

      if (elapsed < durationMs) {
        requestAnimationFrame(step);
      } else {
        recorder.stop();
        resolve();
      }
    }
    requestAnimationFrame(step);
  });

  return done;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyBotPngToClipboard(imageUrl: string, background: string): Promise<void> {
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    throw new Error("Image clipboard copy is not supported in this browser.");
  }
  const blob = await renderBotPngBlob(imageUrl, background);
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}
