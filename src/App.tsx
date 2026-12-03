import { ChangeEvent, DragEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import {
  GEMINI_MODELS,
  type GeminiModelId,
  type GeneratedEmojiBot,
  type UploadedImageInput,
  generateEmojiBot,
  getEnvApiKey,
  getStoredApiKey,
  preparePhotoFile,
  resolveApiKey,
  saveStoredApiKey,
} from "./lib/gemini";
import {
  canRecordWebm,
  copyBotPngToClipboard,
  renderAnimatedWebmBlob,
  renderBotPngBlob,
  triggerBlobDownload,
} from "./lib/exportBot";

type Screen = "home" | "studio";
type InputMode = "photo" | "prompt";

interface BotCreation extends GeneratedEmojiBot {
  id: string;
  promptLabel: string;
  style: string;
  emojiMood: string;
  background: string;
  createdAt: number;
}

const styles = ["Cyberpunk", "Retro", "Skateboarder", "Cozy", "Clay 3D", "Pixel Art"];
const swatches = ["#C9F7DA", "#DDE7FF", "#FFD9EA", "#FFE49A", "#1A1C1E"];

const emojiMoods = [
  { emoji: "🥳", label: "Party" },
  { emoji: "😎", label: "Cool" },
  { emoji: "😍", label: "Love" },
  { emoji: "☕", label: "Chill" },
  { emoji: "🤯", label: "Hyped" },
  { emoji: "😴", label: "Sleepy" },
];

const surprisePrompts = [
  "A cheerful weekend explorer bot with a tiny backpack and oversized sneakers",
  "A cozy barista bot holding a steaming oat latte with heart latte art",
  "A neon cyberpunk DJ bot wearing glowing visor shades and headphones",
  "A retro arcade gamer bot cheering with pixel confetti around it",
  "A sleepy pajama bot hugging a plush star pillow on a rainy night",
  "A skateboarder bot wearing a backwards cap and bright green hoodie",
];

const HISTORY_STORAGE_KEY = "botify_recent_creations_v1";

function loadHistory(): BotCreation[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory(items: BotCreation[]): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items.slice(0, 6)));
  } catch {
    // Ignore quota errors for large base64 images; in-memory state still works.
  }
}

function SparkleIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2c.5 5.9 4.1 9.5 10 10-5.9.5-9.5 4.1-10 10-.5-5.9-4.1-9.5-10-10 5.9-.5 9.5-4.1 10-10Z"
        fill="currentColor"
      />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path
        d="M4 10h11M11 5l5 5-5 5"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M8.4 5.5 9.7 3.8h4.6l1.3 1.7H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2h3.4Z"
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <circle cx="12" cy="12.5" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function KeyIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="8.5" cy="14.5" r="4.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <path
        d="M11.8 11.2 19 4m0 0v4m0-4h-4"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      />
    </svg>
  );
}

function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <button
      className="logo"
      type="button"
      onClick={onClick ?? (() => window.scrollTo({ top: 0, behavior: "smooth" }))}
      aria-label="Botify home"
    >
      <span className="logo-mark">
        <span />
        <span />
      </span>
      <span>botify</span>
    </button>
  );
}

function BotMascot({ variant = 0, compact = false }: { variant?: number; compact?: boolean }) {
  return (
    <div
      className={`bot ${compact ? "bot--compact" : ""} bot--variant-${variant % 3}`}
      aria-label="A playful green 3D bot avatar"
      role="img"
    >
      <div className="bot-shadow" />
      <div className="bot-antenna bot-antenna--left" />
      <div className="bot-antenna bot-antenna--right" />
      <div className="bot-head">
        <span className="bot-eye bot-eye--left" />
        <span className="bot-eye bot-eye--right" />
        <span className="bot-smile" />
      </div>
      <div className="bot-body">
        <span className="bot-badge">
          <SparkleIcon />
        </span>
      </div>
      <div className="bot-arm bot-arm--left" />
      <div className="bot-arm bot-arm--right" />
      <div className="bot-leg bot-leg--left" />
      <div className="bot-leg bot-leg--right" />
      <div className="bot-gloss" />
    </div>
  );
}

