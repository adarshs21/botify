import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { BotBlueprint } from "../lib/botBlueprint";
import { buildAndroidBotScene } from "../lib/botMeshBuilder";

function setupStudioLights(scene: THREE.Scene) {
  const hemi = new THREE.HemisphereLight(0xffffff, 0xc8d8ce, 1.35);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfffcf5, 1.9);
  key.position.set(3.2, 4.8, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 4;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xc9f7ff, 0.9);
  rim.position.set(-4, 2.6, -3.5);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0xfff0f6, 0.55);
  fill.position.set(-2.5, -1.2, 3.2);
  scene.add(fill);
}

function createShadowDisc(): THREE.Mesh {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 120);
  grad.addColorStop(0, "rgba(15, 35, 22, 0.28)");
  grad.addColorStop(0.55, "rgba(15, 35, 22, 0.1)");
  grad.addColorStop(1, "rgba(15, 35, 22, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  const disc = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  disc.rotation.x = -Math.PI * 0.5;
  disc.position.y = -1.36;
  return disc;
}

function disposeObjectTree(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (m && typeof m.dispose === "function") {
          if ("map" in m && m.map instanceof THREE.Texture) {
            m.map.dispose();
          }
          m.dispose();
        }
      }
    }
  });
}

/**
 * Renders a crisp 1024x1024 studio PNG snapshot of the 3D Android bot blueprint.
 */
export function renderBlueprintSnapshot(
  blueprint: BotBlueprint,
  backgroundHex?: string,
  size = 1024,
): string {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: !backgroundHex,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(size, size);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  if (backgroundHex) {
    scene.background = new THREE.Color(backgroundHex);
  }

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
  camera.position.set(0.25, 0.28, 5.9);
  camera.lookAt(0, -0.04, 0);

  setupStudioLights(scene);
  const shadow = createShadowDisc();
  const bot = buildAndroidBotScene(blueprint);
  bot.rotation.y = -0.12;
  scene.add(shadow, bot);

  renderer.render(scene, camera);
  const dataUrl = renderer.domElement.toDataURL("image/png");

  disposeObjectTree(scene);
  renderer.dispose();
  return dataUrl;
}

export function Bot3DCanvas({
  blueprint,
  animated = true,
  className = "",
}: {
  blueprint: BotBlueprint;
  animated?: boolean;
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const animatedRef = useRef(animated);
  animatedRef.current = animated;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    camera.position.set(0.2, 0.25, 5.8);
    camera.lookAt(0, -0.04, 0);

    setupStudioLights(scene);
    const shadow = createShadowDisc();
    const bot = buildAndroidBotScene(blueprint);
    scene.add(shadow, bot);

    const resize = () => {
      const w = host.clientWidth || 320;
      const h = host.clientHeight || 320;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(host);

    let dragActive = false;
    let lastX = 0;
    let userYaw = -0.12;
    let targetYaw = -0.12;

    const onPointerDown = (e: PointerEvent) => {
      dragActive = true;
      lastX = e.clientX;
      host.setPointerCapture?.(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragActive) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      targetYaw += dx * 0.012;
    };
    const onPointerUp = () => {
      dragActive = false;
    };

    host.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      userYaw += (targetYaw - userYaw) * 0.14;

      if (animatedRef.current) {
        const idleSway = dragActive ? 0 : Math.sin(t * 1.4) * 0.16;
        bot.rotation.y = userYaw + idleSway;
        bot.position.y = 0.08 + Math.sin(t * 2.6) * 0.055;
        shadow.scale.setScalar(1 - Math.sin(t * 2.6) * 0.04);
      } else {
        bot.rotation.y = userYaw;
        bot.position.y = 0.08;
        shadow.scale.setScalar(1);
      }

      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      disposeObjectTree(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [blueprint]);

  return (
    <div
      ref={hostRef}
      className={`bot-3d-canvas ${className}`}
      title="Drag to rotate your 3D bot"
      aria-label={`Interactive 3D render: ${blueprint.title}`}
    />
  );
}
