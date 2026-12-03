import * as THREE from "three";
import type {
  BeardStyle,
  BotBlueprint,
  EyeStyle,
  GlassesStyle,
  HairStyle,
  HeadwearStyle,
  HeldProp,
  SideProp,
} from "./botBlueprint";
import {
  createBeachBallTexture,
  createBodyFinishTexture,
  createBottomTexture,
  createOutfitTexture,
  createPoolFloatTexture,
} from "./botTextures";

function makeMat(
  color: string | number,
  opts: {
    roughness?: number;
    metalness?: number;
    map?: THREE.Texture | null;
    transparent?: boolean;
    opacity?: number;
    emissive?: string | number;
    emissiveIntensity?: number;
    side?: THREE.Side;
  } = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: opts.map ? 0xffffff : color,
    map: opts.map ?? null,
    roughness: opts.roughness ?? 0.42,
    metalness: opts.metalness ?? 0.05,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide,
  });
}

function addEyes(headGroup: THREE.Group, eyeStyle: EyeStyle) {
  const eyeMat = makeMat(0x16181a, { roughness: 0.14, metalness: 0.15 });
  const glintMat = makeMat(0xffffff, { roughness: 0.1, emissive: 0xffffff, emissiveIntensity: 0.5 });

  for (const side of [-1, 1]) {
    const x = side * 0.36;
    const y = 0.28;
    const z = 0.81;

    if (eyeStyle === "sleepy") {
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.06), eyeMat);
      lid.position.set(x, y, z);
      lid.rotation.y = side * 0.36;
      headGroup.add(lid);
      continue;
    }

    if (eyeStyle === "happy") {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.028, 12, 24, Math.PI), eyeMat);
      arc.position.set(x, y - 0.02, z);
      arc.rotation.y = side * 0.36;
      headGroup.add(arc);
      continue;
    }

    if (eyeStyle === "heart") {
      const heartMat = makeMat(0xe53955, { roughness: 0.25 });
      const lobeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), heartMat);
      const lobeR = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), heartMat);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.11, 16), heartMat);
      lobeL.position.set(-0.04, 0.02, 0);
      lobeR.position.set(0.04, 0.02, 0);
      tip.position.set(0, -0.04, 0);
      tip.rotation.z = Math.PI;
      const g = new THREE.Group();
      g.add(lobeL, lobeR, tip);
      g.position.set(x, y, z + 0.02);
      g.rotation.y = side * 0.36;
      headGroup.add(g);
      continue;
    }

    if (eyeStyle === "star") {
      const starMat = makeMat(0xf5b82e, {
        roughness: 0.2,
        emissive: 0xf5b82e,
        emissiveIntensity: 0.25,
      });
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), starMat);
      star.scale.set(1, 1, 0.5);
      star.position.set(x, y, z + 0.02);
      headGroup.add(star);
      continue;
    }

    // classic / cool
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 24), eyeMat);
    eye.scale.set(0.9, 1.15, 0.65);
    eye.position.set(x, y, z);
    eye.rotation.y = side * 0.38;
    headGroup.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 12), glintMat);
    glint.position.set(x - 0.025, y + 0.035, z + 0.048);
    headGroup.add(glint);
  }
}