function Header({ screen, onNavigate }: { screen: Screen; onNavigate: (screen: Screen) => void }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="floating-nav">
      <Logo onClick={() => onNavigate("home")} />
      <nav
        className={menuOpen ? "nav-links nav-links--open" : "nav-links"}
        aria-label="Main navigation"
      >
        <button
          type="button"
          className={screen === "home" ? "is-current" : ""}
          onClick={() => {
            onNavigate("home");
            setMenuOpen(false);
          }}
        >
          About
        </button>
        <button
          type="button"
          className={screen === "studio" ? "is-current" : ""}
          onClick={() => {
            onNavigate("studio");
            setMenuOpen(false);
          }}
        >
          Create
        </button>
      </nav>
      <button
        className="menu-button"
        type="button"
        aria-label="Toggle menu"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(!menuOpen)}
      >
        <span />
        <span />
      </button>
    </header>
  );
}

function Landing({ onStart }: { onStart: () => void }) {
  const steps = [
    [
      "01",
      "Give us a starting point",
      "Upload a favorite photo or describe your emoji character in a few words.",
    ],
    [
      "02",
      "Watch Gemini make magic",
      "Your idea becomes a one-of-a-kind, 3D bot emoji powered by Gemini in seconds.",
    ],
    [
      "03",
      "Dial up the personality",
      "Add an emoji mood, remix the style and colors, or iterate with a twist.",
    ],
    [
      "04",
      "Send it into the world",
      "Copy to clipboard, download as crisp PNG or animated WebM, and share.",
    ],
  ];

  return (
    <main>
      <section className="hero">
        <div className="hero-orb hero-orb--one" />
        <div className="hero-orb hero-orb--two" />
        <p className="eyebrow">
          <SparkleIcon /> Powered by Gemini AI. Your idea. Your bot.
        </p>
        <h1>
          Customize your own
          <span className="hero-title-row">
            <span className="hero-bot-wrap">
              <BotMascot compact />
            </span>
            <span>Android bot</span>
          </span>
        </h1>
        <p className="hero-copy">
          Turn a selfie or a few words into a tiny, wildly expressive 3D emoji character that’s
          entirely yours.
        </p>
        <button className="primary-button" type="button" onClick={onStart}>
          Let&apos;s go <ArrowIcon />
        </button>
        <p className="hero-note">No design skills required</p>
      </section>

      <div className="green-wave" aria-hidden="true">
        <span className="wave-bubble wave-bubble--1" />
        <span className="wave-bubble wave-bubble--2" />
        <span className="wave-bubble wave-bubble--3" />
        <span className="wave-bubble wave-bubble--4" />
      </div>

      <section className="preview-section">
        <div className="preview-intro">
          <p className="section-kicker">Meet your new alter ego</p>
          <h2>
            Big personality.
            <br />
            Tiny green bot.
          </h2>
        </div>
        <div className="showcase-card">
          <div className="showcase-toolbar">
            <span>Preview</span>
            <span className="live-pill">
              <i /> Gemini ready
            </span>
          </div>
          <div className="showcase-canvas">
            <div className="showcase-ring" />
            <BotMascot />
            <span className="float-tag float-tag--top">100% you</span>
            <span className="float-tag float-tag--bottom">
              <SparkleIcon /> AI-made
            </span>
          </div>
          <div className="showcase-caption">
            <div>
              <span>Current vibe</span>
              <strong>Weekend explorer</strong>
            </div>
            <div className="mini-swatches">
              <i />
              <i />
              <i />
            </div>
          </div>
        </div>
      </section>

      <section className="about-section" id="about">
        <div className="about-heading">
          <p className="section-kicker">Easy as one, two, three, four</p>
          <h2>
            From you to bot
            <br />
            in a few taps.
          </h2>
          <p>
            Powered by Google Gemini multimodal image generation and a lot of personality. Each bot
            emoji is made from scratch, just for you.
          </p>
          <button className="secondary-button" type="button" onClick={onStart}>
            Make my bot <ArrowIcon />
          </button>
        </div>
        <div className="steps-list">
          {steps.map(([number, title, text]) => (
            <article className="step-card" key={number}>
              <span className="step-number">{number}</span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <footer>
        <Logo onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} />
        <p>Made for your weird, wonderful self.</p>
        <span>© 2026 Botify</span>
      </footer>
    </main>
  );
}

function ApiKeyModal({
  currentKey,
  hasEnvKey,
  onSave,
  onClose,
}: {
  currentKey: string;
  hasEnvKey: boolean;
  onSave: (key: string) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(currentKey);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="result-modal key-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="key-modal-title"
      >
        <div className="result-header">
          <div>
            <p className="section-kicker">Gemini API Setup</p>
            <h2 id="key-modal-title">Connect your Gemini key</h2>
          </div>
          <button
            className="close-button"
            type="button"
            onClick={onClose}
            aria-label="Close API key settings"
          >
            ×
          </button>
        </div>

        <p className="key-modal-copy">
          Botify runs directly in your browser using Google&apos;s <code>@google/genai</code> SDK.
          Your API key is stored locally in this browser&apos;s <code>localStorage</code> and never
          sent to any third-party server.
        </p>

        {hasEnvKey && !currentKey && (
          <div className="key-env-banner">
            <strong>Environment key detected</strong> (<code>VITE_GEMINI_API_KEY</code>). You can
            generate right away, or paste a custom key below to override it.
          </div>
        )}

        <label className="key-input-label" htmlFor="gemini-api-key-input">
          Gemini API Key
        </label>
        <input
          id="gemini-api-key-input"
          className="key-input"
          type="password"
          placeholder="AIza..."
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          autoFocus
        />

        <p className="key-help-link">
          Need a key?{" "}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
            Get one from Google AI Studio ↗
          </a>
        </p>

        <div className="result-actions">
          <button
            className="download-button"
            type="button"
            onClick={() => {
              onSave(draft.trim());
              onClose();
            }}
          >
            Save API key <span>✓</span>
          </button>
          <button
            className="share-button"
            type="button"
            onClick={() => {
              setDraft("");
              onSave("");
              onClose();
            }}
          >
            Clear saved key <span>×</span>
          </button>
        </div>
      </section>
    </div>
  );
}

function ResultModal({
  creation,
  onClose,
  onRemix,
  isRemixing,
  remixError,
}: {
  creation: BotCreation;
  onClose: () => void;
  onRemix: (instruction: string) => Promise<void>;
  isRemixing: boolean;
  remixError: string | null;
}) {
  const [animated, setAnimated] = useState(true);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copying" | "copied" | "error">("idle");
  const [downloadStatus, setDownloadStatus] = useState<"idle" | "rendering">("idle");
  const [shareStatus, setShareStatus] = useState<"idle" | "shared">("idle");
  const [remixText, setRemixText] = useState("");

  const webmSupported = canRecordWebm();
  const modelMeta = GEMINI_MODELS.find((m) => m.id === creation.model);

  async function handleDownload() {
    if (downloadStatus === "rendering") return;
    setDownloadStatus("rendering");
    try {
      const slug =
        creation.style
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "bot";

      if (animated && webmSupported) {
        const blob = await renderAnimatedWebmBlob(creation.imageUrl, creation.background);
        triggerBlobDownload(blob, `botify-${slug}-emoji.webm`);
      } else {
        const blob = await renderBotPngBlob(creation.imageUrl, creation.background);
        triggerBlobDownload(blob, `botify-${slug}-emoji.png`);
      }
    } finally {
      setDownloadStatus("idle");
    }
  }

  async function handleDownloadSvg() {
    if (!creation.isSvg) return;
    const rawSvg = decodeURIComponent(creation.imageUrl.split(",")[1] ?? "");
    const blob = new Blob([rawSvg], { type: "image/svg+xml" });
    triggerBlobDownload(blob, "botify-emoji.svg");
  }

  async function handleCopyImage() {
    setCopyStatus("copying");
    try {
      await copyBotPngToClipboard(creation.imageUrl, creation.background);
      setCopyStatus("copied");
      setTimeout(() => setCopyStatus("idle"), 2200);
    } catch {
      setCopyStatus("error");
      setTimeout(() => setCopyStatus("idle"), 2600);
    }
  }

  async function handleShare() {
    try {
      const blob = await renderBotPngBlob(creation.imageUrl, creation.background);
      const file = new File([blob], "botify-emoji.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: "My Botify Emoji",
          text: creation.promptLabel,
          files: [file],
        });
        setShareStatus("shared");
        return;
      }
      if (navigator.share) {
        await navigator.share({
          title: "My Botify Emoji",
          text: `Check out my Botify emoji: ${creation.promptLabel}`,
          url: window.location.href,
        });
        setShareStatus("shared");
        return;
      }
    } catch {
      // User cancelled or file share unsupported; fall back to copying URL.
    }
    await navigator.clipboard?.writeText(window.location.href);
    setShareStatus("shared");
    setTimeout(() => setShareStatus("idle"), 2200);
  }

  async function submitRemix() {
    if (!remixText.trim() || isRemixing) return;
    const instruction = remixText.trim();
    setRemixText("");
    await onRemix(instruction);
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        className="result-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-title"
      >
        <div className="result-header">
          <div>
            <p className="section-kicker">
              {modelMeta?.label ?? creation.model} · {creation.style}
            </p>
            <h2 id="result-title">Looking good!</h2>
          </div>
          <button
            className="close-button"
            type="button"
            onClick={onClose}
            aria-label="Close result"
          >
            ×
          </button>
        </div>

        <div
          className={`result-preview ${animated ? "is-animated" : ""} ${
            isRemixing ? "is-loading" : ""
          }`}
          style={{ background: creation.background }}
        >
          <div className="result-sticker">
            {creation.emojiMood ? `${creation.emojiMood} ` : ""}One of one
          </div>
          <div className="generated-bot-frame">
            <img src={creation.imageUrl} alt={creation.promptLabel} />
          </div>
          {isRemixing && (
            <div className="stage-loading-pill">
              <SparkleIcon /> Remixing with Gemini...
            </div>
          )}
          <span className="result-spark result-spark--one">✦</span>
          <span className="result-spark result-spark--two">✦</span>
        </div>

        <form
          className="remix-bar"
          onSubmit={(e) => {
            e.preventDefault();
            void submitRemix();
          }}
        >
          <input
            type="text"
            placeholder="Remix it: e.g. add party glasses or a golden crown..."
            value={remixText}
            onChange={(e) => setRemixText(e.target.value)}
            disabled={isRemixing}
            maxLength={140}
          />
          <button type="submit" disabled={isRemixing || !remixText.trim()}>
            {isRemixing ? "Remixing..." : "Remix"}
          </button>
        </form>

        {remixError && <p className="inline-error">{remixError}</p>}

        <div className="vibe-toggle-row">
          <div>
            <strong>Add a vibe</strong>
            <span>Animate your bot with a little bounce</span>
          </div>
          <button
            className={`toggle ${animated ? "toggle--on" : ""}`}
            type="button"
            role="switch"
            aria-checked={animated}
            onClick={() => setAnimated(!animated)}
          >
            <span />
          </button>
        </div>

        <div className="result-actions result-actions--three">
          <button
            className="download-button"
            type="button"
            onClick={() => void handleDownload()}
            disabled={downloadStatus === "rendering"}
          >
            {downloadStatus === "rendering"
              ? "Rendering..."
              : `Download ${animated && webmSupported ? "WebM" : "PNG"}`}{" "}
            <span>↓</span>
          </button>
          <button className="share-button" type="button" onClick={() => void handleCopyImage()}>
            {copyStatus === "copied"
              ? "Copied PNG!"
              : copyStatus === "error"
                ? "Use Download"
                : copyStatus === "copying"
                  ? "Copying..."
                  : "Copy PNG"}{" "}
            <span>⧉</span>
          </button>
          <button className="share-button" type="button" onClick={() => void handleShare()}>
            {shareStatus === "shared" ? "Shared!" : "Share"} <span>↗</span>
          </button>
        </div>

        {creation.isSvg && (
          <button
            className="svg-download-link"
            type="button"
            onClick={() => void handleDownloadSvg()}
          >
            Also download crisp raw SVG vector ↓
          </button>
        )}
      </section>
    </div>
  );
}

