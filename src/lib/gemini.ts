import { GoogleGenAI } from "@google/genai";

export type GeminiModelId =
  | "gemini-3.5-flash-lite"
  | "gemini-3.5-flash"
  | "gemini-3.8-flash"
  | "gemini-3.1-flash-image"
  | "gemini-3.1-flash-lite-image"
  | "gemini-3-pro-image"
  | "gemini-2.5-flash-image";

export interface GeminiModelOption {
  id: GeminiModelId;
  label: string;
  badge: string;
  mode: "image" | "svg";
  description: string;
}

export const GEMINI_MODELS: GeminiModelOption[] = [
  {
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash Lite (SVG)",
    badge: "Free Tier",
    mode: "svg",
    description: "Fast expressive SVG bot emojis (works on Free Tier)",
  },
  {
    id: "gemini-3.5-flash",
    label: "Gemini 3.5 Flash (SVG)",
    badge: "Detailed",
    mode: "svg",
    description: "Detailed layered SVG bot emojis",
  },
  {
    id: "gemini-3.8-flash",
    label: "Gemini 3.8 Flash (SVG)",
    badge: "Latest",
    mode: "svg",
    description: "Latest Flash SVG bot emojis",
  },
  {
    id: "gemini-3.1-flash-image",
    label: "Gemini 3.1 Flash Image",
    badge: "3D Image",
    mode: "image",
    description: "Nano Banana 2 raster image model (requires image quota)",
  },
  {
    id: "gemini-3.1-flash-lite-image",
    label: "Gemini 3.1 Flash Lite Image",
    badge: "Fast Image",
    mode: "image",
    description: "Ultra-fast raster image model (requires image quota)",
  },
  {
    id: "gemini-2.5-flash-image",
    label: "Gemini 2.5 Flash Image",
    badge: "Image",
    mode: "image",
    description: "Native raster image model (requires image quota)",
  },
  {
    id: "gemini-3-pro-image",
    label: "Gemini 3 Pro Image",
    badge: "Pro Image",
    mode: "image",
    description: "High-detail reasoning image model (requires image quota)",
  },
];

const API_KEY_STORAGE_KEY = "botify_gemini_api_key";