function addHair(headGroup: THREE.Group, style: HairStyle, color: string) {
  if (style === "none") return;
  const hairMat = makeMat(color || "#4a372c", { roughness: 0.78, metalness: 0.02 });

  if (style === "parted_wavy") {
    // Sculpted layered swoop crown + side waves (like image #1 & #2)
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const swoop = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.56, 8, 16), hairMat);
      swoop.position.set(-0.22 + t * 0.44, 0.76 - Math.abs(t - 0.5) * 0.14, 0.22 - t * 0.12);
      swoop.rotation.z = Math.PI * 0.44 - t * 0.24;
      swoop.rotation.y = 0.25 - t * 0.45;
      swoop.castShadow = true;
      headGroup.add(swoop);
    }
    // Back cap
    const backCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 28, 20, 0, Math.PI * 2, 0.15, Math.PI * 0.42),
      hairMat,
    );
    backCap.rotation.x = -0.35;
    backCap.position.y = 0.04;
    headGroup.add(backCap);
    return;
  }

  if (style === "bangs_long" || style === "bob_cut") {
    const len = style === "bangs_long" ? 0.92 : 0.48;
    const topCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.97, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.44),
      hairMat,
    );
    topCap.rotation.x = -0.18;
    topCap.position.y = 0.04;
    headGroup.add(topCap);

    // Side strands framing face
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, len, 8, 14), hairMat);
        strand.position.set(side * (0.88 - i * 0.08), 0.18 - len * 0.28, 0.3 - i * 0.25);
        strand.rotation.z = side * -0.12;
        strand.castShadow = true;
        headGroup.add(strand);
      }
    }
    // Front fringe bangs
    for (let i = -3; i <= 3; i++) {
      const bang = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 10), hairMat);
      bang.position.set(i * 0.14, 0.56, 0.72 - Math.abs(i) * 0.06);
      bang.rotation.x = 0.45;
      headGroup.add(bang);
    }
    return;
  }

  if (style === "braids_dreads") {
    for (let row = 0; row < 12; row++) {
      const a = -0.45 + (row / 11) * (Math.PI + 0.9);
      const braid = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.86, 6, 12), hairMat);
      braid.position.set(Math.cos(a) * 0.88, 0.24, Math.sin(a) * 0.88 - 0.15);
      braid.rotation.z = -Math.cos(a) * 0.18;
      braid.rotation.x = Math.sin(a) * 0.16;
      headGroup.add(braid);
    }
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.35),
      hairMat,
    );
    crown.position.y = 0.05;
    headGroup.add(crown);
    return;
  }

  if (style === "curly_top") {
    for (let i = 0; i < 18; i++) {
      const phi = (i / 18) * Math.PI * 2;
      const r = 0.35 + (i % 3) * 0.2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), hairMat);
      puff.position.set(Math.cos(phi) * r, 0.78 + (i % 2) * 0.08, Math.sin(phi) * r);
      puff.castShadow = true;
      headGroup.add(puff);
    }
    return;
  }

  // spiky_cyber
  for (let i = -3; i <= 3; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 10), hairMat);
    spike.position.set(i * 0.16, 0.88, 0.15 - Math.abs(i) * 0.08);
    spike.rotation.z = -i * 0.15;
    spike.rotation.x = 0.2;
    headGroup.add(spike);
  }
}

function addBeard(headGroup: THREE.Group, style: BeardStyle, color: string) {
  if (style === "none") return;
  const beardMat = makeMat(color || "#4a372c", { roughness: 0.8 });

  if (style === "mustache" || style === "full_beard") {
    for (const side of [-1, 1]) {
      const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.16, 6, 12), beardMat);
      stache.position.set(side * 0.12, 0.12, 0.9);
      stache.rotation.z = side * -1.28;
      headGroup.add(stache);
    }
  }

  if (style === "full_beard") {
    const count = 13;
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.45 + (i / (count - 1)) * Math.PI * 0.9;
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.25, 10), beardMat);
      tuft.position.set(Math.sin(angle) * 0.89, 0.05, Math.cos(angle) * 0.89);
      tuft.rotation.z = Math.PI;
      tuft.rotation.y = angle;
      headGroup.add(tuft);
    }
  }

  if (style === "goatee") {
    const chin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 12), beardMat);
    chin.position.set(0, 0.05, 0.91);
    chin.rotation.z = Math.PI;
    headGroup.add(chin);
  }
}