function Studio() {
  const [mode, setMode] = useState<InputMode>("prompt");
  const [prompt, setPrompt] = useState(surprisePrompts[0]);
  const [photoTwist, setPhotoTwist] = useState("");
  const [selectedStyle, setSelectedStyle] = useState("Cozy");
  const [selectedMood, setSelectedMood] = useState("🥳 Party");
  const [background, setBackground] = useState(swatches[0]);
  const [variant, setVariant] = useState(0);
  const [selectedModel, setSelectedModel] = useState<GeminiModelId>("gemini-3.5-flash-lite");

  const [savedKey, setSavedKey] = useState(() => getStoredApiKey());
  const hasEnvKey = Boolean(getEnvApiKey());
  const hasAnyKey = Boolean(resolveApiKey(savedKey));
  const [keyModalOpen, setKeyModalOpen] = useState(false);

  const [fileName, setFileName] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoInput, setPhotoInput] = useState<UploadedImageInput | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<BotCreation[]>(() => loadHistory());
  const [activeCreation, setActiveCreation] = useState<BotCreation | null>(
    () => loadHistory()[0] ?? null,
  );
  const [resultOpen, setResultOpen] = useState(false);

  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  async function processPhoto(file: File) {
    setErrorMsg(null);
    try {
      const prepared = await preparePhotoFile(file);
      setFileName(file.name);
      setPhotoPreview(prepared.previewUrl);
      setPhotoInput(prepared.input);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not load selected photo.");
    }
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) void processPhoto(file);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void processPhoto(file);
  }

  function handleSurprise() {
    setVariant((prev) => (prev + 1) % 3);
    const nextPrompt =
      surprisePrompts[Math.floor(Math.random() * surprisePrompts.length)] ?? surprisePrompts[0];
    const nextStyle = styles[Math.floor(Math.random() * styles.length)] ?? styles[0];
    const nextMoodObj = emojiMoods[Math.floor(Math.random() * emojiMoods.length)];
    const nextSwatch = swatches[Math.floor(Math.random() * swatches.length)] ?? swatches[0];

    setPrompt(nextPrompt);
    setSelectedStyle(nextStyle);
    if (nextMoodObj) setSelectedMood(`${nextMoodObj.emoji} ${nextMoodObj.label}`);
    setBackground(nextSwatch);
  }

  async function runGeneration(remixInstruction?: string) {
    setErrorMsg(null);

    if (!resolveApiKey(savedKey)) {
      setKeyModalOpen(true);
      setErrorMsg("Add your Gemini API key to generate bots and emojis.");
      return;
    }

    if (mode === "photo" && !photoInput && !remixInstruction) {
      setErrorMsg("Please upload a photo first, or switch to Text prompt.");
      return;
    }

    setIsGenerating(true);
    try {
      const generated = await generateEmojiBot({
        apiKey: savedKey,
        model: selectedModel,
        mode,
        prompt: mode === "photo" ? photoTwist : prompt,
        style: selectedStyle,
        emojiMood: selectedMood,
        backgroundHex: background,
        photo: photoInput,
        remixFromDataUrl: remixInstruction ? activeCreation?.imageUrl : null,
        remixInstruction,
      });

      const creation: BotCreation = {
        ...generated,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        promptLabel: remixInstruction
          ? remixInstruction
          : mode === "photo"
            ? photoTwist.trim() || `Bot from ${fileName || "photo"}`
            : prompt.trim() || "Custom Gemini bot",
        style: selectedStyle,
        emojiMood: selectedMood,
        background,
        createdAt: Date.now(),
      };

      setActiveCreation(creation);
      setHistory((prev) => [creation, ...prev].slice(0, 6));
      setResultOpen(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to generate bot.";
      if (message === "MISSING_API_KEY") {
        setKeyModalOpen(true);
        setErrorMsg("Add your Gemini API key to start generating.");
      } else {
        setErrorMsg(message);
      }
    } finally {
      setIsGenerating(false);
    }
  }

  function handlePromptKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      void runGeneration();
    }
  }

  return (
    <main className="studio-page">
      <section className="studio-shell">
        <div className="studio-top-bar">
          <div className="studio-title">
            <p className="section-kicker">Bot studio</p>
            <h1>Build your little legend.</h1>
          </div>

          <div className="gemini-toolbar" aria-label="Gemini settings">
            <label className="model-select-wrap">
              <span className="sr-only">Gemini model</span>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value as GeminiModelId)}
                disabled={isGenerating}
              >
                {GEMINI_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label} ({m.badge})
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              className={`api-key-pill ${hasAnyKey ? "is-connected" : "is-missing"}`}
              onClick={() => setKeyModalOpen(true)}
            >
              <i />
              <KeyIcon />
              <span>{hasAnyKey ? "API key ready" : "Set Gemini key"}</span>
            </button>
          </div>
        </div>

        <div className="studio-grid">
          <div className="avatar-panel" style={{ background }}>
            <div className="avatar-panel-top">
              <div className="canvas-top-group">
                <span className="canvas-label">
                  {activeCreation ? "Gemini bot" : "Preview mascot"}
                </span>
                {activeCreation && (
                  <button
                    type="button"
                    className="canvas-action-chip"
                    onClick={() => setResultOpen(true)}
                  >
                    Export ↗
                  </button>
                )}
              </div>
              <div className="canvas-top-group">
                {activeCreation && (
                  <button
                    type="button"
                    className="canvas-action-chip"
                    onClick={() => setActiveCreation(null)}
                    title="Reset stage back to mascot preview"
                  >
                    Reset
                  </button>
                )}
                <button
                  className="random-chip"
                  type="button"
                  onClick={handleSurprise}
                  disabled={isGenerating}
                >
                  <span>↻</span> Surprise
                </button>
              </div>
            </div>

            <div className="studio-bot-stage">
              <div className={`stage-halo ${isGenerating ? "is-pulsing" : ""}`} />
              {activeCreation ? (
                <div className="generated-stage-card">
                  <img src={activeCreation.imageUrl} alt={activeCreation.promptLabel} />
                </div>
              ) : (
                <BotMascot variant={variant} />
              )}

              {isGenerating && (
                <div className="stage-loading-pill" role="status" aria-live="polite">
                  <SparkleIcon /> Crafting your emoji with Gemini...
                </div>
              )}
            </div>

            {history.length > 0 && (
              <div className="history-strip" aria-label="Recent creations">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`history-thumb ${activeCreation?.id === item.id ? "active" : ""}`}
                    onClick={() => {
                      setActiveCreation(item);
                      setBackground(item.background);
                    }}
                    title={item.promptLabel}
                  >
                    <img src={item.imageUrl} alt={item.promptLabel} />
                  </button>
                ))}
              </div>
            )}

            <div className="color-switcher" aria-label="Background color">
              <span>Backdrop</span>
              <div>
                {swatches.map((swatch) => (
                  <button
                    key={swatch}
                    className={background === swatch ? "active" : ""}
                    style={{ background: swatch }}
                    aria-label={`Use ${swatch} background`}
                    type="button"
                    onClick={() => setBackground(swatch)}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="control-sheet">
            <div className="mode-tabs">
              <button
                type="button"
                className={mode === "photo" ? "active" : ""}
                onClick={() => setMode("photo")}
              >
                Upload photo
              </button>
              <button
                type="button"
                className={mode === "prompt" ? "active" : ""}
                onClick={() => setMode("prompt")}
              >
                Text prompt
              </button>
            </div>

            {mode === "photo" ? (
              <div className="photo-mode-wrap">
                <div
                  className={`upload-area ${isDragging ? "is-dragging" : ""} ${
                    photoPreview ? "has-photo" : ""
                  }`}
                  onClick={() => fileInput.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                >
                  <input ref={fileInput} type="file" accept="image/*" onChange={handleFile} />
                  {photoPreview ? (
                    <>
                      <img className="uploaded-thumb" src={photoPreview} alt="Uploaded preview" />
                      <h2>{fileName}</h2>
                      <p>Ready for Gemini bot transformation</p>
                      <div className="upload-btn-row">
                        <button type="button">Change photo</button>
                        <button
                          type="button"
                          className="clear-photo-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFileName("");
                            setPhotoPreview(null);
                            setPhotoInput(null);
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="camera-icon">
                        <CameraIcon />
                      </span>
                      <h2>Drop a photo here</h2>
                      <p>or tap to choose a selfie or portrait from your device</p>
                      <button type="button">Choose photo</button>
                    </>
                  )}
                </div>

                <div className="photo-twist-field">
                  <label htmlFor="photo-twist">Optional twist</label>
                  <input
                    id="photo-twist"
                    type="text"
                    placeholder="e.g. wearing round glasses and holding boba"
                    value={photoTwist}
                    onChange={(e) => setPhotoTwist(e.target.value)}
                    maxLength={140}
                  />
                </div>
              </div>
            ) : (
              <div className="prompt-area">
                <div className="prompt-label-row">
                  <label htmlFor="bot-prompt">Describe your dream bot emoji</label>
                  <span className="char-count">{prompt.length}/240</span>
                </div>
                <div className="prompt-box">
                  <textarea
                    id="bot-prompt"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onKeyDown={handlePromptKeyDown}
                    placeholder="Describe your bot character, outfit, props, or emoji action..."
                    maxLength={240}
                  />
                  <SparkleIcon />
                </div>

                <span className="suggestion-label">Emoji mood</span>
                <div className="style-chips">
                  {emojiMoods.map(({ emoji, label }) => {
                    const value = `${emoji} ${label}`;
                    const active = selectedMood === value;
                    return (
                      <button
                        type="button"
                        key={value}
                        className={active ? "active" : ""}
                        onClick={() => setSelectedMood(active ? "" : value)}
                      >
                        {value}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <span className="suggestion-label">Pick a vibe</span>
            <div className="style-chips">
              {styles.map((style) => (
                <button
                  type="button"
                  key={style}
                  className={selectedStyle === style ? "active" : ""}
                  onClick={() => setSelectedStyle(style)}
                >
                  {style}
                </button>
              ))}
            </div>

            {errorMsg && (
              <div className="inline-error-box" role="alert">
                <p>{errorMsg}</p>
                {!hasAnyKey ? (
                  <button type="button" onClick={() => setKeyModalOpen(true)}>
                    Add key
                  </button>
                ) : selectedModel !== "gemini-3.5-flash-lite" &&
                  errorMsg.toLowerCase().includes("quota") ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedModel("gemini-3.5-flash-lite");
                      setErrorMsg(null);
                    }}
                  >
                    Use SVG Emoji
                  </button>
                ) : null}
              </div>
            )}

            <div className="control-note">
              <span>✦</span>
              <p>
                <strong>Direct to Gemini.</strong>{" "}
                {hasEnvKey
                  ? "Using configured Gemini API key."
                  : "Requests go straight from your browser to Gemini."}
              </p>
            </div>

            <button
              className="generate-button"
              type="button"
              disabled={isGenerating}
              onClick={() => void runGeneration()}
            >
              <SparkleIcon />
              <span>{isGenerating ? "Generating emoji..." : "Generate bot emoji"}</span>
              <ArrowIcon />
            </button>
          </div>
        </div>
      </section>

      {resultOpen && activeCreation && (
        <ResultModal
          creation={activeCreation}
          onClose={() => setResultOpen(false)}
          onRemix={(instruction) => runGeneration(instruction)}
          isRemixing={isGenerating}
          remixError={errorMsg}
        />
      )}

      {keyModalOpen && (
        <ApiKeyModal
          currentKey={savedKey}
          hasEnvKey={hasEnvKey}
          onSave={(key) => {
            saveStoredApiKey(key);
            setSavedKey(key);
            setErrorMsg(null);
          }}
          onClose={() => setKeyModalOpen(false)}
        />
      )}
    </main>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");

  function navigate(next: Screen) {
    setScreen(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="app">
      <Header screen={screen} onNavigate={navigate} />
      {screen === "home" ? <Landing onStart={() => navigate("studio")} /> : <Studio />}
    </div>
  );
}