export function getEnvApiKey(): string {
  return (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim() ?? "";
}

export function getStoredApiKey(): string {
  try {
    return localStorage.getItem(API_KEY_STORAGE_KEY)?.trim() ?? "";
  } catch {
    return "";
  }
}

export function saveStoredApiKey(apiKey: string): void {
  try {
    const trimmed = apiKey.trim();
    if (trimmed) {
      localStorage.setItem(API_KEY_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(API_KEY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage failures in restricted browsing contexts.
  }
}

export function resolveApiKey(explicitKey?: string): string {
  return explicitKey?.trim() || getStoredApiKey() || getEnvApiKey();
}

export interface UploadedImageInput {
  base64Data: string;
  mimeType: string;
}

export interface GenerateEmojiBotParams {
  apiKey?: string;
  model: GeminiModelId;
  mode: "photo" | "prompt";
  prompt: string;
  style: string;
  emojiMood: string;
  backgroundHex: string;
  photo?: UploadedImageInput | null;
  remixFromDataUrl?: string | null;
  remixInstruction?: string;
}

export interface GeneratedEmojiBot {
  imageUrl: string;
  mimeType: string;
  caption?: string;
  model: GeminiModelId;
  isSvg: boolean;
}

function buildCreationPrompt(params: GenerateEmojiBotParams): string {
  const { mode, prompt, style, emojiMood, backgroundHex, remixFromDataUrl, remixInstruction } =
    params;

  const baseDirection = [
    "Design a single, centered, high-craft 3D collectible Android-inspired bot emoji sticker.",
    "Style: tactile matte vinyl / clay 3D render with soft studio rim lighting, expressive oversized eyes, charming proportions, and crisp silhouette.",
    `Vibe / aesthetic: ${style}.`,
    emojiMood ? `Mood / emoji expression to embody: ${emojiMood}.` : "",
    `Background: clean, flat solid ${backgroundHex} backdrop with no clutter, no frames, no borders, and zero text or watermarks.`,
  ]
    .filter(Boolean)
    .join(" ");

  if (remixFromDataUrl && remixInstruction?.trim()) {
    return [
      baseDirection,
      `Keep the same character identity from the reference image, and apply this remix change: ${remixInstruction.trim()}.`,
    ].join(" ");
  }

  if (mode === "photo") {
    const extraTwist = prompt.trim() ? `Additional creative details: ${prompt.trim()}.` : "";
    return [
      baseDirection,
      "Transform the person or subject in the uploaded photo into this adorable 3D bot emoji character, translating their hairstyle, headwear, glasses, outfit colors, facial expression, and personality into bot form.",
      extraTwist,
    ]
      .filter(Boolean)
      .join(" ");
  }

  const userIdea = prompt.trim() || "A cheerful weekend explorer bot with a tiny backpack";
  return `${baseDirection} Character concept: ${userIdea}.`;
}

function parseDataUrl(dataUrl: string): UploadedImageInput | null {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!match) return null;
  return { mimeType: match[1], base64Data: match[2] };
}

function extractAndSanitizeSvg(rawText: string): string | null {
  const match = /<svg[\s\S]*?<\/svg>/i.exec(rawText);
  if (!match) return null;
  // Strip any script tags or inline event handlers from model-generated markup.
  const cleaned = match[0]
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  return cleaned;
}

function formatGeminiError(error: unknown, model: GeminiModelId): string {
  const raw = error instanceof Error ? error.message : String(error ?? "Unknown Gemini error");
  const lower = raw.toLowerCase();

  if (lower.includes("api_key_invalid") || lower.includes("api key not valid")) {
    return "Your Gemini API key looks invalid. Please check it in the API Key settings and try again.";
  }
  if (lower.includes("quota") || lower.includes("429") || lower.includes("resource_exhausted")) {
    return `Quota exceeded for ${model} (image models often require billing on Google AI Studio). Switch to "Gemini 3.5 Flash Lite (SVG)" for Free Tier emoji generation.`;
  }
  if (lower.includes("not found") || lower.includes("404") || lower.includes("not supported")) {
    return `Model "${model}" is unavailable for this API key right now. Try switching to another Gemini model above.`;
  }
  if (lower.includes("safety") || lower.includes("blocked")) {
    return "The prompt or image was filtered by Gemini safety policies. Try adjusting your description.";
  }
  return raw;
}

export async function generateEmojiBot(params: GenerateEmojiBotParams): Promise<GeneratedEmojiBot> {
  const apiKey = resolveApiKey(params.apiKey);
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }

  const modelOption = GEMINI_MODELS.find((m) => m.id === params.model) ?? GEMINI_MODELS[0];
  const ai = new GoogleGenAI({ apiKey });
  const textPrompt = buildCreationPrompt(params);

  const parts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = [];

  if (params.remixFromDataUrl) {
    if (params.remixFromDataUrl.startsWith("data:image/svg+xml")) {
      const rawSvg = decodeURIComponent(params.remixFromDataUrl.split(",")[1] ?? "");
      if (rawSvg) {
        parts.push({ text: `Reference SVG emoji to remix and preserve identity from:\n${rawSvg}` });
      }
    } else {
      const parsed = parseDataUrl(params.remixFromDataUrl);
      if (parsed) {
        parts.push({
          inlineData: {
            data: parsed.base64Data,
            mimeType: parsed.mimeType,
          },
        });
      }
    }
  } else if (params.mode === "photo" && params.photo) {
    parts.push({
      inlineData: {
        data: params.photo.base64Data,
        mimeType: params.photo.mimeType,
      },
    });
  }

  if (modelOption.mode === "svg") {
    const svgPrompt = [
      textPrompt,
      'Instead of a raster image, output ONLY a clean, glossy, layered 512x512 SVG illustration (`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">`).',
      `Include a full-bleed background rect filled with ${params.backgroundHex}, <defs> radial/linear gradients for 3D depth and specular highlights, a soft ground shadow ellipse, cute Android-bot antennae, rounded head and torso, expressive eyes and mouth matching the mood, and detailed themed accessories/props.`,
      "Do NOT include markdown fences, comments, or any text outside `<svg>...</svg>`.",
    ].join(" ");
    parts.push({ text: svgPrompt });

    try {
      const response = await ai.models.generateContent({
        model: params.model,
        contents: [{ role: "user", parts }],
      });
      const rawText = response.text ?? "";
      const svg = extractAndSanitizeSvg(rawText);
      if (!svg) {
        throw new Error("Gemini returned text without a valid <svg> emoji.");
      }
      const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      return {
        imageUrl: encoded,
        mimeType: "image/svg+xml",
        caption: "Vector SVG bot emoji",
        model: params.model,
        isSvg: true,
      };
    } catch (error) {
      throw new Error(formatGeminiError(error, params.model));
    }
  }

  parts.push({ text: textPrompt });

  try {
    const response = await ai.models.generateContent({
      model: params.model,
      contents: [{ role: "user", parts }],
      config: {
        responseModalities: ["TEXT", "IMAGE"],
        imageConfig: {
          aspectRatio: "1:1",
        },
      },
    });

    const responseParts = response.candidates?.[0]?.content?.parts ?? [];
    let imageData: string | undefined;
    let imageMime = "image/png";
    let caption = "";

    for (const part of responseParts) {
      if (part.inlineData?.data) {
        imageData = part.inlineData.data;
        imageMime = part.inlineData.mimeType || "image/png";
      } else if (part.text) {
        caption = part.text.trim();
      }
    }

    if (!imageData) {
      throw new Error(
        caption ||
          "Gemini responded without an image. Try tweaking your prompt or choosing another model.",
      );
    }

    return {
      imageUrl: `data:${imageMime};base64,${imageData}`,
      mimeType: imageMime,
      caption,
      model: params.model,
      isSvg: false,
    };
  } catch (error) {
    throw new Error(formatGeminiError(error, params.model));
  }
}

/**
 * Resizes an uploaded image file on the client so payloads stay compact and fast.
 */
export async function preparePhotoFile(file: File): Promise<{
  previewUrl: string;
  input: UploadedImageInput;
}> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the selected photo."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Selected file is not a valid image."));
    image.src = dataUrl;
  });

  const maxSide = 1024;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context unavailable.");
  }
  ctx.drawImage(img, 0, 0, width, height);

  const mimeType = file.type === "image/png" ? "image/png" : "image/jpeg";
  const resizedUrl = canvas.toDataURL(mimeType, 0.9);
  const parsed = parseDataUrl(resizedUrl);
  if (!parsed) {
    throw new Error("Failed to encode uploaded image.");
  }

  return { previewUrl: resizedUrl, input: parsed };
}