function addGlasses(headGroup: THREE.Group, style: GlassesStyle, color: string) {
  if (style === "none") return;
  const frameMat = makeMat(color || "#1d6fa5", { roughness: 0.28, metalness: 0.12 });
  const lensMat = makeMat(0xb8ebff, {
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.34,
  });

  const g = new THREE.Group();
  g.position.set(0, 0.29, 0.87);

  if (style === "cyber_visor") {
    const visorMat = makeMat(color || "#00e5ff", {
      roughness: 0.1,
      metalness: 0.4,
      transparent: true,
      opacity: 0.78,
      emissive: color || "#00e5ff",
      emissiveIntensity: 0.3,
    });
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.28, 32, 1, true, -0.75, 1.5),
      visorMat,
    );
    visor.position.set(0, 0, -0.86);
    g.add(visor);
    headGroup.add(g);
    return;
  }

  const radius = style === "round_retro" ? 0.24 : 0.26;
  const segments = style === "round_retro" ? 28 : 4;

  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.042, 12, segments),
      frameMat,
    );
    rim.position.set(side * 0.34, 0, -Math.abs(side) * 0.04);
    if (style !== "round_retro") {
      rim.rotation.z = Math.PI * 0.25 + (style === "cat_eye" ? side * 0.14 : 0);
      rim.scale.set(1.15, 0.92, 1);
    }
    rim.rotation.y = side * -0.22;
    g.add(rim);

    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.92, style === "round_retro" ? 24 : 4),
      lensMat,
    );
    lens.position.copy(rim.position);
    lens.rotation.copy(rim.rotation);
    if (style !== "round_retro") lens.scale.copy(rim.scale);
    g.add(lens);

    // Temple arm
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.65), frameMat);
    arm.position.set(side * 0.66, 0.04, -0.35);
    arm.rotation.y = side * 0.25;
    g.add(arm);
  }

  // Nose bridge
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.05), frameMat);
  bridge.position.set(0, 0.06, 0.03);
  g.add(bridge);

  headGroup.add(g);
}

function addHeadwear(headGroup: THREE.Group, style: HeadwearStyle, color: string) {
  if (style === "none") return;
  const mainMat = makeMat(color || "#222426", { roughness: 0.45 });

  if (style === "gaming_headset") {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.055, 14, 36, Math.PI), mainMat);
    band.position.y = 0.25;
    headGroup.add(band);

    const padMat = makeMat(0x16181a, { roughness: 0.7 });
    for (const side of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.15, 24), mainMat);
      cup.rotation.z = Math.PI * 0.5;
      cup.position.set(side * 0.96, 0.24, 0);
      headGroup.add(cup);

      const pad = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 10, 20), padMat);
      pad.rotation.y = Math.PI * 0.5;
      pad.position.set(side * 0.89, 0.24, 0);
      headGroup.add(pad);
    }

    // Mic boom on left
    const micArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.45, 6, 10), padMat);
    micArm.position.set(0.84, 0.06, 0.25);
    micArm.rotation.x = 1.1;
    micArm.rotation.z = 0.5;
    headGroup.add(micArm);
    return;
  }

  if (style === "cowboy_hat") {
    const hatMat = makeMat(color || "#3d332d", { roughness: 0.65 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.22, 0.06, 36), hatMat);
    brim.position.set(0, 0.7, 0);
    brim.scale.set(1, 1, 1.08);
    headGroup.add(brim);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.66, 0.48, 28), hatMat);
    crown.position.set(0, 0.95, 0);
    headGroup.add(crown);
    return;
  }

  if (style === "baseball_cap") {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.4),
      mainMat,
    );
    cap.position.y = 0.06;
    headGroup.add(cap);

    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.72, 0.05, 24, 1, false, -0.9, 1.8),
      mainMat,
    );
    visor.position.set(0, 0.52, 0.54);
    visor.rotation.x = 0.14;
    headGroup.add(visor);
    return;
  }

  if (style === "beanie") {
    const knitMat = makeMat(color || "#d95638", { roughness: 0.85 });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.96, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.38),
      knitMat,
    );
    dome.position.y = 0.1;
    headGroup.add(dome);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.1, 12, 28), knitMat);
    cuff.rotation.x = Math.PI * 0.5;
    cuff.position.y = 0.45;
    headGroup.add(cuff);
    return;
  }

  if (style === "crown") {
    const goldMat = makeMat("#f5c23b", { roughness: 0.22, metalness: 0.75 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.18, 24), goldMat);
    base.position.set(0, 0.95, 0);
    headGroup.add(base);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pt = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 8), goldMat);
      pt.position.set(Math.cos(a) * 0.4, 1.1, Math.sin(a) * 0.4);
      headGroup.add(pt);
    }
    return;
  }

  // flower_crown
  const flowerColors = ["#f25c78", "#ffd166", "#ffffff", "#ff8fab"];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const f = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.11, 0),
      makeMat(flowerColors[i % flowerColors.length], { roughness: 0.5 }),
    );
    f.position.set(Math.cos(a) * 0.82, 0.58, Math.sin(a) * 0.82);
    headGroup.add(f);
  }
}

