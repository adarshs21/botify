import * as THREE from "three";
import type { BodyFinish, BottomStyle, OutfitStyle } from "./botBlueprint";

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function toTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function drawFabricWeave(ctx: CanvasRenderingContext2D, size: number, alpha = 0.08) {
  ctx.save();
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  for (let y = 0; y < size; y += 6) {
    ctx.fillRect(0, y, size, 1.5);
  }
  ctx.fillStyle = `rgba(0,0,0,${alpha * 0.9})`;
  for (let x = 0; x < size; x += 6) {
    ctx.fillRect(x, 0, 1.5, size);
  }
  ctx.restore();
}

function drawHibiscusFlower(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  strokeColor: string,
  fillColor?: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-r * 0.45, -r * 0.4, -r * 0.55, -r, 0, -r);
    ctx.bezierCurveTo(r * 0.55, -r, r * 0.45, -r * 0.4, 0, 0);
    if (fillColor) {
      ctx.fillStyle = fillColor;
      ctx.fill();
    }
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = Math.max(1.5, r * 0.07);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
  ctx.fillStyle = strokeColor;
  ctx.fill();
  ctx.restore();
}

export function createBodyFinishTexture(
  finish: BodyFinish,
  baseColor: string,
): THREE.CanvasTexture | null {
  if (finish === "classic_green" || finish === "matte_clay") {
    return null;
  }

  const size = 512;
  const [canvas, ctx] = makeCanvas(size);

  if (finish === "soccer_ball") {
    ctx.fillStyle = "#f4f6f5";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#1d2022";
    const cols = 6;
    const rows = 4;
    const stepX = size / cols;
    const stepY = size / rows;
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        if ((r + c) % 2 === 0) {
          const cx = c * stepX + (r % 2 ? stepX * 0.5 : 0);
          const cy = r * stepY;
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3;
            const px = cx + Math.cos(a) * 24;
            const py = cy + Math.sin(a) * 24;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    return toTexture(canvas);
  }

  if (finish === "circuit_glow") {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, "#12345c");
    grad.addColorStop(1, "#2a8df0");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = "#7cf2ff";
    ctx.lineWidth = 3;
    for (let i = 0; i < 38; i++) {
      const x = ((i * 73) % (size - 40)) + 20;
      const y = ((i * 137) % (size - 40)) + 20;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 36, y);
      ctx.lineTo(x + 54, y + (i % 2 === 0 ? 28 : -28));
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#bdf9ff";
      ctx.fill();
    }
    return toTexture(canvas);
  }

  // travel_stickers
  ctx.fillStyle = baseColor || "#6e4e37";
  ctx.fillRect(0, 0, size, size);
  drawFabricWeave(ctx, size, 0.05);

  const stamps = [
    { x: 110, y: 140, color: "#d6453a", text: "TOKYO" },
    { x: 280, y: 200, color: "#2b5aa6", text: "LONDON" },
    { x: 180, y: 340, color: "#2a8756", text: "NEW YORK" },
    { x: 370, y: 360, color: "#d69e2e", text: "MADRID" },
  ];
  for (const s of stamps) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(-0.2);
    ctx.fillStyle = "#f9f6ee";
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-58, -32, 116, 64, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = s.color;
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(s.text, 0, 0);
    ctx.restore();
  }
  return toTexture(canvas);
}