function addHeldProp(prop: HeldProp, botGroup: THREE.Group, side: -1 | 1 = -1) {
  if (prop === "none") return;
  const g = new THREE.Group();

  if (prop === "laptop") {
    const aluMat = makeMat("#c8cdd2", { roughness: 0.25, metalness: 0.75 });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.56, 0.78), aluMat);
    slab.castShadow = true;
    g.add(slab);
    g.position.set(side * 1.04, -0.32, 0.12);
    g.rotation.z = side * 0.16;
    g.rotation.y = 0.2;
    botGroup.add(g);
    return;
  }

  if (prop === "gamepad") {
    const whiteMat = makeMat("#f2f4f6", { roughness: 0.35 });
    const darkMat = makeMat("#222428", { roughness: 0.4 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.14), whiteMat);
    const gripL = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.14, 6, 10), whiteMat);
    const gripR = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.14, 6, 10), whiteMat);
    gripL.position.set(-0.17, -0.07, 0);
    gripL.rotation.z = 0.35;
    gripR.position.set(0.17, -0.07, 0);
    gripR.rotation.z = -0.35;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12), darkMat);
    stick.rotation.x = Math.PI * 0.5;
    stick.position.set(-0.08, 0.02, 0.08);
    g.add(body, gripL, gripR, stick);
    g.position.set(side * 1.12, -0.58, 0.36);
    g.rotation.y = side * -0.4;
    botGroup.add(g);
    return;
  }

  if (prop === "coffee_cup" || prop === "boba_tea") {
    const cupMat = makeMat(prop === "boba_tea" ? "#f5d7b2" : "#ffffff", {
      roughness: 0.3,
      transparent: prop === "boba_tea",
      opacity: prop === "boba_tea" ? 0.88 : 1,
    });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.38, 20), cupMat);
    g.add(cup);
    const lidMat = makeMat(prop === "boba_tea" ? "#ff8fab" : "#3a2a21", { roughness: 0.4 });
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 20), lidMat);
    lid.position.y = 0.2;
    g.add(lid);
    if (prop === "boba_tea") {
      const straw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 0.24, 10),
        makeMat("#222428"),
      );
      straw.position.set(0.03, 0.3, 0);
      straw.rotation.z = -0.15;
      g.add(straw);
    }
    g.position.set(side * 1.14, -0.55, 0.35);
    botGroup.add(g);
    return;
  }

  if (prop === "camera") {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.28, 0.2),
      makeMat("#222428", { roughness: 0.4 }),
    );
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.11, 0.14, 20),
      makeMat("#aeb5bd", { roughness: 0.2, metalness: 0.8 }),
    );
    lens.rotation.x = Math.PI * 0.5;
    lens.position.z = 0.14;
    g.add(body, lens);
    g.position.set(side * 1.14, -0.56, 0.35);
    g.rotation.y = side * -0.3;
    botGroup.add(g);
    return;
  }

  if (prop === "microphone") {
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.03, 0.34, 14),
      makeMat("#1f2226", { roughness: 0.4 }),
    );
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 18, 18),
      makeMat("#cfd4da", { roughness: 0.25, metalness: 0.85 }),
    );
    head.position.y = 0.22;
    g.add(handle, head);
    g.position.set(side * 1.16, -0.45, 0.36);
    g.rotation.z = side * -0.35;
    botGroup.add(g);
    return;
  }

  if (prop === "book") {
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.46, 0.09),
      makeMat("#2d6cdf", { roughness: 0.5 }),
    );
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(0.33, 0.43, 0.07),
      makeMat("#faf8f2", { roughness: 0.8 }),
    );
    pages.position.x = 0.02;
    g.add(cover, pages);
    g.position.set(side * 1.06, -0.42, 0.24);
    g.rotation.y = side * -0.4;
    botGroup.add(g);
    return;
  }

  // flower_bouquet
  const wrap = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.36, 16),
    makeMat("#e6ccb2", { roughness: 0.8 }),
  );
  wrap.rotation.x = Math.PI;
  g.add(wrap);
  for (const [fx, fy, fz, col] of [
    [0, 0.22, 0, "#ff4d6d"],
    [-0.1, 0.18, 0.07, "#ffd166"],
    [0.1, 0.18, 0.06, "#ff8fab"],
  ] as const) {
    const blossom = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 14, 14),
      makeMat(col, { roughness: 0.5 }),
    );
    blossom.position.set(fx, fy, fz);
    g.add(blossom);
  }
  g.position.set(side * 1.15, -0.46, 0.35);
  botGroup.add(g);
}

function addSideProp(prop: SideProp, sceneGroup: THREE.Group) {
  if (prop === "none") return;

  if (prop === "pool_float") {
    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.21, 24, 48),
      makeMat(0xffffff, { map: createPoolFloatTexture(), roughness: 0.22 }),
    );
    torus.position.set(-1.32, -0.58, 0.05);
    torus.rotation.y = 1.15;
    torus.rotation.x = 0.22;
    torus.castShadow = true;
    sceneGroup.add(torus);
    return;
  }

  if (prop === "beach_ball") {
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 32, 32),
      makeMat(0xffffff, { map: createBeachBallTexture(), roughness: 0.2 }),
    );
    ball.position.set(1.42, -0.96, 0.28);
    ball.rotation.set(0.3, 0.6, -0.2);
    ball.castShadow = true;
    sceneGroup.add(ball);
    return;
  }

  if (prop === "electric_guitar") {
    const g = new THREE.Group();
    const bodyMat = makeMat("#1f2124", { roughness: 0.22, metalness: 0.2 });
    const guardMat = makeMat("#f5f5f5", { roughness: 0.2 });
    const neckMat = makeMat("#cfa678", { roughness: 0.55 });

    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.1, 24), bodyMat);
    lower.rotation.x = Math.PI * 0.5;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.1, 24), bodyMat);
    upper.rotation.x = Math.PI * 0.5;
    upper.position.set(0, 0.32, 0);
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.11, 20), guardMat);
    guard.rotation.x = Math.PI * 0.5;
    guard.position.set(0.05, 0.1, 0);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.05, 0.06), neckMat);
    neck.position.set(0, 0.92, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.06), neckMat);
    head.position.set(0.03, 1.5, 0);
    g.add(lower, upper, guard, neck, head);
    g.position.set(-1.38, -0.78, 0.2);
    g.rotation.z = 0.18;
    g.rotation.y = 0.35;
    sceneGroup.add(g);
    return;
  }

  if (prop === "amp_speaker") {
    const g = new THREE.Group();
    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.56, 0.44),
      makeMat("#232629", { roughness: 0.6 }),
    );
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.14, 0.06, 24),
      makeMat("#111315", { roughness: 0.5 }),
    );
    cone.rotation.x = Math.PI * 0.5;
    cone.position.z = 0.21;
    g.add(cab, cone);
    g.position.set(1.38, -1.1, 0.15);
    g.rotation.y = -0.35;
    sceneGroup.add(g);
    return;
  }

  if (prop === "skateboard") {
    const g = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.22, 0.9, 8, 16),
      makeMat("#ff6b4a", { roughness: 0.4 }),
    );
    deck.scale.set(1, 1, 0.2);
    deck.rotation.z = Math.PI * 0.5;
    g.add(deck);
    const wheelMat = makeMat("#3ddc84", { roughness: 0.35 });
    for (const wx of [-0.36, 0.36]) {
      for (const wz of [-0.14, 0.14]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 16), wheelMat);
        w.rotation.x = Math.PI * 0.5;
        w.position.set(wx, -0.07, wz);
        g.add(w);
      }
    }
    g.position.set(1.32, -1.32, 0.2);
    g.rotation.y = -0.45;
    sceneGroup.add(g);
    return;
  }

  if (prop === "vinyl_turntable") {
    const g = new THREE.Group();
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.12, 0.52),
      makeMat("#33363a", { roughness: 0.4 }),
    );
    const vinyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.02, 28),
      makeMat("#111214", { roughness: 0.2 }),
    );
    vinyl.position.set(-0.04, 0.07, 0);
    const label = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 0.024, 20),
      makeMat("#3ddc84"),
    );
    label.position.copy(vinyl.position);
    g.add(plinth, vinyl, label);
    g.position.set(1.36, -1.3, 0.18);
    g.rotation.y = -0.35;
    sceneGroup.add(g);
    return;
  }

  if (prop === "gift_box") {
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.52, 0.52),
      makeMat("#ff5c8a", { roughness: 0.45 }),
    );
    const ribbonA = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.54, 0.1),
      makeMat("#ffd166", { roughness: 0.3 }),
    );
    const ribbonB = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.54, 0.55),
      makeMat("#ffd166", { roughness: 0.3 }),
    );
    g.add(box, ribbonA, ribbonB);
    g.position.set(1.38, -1.12, 0.18);
    g.rotation.y = -0.3;
    sceneGroup.add(g);
    return;
  }

  // trophy
  const gold = makeMat("#f5c23b", { roughness: 0.2, metalness: 0.85 });
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 20), makeMat("#222428"));
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.24, 16), gold);
  stem.position.y = 0.16;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.1, 0.28, 24), gold);
  cup.position.y = 0.38;
  g.add(base, stem, cup);
  g.position.set(1.36, -1.3, 0.2);
  sceneGroup.add(g);
}