export function createOutfitTexture(
  outfit: OutfitStyle,
  primary: string,
  accent: string,
): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size);

  // Cylinder UV wraps 0..1 around circumference. Front of bot faces +Z -> center x = 256.
  const cx = size * 0.5;

  if (outfit === "blazer_tie") {
    ctx.fillStyle = primary || "#787570";
    ctx.fillRect(0, 0, size, size);
    drawFabricWeave(ctx, size, 0.07);

    // Shirt V-opening in center front
    ctx.fillStyle = "#efe5dc";
    ctx.beginPath();
    ctx.moveTo(cx - 56, 0);
    ctx.lineTo(cx + 56, 0);
    ctx.lineTo(cx + 18, size);
    ctx.lineTo(cx - 18, size);
    ctx.closePath();
    ctx.fill();

    // Blazer lapels
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.beginPath();
    ctx.moveTo(cx - 56, 0);
    ctx.lineTo(cx - 88, 120);
    ctx.lineTo(cx - 18, 250);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 56, 0);
    ctx.lineTo(cx + 88, 120);
    ctx.lineTo(cx + 18, 250);
    ctx.closePath();
    ctx.fill();

    // Striped tie
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - 14, 18);
    ctx.lineTo(cx + 14, 18);
    ctx.lineTo(cx + 22, 340);
    ctx.lineTo(cx, 395);
    ctx.lineTo(cx - 22, 340);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = accent || "#1b4d89";
    ctx.fillRect(cx - 30, 0, 60, 420);
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 6;
    for (let y = 0; y < 440; y += 26) {
      ctx.beginPath();
      ctx.moveTo(cx - 34, y);
      ctx.lineTo(cx + 34, y - 34);
      ctx.stroke();
    }
    ctx.restore();

    // Buttons
    ctx.fillStyle = "#2b2c2e";
    for (const y of [290, 380]) {
      ctx.beginPath();
      ctx.arc(cx + 34, y, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    return toTexture(canvas);
  }

  if (outfit === "tshirt_graphic") {
    ctx.fillStyle = primary || "#232528";
    ctx.fillRect(0, 0, size, size);
    drawFabricWeave(ctx, size, 0.05);

    // Star + 1UP / Bot emblem
    ctx.save();
    ctx.translate(cx, 200);
    ctx.fillStyle = accent || "#f5c542";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 52 : 22;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent || "#f5c542";
    ctx.font = "900 42px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("1UP", 0, 108);
    ctx.restore();
    return toTexture(canvas);
  }

  if (outfit === "hawaiian_shirt") {
    ctx.fillStyle = primary || "#3c74d6";
    ctx.fillRect(0, 0, size, size);
    drawFabricWeave(ctx, size, 0.05);
    const spots = [
      [75, 90],
      [190, 160],
      [330, 110],
      [440, 190],
      [110, 300],
      [270, 360],
      [410, 370],
      [60, 440],
    ];
    for (const [x, y] of spots) {
      drawHibiscusFlower(ctx, x, y, 48, "rgba(255,255,255,0.45)", "rgba(255,255,255,0.38)");
    }
    // Button placket
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.fillRect(cx - 5, 0, 10, size);
    ctx.fillStyle = "#1a1c1e";
    for (let y = 55; y < size; y += 90) {
      ctx.beginPath();
      ctx.arc(cx, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    return toTexture(canvas);
  }

  if (outfit === "zip_hoodie") {
    ctx.fillStyle = primary || "#242629";
    ctx.fillRect(0, 0, size, size);
    drawFabricWeave(ctx, size, 0.07);
    // Grey V-collar inner
    ctx.fillStyle = "#9aa0a6";
    ctx.beginPath();
    ctx.moveTo(cx - 64, 0);
    ctx.lineTo(cx + 64, 0);
    ctx.lineTo(cx, 120);
    ctx.closePath();
    ctx.fill();
    // Zipper track
    ctx.fillStyle = "#d9dee3";
    ctx.fillRect(cx - 6, 105, 12, size - 105);
    ctx.fillStyle = "#f2f4f7";
    ctx.fillRect(cx - 12, 125, 24, 34);
    return toTexture(canvas);
  }

  if (outfit === "overalls") {
    ctx.fillStyle = "#7c8085";
    ctx.fillRect(0, 0, size, size);
    drawFabricWeave(ctx, size, 0.08);
    // Denim bib + lower
    ctx.fillStyle = primary || "#2558b8";
    ctx.fillRect(0, 210, size, size - 210);
    ctx.fillRect(cx - 88, 70, 176, 150);
    // Straps
    ctx.fillRect(cx - 82, 0, 28, 80);
    ctx.fillRect(cx + 54, 0, 28, 80);
    // Gold clasps
    ctx.fillStyle = "#e6b83a";
    ctx.beginPath();
    ctx.arc(cx - 68, 86, 11, 0, Math.PI * 2);
    ctx.arc(cx + 68, 86, 11, 0, Math.PI * 2);
    ctx.fill();
    return toTexture(canvas);
  }

  if (outfit === "denim_dress") {
    ctx.fillStyle = primary || "#4570ad";
    ctx.fillRect(0, 0, size, size);
    drawFabricWeave(ctx, size, 0.08);
    // Center buttons
    ctx.fillStyle = "#e8ecef";
    for (let y = 45; y < size; y += 72) {
      ctx.beginPath();
      ctx.arc(cx, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    // Red embroidered flowers on skirt corners
    drawHibiscusFlower(ctx, cx - 105, 360, 28, "#8c1515", "#e0312b");
    drawHibiscusFlower(ctx, cx + 105, 360, 28, "#8c1515", "#e0312b");
    return toTexture(canvas);
  }

  if (outfit === "astronaut_suit") {
    ctx.fillStyle = primary || "#eaedf0";
    ctx.fillRect(0, 0, size, size);
    drawFabricWeave(ctx, size, 0.06);
    // Chest control module
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#cfd5dc";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(cx - 75, 130, 150, 120, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#222428";
    ctx.beginPath();
    ctx.arc(cx - 26, 190, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f26b3a";
    ctx.fillRect(cx + 18, 165, 38, 14);
    ctx.fillStyle = "#3a8ff2";
    ctx.fillRect(cx + 18, 192, 26, 14);
    return toTexture(canvas);
  }

  // sweater / scarf_jersey
  ctx.fillStyle = primary || "#d4793b";
  ctx.fillRect(0, 0, size, size);
  drawFabricWeave(ctx, size, 0.09);
  if (outfit === "scarf_jersey") {
    ctx.fillStyle = accent || "#d95638";
    ctx.fillRect(0, 0, size, 120);
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    for (let y = 18; y < 110; y += 24) {
      ctx.fillRect(0, y, size, 5);
    }
  }
  return toTexture(canvas);
}

export function createBottomTexture(
  bottom: BottomStyle,
  color: string,
): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size);

  if (bottom === "floral_shorts") {
    ctx.fillStyle = color || "#c82d26";
    ctx.fillRect(0, 0, size, size);
    drawFabricWeave(ctx, size, 0.06);
    const coords = [
      [80, 120],
      [210, 260],
      [340, 140],
      [440, 320],
      [120, 410],
      [320, 430],
    ];
    for (const [x, y] of coords) {
      drawHibiscusFlower(ctx, x, y, 56, "#ffffff");
    }
    return toTexture(canvas);
  }

  ctx.fillStyle = color || "#344966";
  ctx.fillRect(0, 0, size, size);
  drawFabricWeave(ctx, size, 0.08);
  return toTexture(canvas);
}

export function createBeachBallTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size);
  const colors = ["#e03e36", "#f2cf5b", "#2a6ed3", "#f7f5ed"];
  const stripeW = size / colors.length;
  colors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(i * stripeW, 0, stripeW + 1, size);
  });
  ctx.fillStyle = "#e03e36";
  ctx.fillRect(0, 0, size, 55);
  ctx.fillRect(0, size - 55, size, 55);
  return toTexture(canvas);
}

export function createPoolFloatTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = makeCanvas(size);
  ctx.fillStyle = "#f4f6f7";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#d9342c";
  for (let x = -size; x < size * 2; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 48, 0);
    ctx.lineTo(x + 170, size);
    ctx.lineTo(x + 122, size);
    ctx.closePath();
    ctx.fill();
  }
  return toTexture(canvas);
}