export function buildAndroidBotScene(blueprint: BotBlueprint): THREE.Group {
  const root = new THREE.Group();
  const botGroup = new THREE.Group();
  root.add(botGroup);

  const shellColor =
    blueprint.bodyFinish === "classic_green" ? "#3ddc84" : blueprint.bodyColor || "#3ddc84";
  const bodyTex = createBodyFinishTexture(blueprint.bodyFinish, shellColor);
  const shellMat = makeMat(shellColor, {
    map: bodyTex,
    roughness: blueprint.bodyFinish === "circuit_glow" ? 0.2 : 0.36,
    metalness: blueprint.bodyFinish === "circuit_glow" ? 0.25 : 0.06,
    transparent: blueprint.bodyFinish === "circuit_glow",
    opacity: blueprint.bodyFinish === "circuit_glow" ? 0.92 : 1,
  });

  // 1. Head group (dome + antennae + eyes + hair + beard + glasses + headwear)
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.26;

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.92, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.5),
    shellMat,
  );
  dome.castShadow = true;
  dome.receiveShadow = true;
  headGroup.add(dome);

  const domeCap = new THREE.Mesh(new THREE.CircleGeometry(0.92, 48), shellMat);
  domeCap.rotation.x = Math.PI * 0.5;
  headGroup.add(domeCap);

  // Dual Bugdroid antennae
  for (const side of [-1, 1]) {
    const ant = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.28, 8, 16), shellMat);
    ant.position.set(side * 0.44, 0.9, 0);
    ant.rotation.z = side * -0.48;
    ant.castShadow = true;
    headGroup.add(ant);
  }

  addEyes(headGroup, blueprint.eyeStyle);
  addHair(headGroup, blueprint.hairStyle, blueprint.hairColor);
  addBeard(headGroup, blueprint.beardStyle, blueprint.beardColor);
  addGlasses(headGroup, blueprint.glasses, blueprint.glassesColor);
  addHeadwear(headGroup, blueprint.headwear, blueprint.headwearColor);

  botGroup.add(headGroup);

  // 2. Torso + Outfit + Bottom
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = -0.34;

  const coreTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.87, 1.0, 48), shellMat);
  coreTorso.castShadow = true;
  coreTorso.receiveShadow = true;
  torsoGroup.add(coreTorso);

  const lowerBowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.87, 36, 20, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
    shellMat,
  );
  lowerBowl.position.y = -0.49;
  lowerBowl.scale.set(1, 0.48, 1);
  lowerBowl.castShadow = true;
  torsoGroup.add(lowerBowl);

  if (blueprint.outfit !== "none") {
    const outfitTex = createOutfitTexture(
      blueprint.outfit,
      blueprint.outfitColor,
      blueprint.outfitAccentColor,
    );
    const outfitMat = makeMat(0xffffff, { map: outfitTex, roughness: 0.84 });
    // Rotate thetaStart = PI so canvas center (u=0.5) lands dead-center on +Z front!
    const topGeo = new THREE.CylinderGeometry(
      0.935,
      0.915,
      blueprint.outfit === "denim_dress" ? 1.18 : 0.92,
      48,
      1,
      false,
      Math.PI,
      Math.PI * 2,
    );
    const topMesh = new THREE.Mesh(topGeo, outfitMat);
    topMesh.position.y = blueprint.outfit === "denim_dress" ? -0.05 : 0.04;
    topMesh.castShadow = true;
    torsoGroup.add(topMesh);
  }

  if (blueprint.bottom !== "none" && blueprint.outfit !== "denim_dress") {
    const bottomTex = createBottomTexture(blueprint.bottom, blueprint.bottomColor);
    const bottomMat = makeMat(0xffffff, { map: bottomTex, roughness: 0.82 });
    const skirtHeight = blueprint.bottom === "pleated_skirt" ? 0.55 : 0.42;
    const bottomMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.925, 0.94, skirtHeight, 48, 1, false, Math.PI, Math.PI * 2),
      bottomMat,
    );
    bottomMesh.position.y = -0.44;
    bottomMesh.castShadow = true;
    torsoGroup.add(bottomMesh);

    const hipBowl = new THREE.Mesh(
      new THREE.SphereGeometry(0.905, 32, 16, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
      bottomMat,
    );
    hipBowl.position.y = -0.58;
    hipBowl.scale.set(1, 0.38, 1);
    torsoGroup.add(hipBowl);
  }

  botGroup.add(torsoGroup);

  // 3. Arms + Sleeves
  const hasSleeves =
    blueprint.outfit !== "none" &&
    blueprint.outfit !== "overalls" &&
    blueprint.outfit !== "denim_dress";
  const sleeveMat = hasSleeves
    ? makeMat(blueprint.outfitColor || "#787570", { roughness: 0.85 })
    : shellMat;

  for (const side of [-1, 1] as const) {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 1.11, -0.08, 0);

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.185, 0.5, 12, 24), shellMat);
    arm.position.y = -0.24;
    arm.castShadow = true;
    armGroup.add(arm);

    if (hasSleeves) {
      const sleeveLen = blueprint.outfit === "tshirt_graphic" || blueprint.outfit === "hawaiian_shirt" ? 0.34 : 0.52;
      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.205, 0.21, sleeveLen, 24),
        sleeveMat,
      );
      sleeve.position.y = -sleeveLen * 0.44;
      sleeve.castShadow = true;
      armGroup.add(sleeve);
    }

    if (blueprint.pose === "waving" && side === 1) {
      armGroup.rotation.z = 2.45;
    } else if (blueprint.pose === "hero") {
      armGroup.rotation.z = side * -0.45;
    } else if (blueprint.pose === "grooving") {
      armGroup.rotation.z = side * -0.38;
      armGroup.rotation.x = side * 0.35;
    } else {
      armGroup.rotation.z = side * -0.14;
    }

    botGroup.add(armGroup);
  }

  // 4. Legs
  const legMat =
    blueprint.bottom === "jeans" || blueprint.bottom === "slacks"
      ? makeMat(blueprint.bottomColor || "#344966", { roughness: 0.82 })
      : shellMat;

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.34, 12, 24), legMat);
    leg.position.set(side * 0.36, -1.06, 0);
    leg.castShadow = true;
    botGroup.add(leg);
  }

  // 5. Held & Side Props
  addHeldProp(blueprint.heldProp, botGroup, -1);
  addSideProp(blueprint.sideProp, root);

  // Center vertically
  root.position.y = 0.08;
  return root;
}
