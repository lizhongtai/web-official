/* ==================== 24 UNIQUE PAPERCRAFT CHRISTMAS TREE POLAROIDS (ZERO REPEAT) ====================
   Motion Prompt #2-144 · MIT License (c) 2026 SimpleMkt · https://github.com/Lone3m-tech/christmas-tree-3d
   - 24 completely unique papercraft Christmas tree structures (NO palette-only repeats!)
   - High-DPI 2x Retina 720x900 front & back Polaroid faces, crisp non-overlapping text,
     and exact left-to-right 40-strip perspective rendering (never scrambled, never mirrored!).
   ======================================================================================================== */

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const TAU = Math.PI * 2;
const MAX_W = 20;
const hash = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

function rng(seed) {
  let s = (Math.floor(seed) * 16807 + 12345) % 2147483647; if (s <= 0) s += 2147483646;
  return (a, b) => { s = (s * 16807) % 2147483647; const r = (s - 1) / 2147483646; return a === undefined ? r : b === undefined ? (r * 2 - 1) * a : a + (b - a) * r; };
}

function rr(k, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); k.beginPath(); k.moveTo(x + r, y); k.arcTo(x + w, y, x + w, y + h, r); k.arcTo(x + w, y + h, x, y + h, r); k.arcTo(x, y + h, x, y, r); k.arcTo(x, y, x + w, y, r); k.closePath();
}

function drawFourPointStar(k, x, y, r, rot, alpha) {
  if (alpha <= .01 || r <= .5) return;
  k.save();
  k.globalAlpha = clamp(alpha);
  k.globalCompositeOperation = "lighter";
  k.translate(x, y);
  k.rotate(rot);
  k.fillStyle = "#FFFDF4";
  k.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const rd = i % 2 === 0 ? r : r * .17;
    i ? k.lineTo(Math.cos(a) * rd, Math.sin(a) * rd) : k.moveTo(Math.cos(a) * rd, Math.sin(a) * rd);
  }
  k.closePath();
  k.fill();
  k.restore();
}

function makeOrbSprite(r, g, b, sz = 48) {
  const c = document.createElement("canvas"); c.width = c.height = sz;
  const x = c.getContext("2d"), h = sz * .5;
  const gr = x.createRadialGradient(h, h, .5, h, h, h);
  gr.addColorStop(0, `rgba(${Math.min(255, r + 95)},${Math.min(255, g + 95)},${Math.min(255, b + 95)},1)`);
  gr.addColorStop(.24, `rgba(${r},${g},${b},.78)`);
  gr.addColorStop(.60, `rgba(${r},${g},${b},.16)`);
  gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, sz, sz);
  return c;
}

let cachedGoldOrb = null;
function getGoldOrb() {
  if (!cachedGoldOrb && typeof document !== "undefined") {
    cachedGoldOrb = makeOrbSprite(255, 206, 98, 48);
  }
  return cachedGoldOrb;
}

// High-DPI 2x Retina Front & Back Polaroid Canvases (720 x 900 pixels -> razor-sharp text & folds!)
export const PF_CW = 360;
export const PF_CH = 450;
export const PF_DPR = 2;

export // 24 Completely Unique Papercraft Tree Designs — EVERY card has its own distinct geometry & craft!
const PAPER_CATALOG = [
  { id: 0,  kind: "origami",     name: "棱面折纸松",   skyTop: "#13293D", skyBot: "#214E6B", hill: "#DCE9F2", c1: "#4AA976", c2: "#2A7F58", c3: "#18563A", acc1: "#F4D35E", acc2: "#EE5D52", pot: "#B56E42" },
  { id: 1,  kind: "pleated",     name: "风琴折扇树",   skyTop: "#1E1A2B", skyBot: "#3A273D", hill: "#F4E8DC", c1: "#D94A4E", c2: "#B22B35", c3: "#7B1822", acc1: "#F8E3A3", acc2: "#3D8C66", pot: "#C28B56" },
  { id: 2,  kind: "scalloped",   name: "云朵蕾丝树",   skyTop: "#101E34", skyBot: "#244366", hill: "#E6F0F8", c1: "#7EB2D4", c2: "#4F84AC", c3: "#2D577A", acc1: "#F6D87B", acc2: "#FFFFFF", pot: "#9E704D" },
  { id: 3,  kind: "quilled",     name: "衍纸盘旋树",   skyTop: "#0B1328", skyBot: "#1B2E52", hill: "#D7E2F0", c1: "#3A7E8C", c2: "#22586A", c3: "#123747", acc1: "#F5C453", acc2: "#F7EFE2", pot: "#8C5936" },
  { id: 4,  kind: "nordic",      name: "北欧镂空树",   skyTop: "#19222E", skyBot: "#2E4057", hill: "#EFEAE2", c1: "#588157", c2: "#3A5A40", c3: "#243B28", acc1: "#F2CC8F", acc2: "#E07A5F", pot: "#8F5D3C" },
  { id: 5,  kind: "rings",       name: "彩纸圆环树",   skyTop: "#241B2F", skyBot: "#45304F", hill: "#F7ECF0", c1: "#E99CB0", c2: "#CC6E89", c3: "#96445F", acc1: "#FCE19C", acc2: "#79B596", pot: "#C48A69" },
  { id: 6,  kind: "fringe",      name: "流苏剪纸树",   skyTop: "#14212B", skyBot: "#274352", hill: "#E8EFEA", c1: "#52B788", c2: "#40916C", c3: "#2D6A4F", acc1: "#FFD166", acc2: "#EF476F", pot: "#A8643B" },
  { id: 7,  kind: "mosaic",      name: "碎纸马赛克树", skyTop: "#1A1B2E", skyBot: "#2D3154", hill: "#EBE8F2", c1: "#5E8C6A", c2: "#E07A5F", c3: "#3D6A8A", acc1: "#F4D35E", acc2: "#F2E9E4", pot: "#7F5539" },
  { id: 8,  kind: "ribbon",      name: "螺旋纸带树",   skyTop: "#1F1624", skyBot: "#3D263E", hill: "#F5ECE8", c1: "#E05A5A", c2: "#F4D35E", c3: "#9E2A2B", acc1: "#FFF3D6", acc2: "#3D8C66", pot: "#B07D50" },
  { id: 9,  kind: "hearts",      name: "叠纸爱心树",   skyTop: "#291826", skyBot: "#4D2B42", hill: "#FCEEF2", c1: "#F28482", c2: "#D9535F", c3: "#9E2A3B", acc1: "#F6BD60", acc2: "#FFF5F7", pot: "#9A6345" },
  { id: 10, kind: "snowstack",   name: "剪纸雪花塔",   skyTop: "#0B192C", skyBot: "#1B3B5F", hill: "#EBF4FC", c1: "#D9EEFF", c2: "#9AD1F5", c3: "#5BA4D6", acc1: "#FFE58F", acc2: "#FFFFFF", pot: "#5B7B9A" },
  { id: 11, kind: "corrugated",  name: "瓦楞纸木条树", skyTop: "#1C1A17", skyBot: "#383028", hill: "#EFE4D4", c1: "#D4A373", c2: "#B07D50", c3: "#7F5432", acc1: "#2E6F50", acc2: "#FFF4DF", pot: "#5A3D2B" },
  { id: 12, kind: "crane",       name: "飞翼折纸树",   skyTop: "#102029", skyBot: "#1F3F4F", hill: "#E6F2F0", c1: "#64B6AC", c2: "#3E8E87", c3: "#25635E", acc1: "#F7D488", acc2: "#F28482", pot: "#9B6B43" },
  { id: 13, kind: "scales",      name: "松果鳞片树",   skyTop: "#19211B", skyBot: "#2F4234", hill: "#ECEFE8", c1: "#74A57F", c2: "#4C7C58", c3: "#2E5238", acc1: "#F2C14E", acc2: "#E66C5C", pot: "#8C5A3C" },
  { id: 14, kind: "arch",        name: "立体拱门纸树", skyTop: "#15192E", skyBot: "#29335C", hill: "#E8ECF5", c1: "#3B6E8C", c2: "#264B66", c3: "#163045", acc1: "#FFD97D", acc2: "#FFF7E6", pot: "#7C5236" },
  { id: 15, kind: "candycane",   name: "糖果条纹锥树", skyTop: "#231720", skyBot: "#442838", hill: "#FAF0F0", c1: "#E63946", c2: "#FFF8F0", c3: "#B51E2B", acc1: "#FFD166", acc2: "#2A9D8F", pot: "#C08552" },
  { id: 16, kind: "starstack",   name: "折纸星辰塔",   skyTop: "#0D1326", skyBot: "#1F2D52", hill: "#E4EAF5", c1: "#F6C95E", c2: "#E09F3E", c3: "#B57322", acc1: "#FFF8DC", acc2: "#8FD8FF", pot: "#6E472B" },
  { id: 17, kind: "bookfold",    name: "书页折痕古树", skyTop: "#221D1A", skyBot: "#3F352E", hill: "#F2EAE0", c1: "#EDE0CE", c2: "#D5BFA3", c3: "#A98F70", acc1: "#C84B31", acc2: "#346751", pot: "#6B442A" },
  { id: 18, kind: "cupcake",     name: "甜点褶裙纸树", skyTop: "#261B29", skyBot: "#48314C", hill: "#FBF0F4", c1: "#8AC6B0", c2: "#5FA38E", c3: "#3E7A69", acc1: "#FF8FA3", acc2: "#FFE082", pot: "#D48C70" },
  { id: 19, kind: "bauhaus",     name: "包豪斯积木树", skyTop: "#141824", skyBot: "#273045", hill: "#EAE8E1", c1: "#2A9D8F", c2: "#E9C46A", c3: "#E76F51", acc1: "#F4F1DE", acc2: "#264653", pot: "#3D405B" },
  { id: 20, kind: "ginkgo",      name: "扇叶标本纸树", skyTop: "#1A221E", skyBot: "#314239", hill: "#EEF0E6", c1: "#E9C46A", c2: "#C99A3B", c3: "#9A6F22", acc1: "#2A6F54", acc2: "#FFF6DB", pot: "#6D4C3D" },
  { id: 21, kind: "lantern",     name: "星月灯笼剪纸", skyTop: "#0A1022", skyBot: "#1A284A", hill: "#DCE5F2", c1: "#2A4B7C", c2: "#1C3459", c3: "#11223D", acc1: "#FFE07D", acc2: "#FFF8DC", pot: "#7A4F30" },
  { id: 22, kind: "ribbons",     name: "丝带蝴蝶结树", skyTop: "#24161D", skyBot: "#452634", hill: "#F7ECEF", c1: "#D93848", c2: "#A82030", c3: "#751220", acc1: "#FAD678", acc2: "#4A9E78", pot: "#9E6A44" },
  { id: 23, kind: "gingerbread", name: "姜饼糖霜纸树", skyTop: "#1F1714", skyBot: "#3B2A22", hill: "#F4EBE1", c1: "#C6834E", c2: "#9F6132", c3: "#75431E", acc1: "#FFF9F0", acc2: "#E04848", pot: "#5C351B" }
];
PAPER_CATALOG.forEach((it, i) => { it.label = `No.${String(i + 1).padStart(2, "0")} · ${it.name}`; });

// 8 Distinct Papercraft Diorama Backdrops (so cards never share the same plain background!)
function drawPolaroidBackdrop(k, px, py, pw, ph, entry, seed) {
  const rS = rng(seed * 73 + entry.id * 41 + 9);
  const bgKind = entry.id % 8;

  // Base gradient sky/wall
  const bg = k.createLinearGradient(0, py, 0, py + ph);
  bg.addColorStop(0, entry.skyTop);
  bg.addColorStop(1, entry.skyBot);
  k.fillStyle = bg;
  k.fillRect(px, py, pw, ph);

  if (bgKind === 0) {
    // 0: Moonlit Alpine Peaks & Warm Chalet Windows
    const mx = px + pw * .78, my = py + 52;
    const mh = k.createRadialGradient(mx, my, 8, mx, my, 66);
    mh.addColorStop(0, "rgba(255,244,205,.55)"); mh.addColorStop(1, "rgba(255,244,205,0)");
    k.fillStyle = mh; k.beginPath(); k.arc(mx, my, 66, 0, TAU); k.fill();
    k.fillStyle = "#FFF7DC"; k.beginPath(); k.arc(mx, my, 22, 0, TAU); k.fill();
    // Layered cut-paper snow mountains
    k.fillStyle = "rgba(255,255,255,.14)";
    k.beginPath(); k.moveTo(px, py + ph - 40); k.lineTo(px + pw * .25, py + ph - 148); k.lineTo(px + pw * .52, py + ph - 52); k.lineTo(px + pw * .76, py + ph - 134); k.lineTo(px + pw, py + ph - 46); k.lineTo(px + pw, py + ph); k.lineTo(px, py + ph); k.closePath(); k.fill();
    // Tiny warm glowing chalets on left & right snowbanks
    [[px + 34, py + ph - 54], [px + pw - 42, py + ph - 50]].forEach(([hx, hy]) => {
      k.fillStyle = "rgba(15,24,42,.82)"; k.fillRect(hx - 14, hy - 14, 28, 16);
      k.beginPath(); k.moveTo(hx - 18, hy - 14); k.lineTo(hx, hy - 28); k.lineTo(hx + 18, hy - 14); k.closePath(); k.fill();
      k.fillStyle = "#FFD978"; k.fillRect(hx - 7, hy - 10, 5, 6); k.fillRect(hx + 2, hy - 10, 5, 6);
    });
  } else if (bgKind === 1) {
    // 1: Cozy Arched Windowpane with Warm Indoor Candle Glow
    const wg = k.createRadialGradient(px + pw * .5, py + ph * .48, 12, px + pw * .5, py + ph * .48, pw * .62);
    wg.addColorStop(0, "rgba(255,214,128,.24)"); wg.addColorStop(1, "rgba(255,214,128,0)");
    k.fillStyle = wg; k.fillRect(px, py, pw, ph);
    k.strokeStyle = "rgba(255,240,210,.26)"; k.lineWidth = 4;
    k.beginPath(); k.arc(px + pw * .5, py + 115, pw * .38, Math.PI, 0); k.lineTo(px + pw * .88, py + ph - 42); k.lineTo(px + pw * .12, py + ph - 42); k.closePath(); k.stroke();
    k.lineWidth = 2.2;
    k.beginPath(); k.moveTo(px + pw * .5, py + 115 - pw * .38); k.lineTo(px + pw * .5, py + ph - 42); k.moveTo(px + pw * .12, py + 145); k.lineTo(px + pw * .88, py + 145); k.stroke();
  } else if (bgKind === 2) {
    // 2: Layered Papercraft Northern Lights (Aurora Ribbons!)
    [["rgba(72,238,196,.26)", 64], ["rgba(120,196,255,.24)", 96], ["rgba(196,136,255,.20)", 128]].forEach(([col, by], idx) => {
      k.fillStyle = col;
      k.beginPath(); k.moveTo(px, py + by);
      k.bezierCurveTo(px + pw * .3, py + by - 36 + idx * 8, px + pw * .7, py + by + 34 - idx * 6, px + pw, py + by - 14);
      k.lineTo(px + pw, py + by + 26);
      k.bezierCurveTo(px + pw * .7, py + by + 64, px + pw * .3, py + by - 6, px, py + by + 28);
      k.closePath(); k.fill();
    });
  } else if (bgKind === 3) {
    // 3: Vintage Festive Striped Wallpaper + Hanging Holiday Paper Bunting Flags!
    k.fillStyle = "rgba(255,255,255,.045)";
    for (let sx = px; sx < px + pw; sx += 22) k.fillRect(sx, py, 10, ph);
    // Hanging bunting string & colorful triangle flags across top!
    k.strokeStyle = "rgba(255,244,214,.65)"; k.lineWidth = 1.5;
    k.beginPath(); k.moveTo(px, py + 24); k.quadraticCurveTo(px + pw * .5, py + 58, px + pw, py + 22); k.stroke();
    const flagCols = [entry.acc1, entry.acc2, entry.c1, "#FFF5DC"];
    for (let f = 0; f < 9; f++) {
      const u = (f + .5) / 9, fx = px + u * pw, fy = py + 23 + Math.sin(u * Math.PI) * 18;
      k.fillStyle = flagCols[f % flagCols.length];
      k.beginPath(); k.moveTo(fx - 10, fy); k.lineTo(fx + 10, fy); k.lineTo(fx, fy + 16); k.closePath(); k.fill();
    }
  } else if (bgKind === 4) {
    // 4: Cathedral Stained-Glass Golden Sunburst Rays!
    const rx = px + pw * .5, ry = py + ph * .44;
    k.save();
    for (let i = 0; i < 16; i++) {
      const a0 = (i / 16) * TAU, a1 = ((i + .45) / 16) * TAU;
      k.fillStyle = i % 2 === 0 ? "rgba(255,226,142,.10)" : "rgba(255,255,255,.04)";
      k.beginPath(); k.moveTo(rx, ry); k.arc(rx, ry, pw * .85, a0, a1); k.closePath(); k.fill();
    }
    k.strokeStyle = "rgba(255,226,142,.22)"; k.lineWidth = 1.4;
    [54, 92, 128].forEach(rad => { k.beginPath(); k.arc(rx, ry, rad, 0, TAU); k.stroke(); });
    k.restore();
  } else if (bgKind === 5) {
    // 5: Multi-Layered Paper-Cut Theater Archway + Hanging Paper Snowflakes
    k.fillStyle = "rgba(255,255,255,.10)";
    k.beginPath(); k.rect(px, py, pw, ph); k.arc(px + pw * .5, py + ph * .46, pw * .42, 0, TAU, true); k.fill();
    k.strokeStyle = "rgba(255,255,255,.30)"; k.lineWidth = 2;
    k.beginPath(); k.arc(px + pw * .5, py + ph * .46, pw * .42, 0, TAU); k.stroke();
    [[px + 42, py + 44, 10], [px + pw - 44, py + 58, 12], [px + 66, py + 84, 8]].forEach(([sx, sy, sr]) => {
      k.strokeStyle = "rgba(255,255,255,.42)"; k.lineWidth = 1;
      k.beginPath(); k.moveTo(sx, py); k.lineTo(sx, sy); k.stroke();
      k.strokeStyle = "#FFFDF8"; k.lineWidth = 1.4;
      for (let a = 0; a < 3; a++) {
        const ang = a * Math.PI / 3;
        k.beginPath(); k.moveTo(sx - Math.cos(ang)*sr, sy - Math.sin(ang)*sr); k.lineTo(sx + Math.cos(ang)*sr, sy + Math.sin(ang)*sr); k.stroke();
      }
    });
  } else if (bgKind === 6) {
    // 6: Midnight Snowy Village Silhouettes + Warm Streetlamp Glow
    k.fillStyle = "rgba(8,14,28,.45)";
    const bld = [[0, 46, 56], [42, 34, 72], [238, 40, 66], [274, 44, 52]];
    bld.forEach(([bx, bw, bh]) => {
      k.fillRect(px + bx, py + ph - 48 - bh, bw, bh + 10);
      k.fillStyle = "#FFD978";
      k.fillRect(px + bx + 10, py + ph - 48 - bh + 14, 7, 9);
      k.fillRect(px + bx + 22, py + ph - 48 - bh + 14, 7, 9);
      k.fillStyle = "rgba(8,14,28,.45)";
    });
    // Warm streetlamp on left
    const lx = px + 36, ly = py + ph - 82;
    const lg = k.createRadialGradient(lx, ly, 2, lx, ly, 32);
    lg.addColorStop(0, "rgba(255,224,132,.68)"); lg.addColorStop(1, "rgba(255,224,132,0)");
    k.fillStyle = lg; k.beginPath(); k.arc(lx, ly, 32, 0, TAU); k.fill();
    k.fillStyle = "#FFF6D6"; k.beginPath(); k.arc(lx, ly, 3.5, 0, TAU); k.fill();
  } else {
    // 7: Vintage Kraft Botanical Collage with Corner Holly Leaves & Gold Foil Stars
    k.strokeStyle = "rgba(255,232,184,.18)"; k.lineWidth = 1.5;
    rr(k, px + 12, py + 12, pw - 24, ph - 24, 6); k.stroke();
    [[px + 26, py + 26, 1], [px + pw - 26, py + 26, -1]].forEach(([hx, hy, dir]) => {
      k.fillStyle = "#3E8C62";
      k.beginPath(); k.ellipse(hx + dir * 10, hy + 4, 12, 5.5, dir * .35, 0, TAU); k.fill();
      k.beginPath(); k.ellipse(hx + dir * 4, hy + 12, 11, 5, dir * 1.1, 0, TAU); k.fill();
      k.fillStyle = "#E64646";
      k.beginPath(); k.arc(hx, hy + 2, 3.6, 0, TAU); k.arc(hx + dir * 5, hy + 6, 3.2, 0, TAU); k.fill();
    });
  }

  // Delicate snow dots & 4-point foil stars in upper sky
  for (let i = 0; i < 24; i++) {
    const sx = px + rS(12, pw - 12), sy = py + rS(12, ph * .72), sr = 1.1 + rS(0, 2.0);
    k.fillStyle = i % 5 === 0 ? "rgba(255,232,160,.82)" : "rgba(255,252,242,.64)";
    k.beginPath(); k.arc(sx, sy, sr, 0, TAU); k.fill();
  }

  // Layered 2-tier cut-paper snow hill at bottom
  k.fillStyle = "rgba(255,255,255,.22)";
  k.beginPath(); k.moveTo(px, py + ph); k.lineTo(px, py + ph - 58);
  k.quadraticCurveTo(px + pw * .32, py + ph - 82, px + pw, py + ph - 52);
  k.lineTo(px + pw, py + ph); k.closePath(); k.fill();

  k.fillStyle = entry.hill;
  k.beginPath(); k.moveTo(px, py + ph); k.lineTo(px, py + ph - 46);
  k.quadraticCurveTo(px + pw * .58, py + ph - 66, px + pw, py + ph - 42);
  k.lineTo(px + pw, py + ph); k.closePath(); k.fill();
}

// Rich Layered Papercraft Christmas Ornaments + Fairy-Light Garlands + Wrapped Gifts around the base!
function drawPapercraftOrnaments(k, cx, topY, botY, entry, seed) {
  const h = botY - topY;
  const rS = rng(seed * 53 + entry.id * 89 + 17);

  // 1. Graceful draped fairy-light garlands with warm glowing mini-bulbs across the tree!
  const garlandRows = [.30, .54, .76];
  garlandRows.forEach((f, idx) => {
    const yL = topY + f * h - 6;
    const yR = topY + f * h + 8;
    const halfW = (24 + f * 66) * .88;
    k.save();
    k.strokeStyle = "rgba(255, 232, 168, .72)";
    k.lineWidth = 1.6;
    k.beginPath();
    k.moveTo(cx - halfW, yL);
    k.quadraticCurveTo(cx, (yL + yR) * .5 + 16, cx + halfW, yR);
    k.stroke();
    // Warm glowing fairy bulbs along the garland curve
    const bulbs = 4 + idx * 2;
    for (let b = 0; b <= bulbs; b++) {
      const u = b / bulbs, m = 1 - u;
      const bx = m * m * (cx - halfW) + 2 * m * u * cx + u * u * (cx + halfW);
      const by = m * m * yL + 2 * m * u * ((yL + yR) * .5 + 16) + u * u * yR;
      const gl = k.createRadialGradient(bx, by, .5, bx, by, 9);
      gl.addColorStop(0, "rgba(255,248,210,.95)");
      gl.addColorStop(.45, "rgba(255,204,96,.42)");
      gl.addColorStop(1, "rgba(255,204,96,0)");
      k.fillStyle = gl; k.beginPath(); k.arc(bx, by, 9, 0, TAU); k.fill();
      k.fillStyle = b % 2 === 0 ? "#FFF9DF" : entry.acc1;
      k.beginPath(); k.arc(bx, by, 2.7, 0, TAU); k.fill();
    }
    k.restore();
  });

  // 2. Dimensional glossy baubles, mini paper bows, snowflakes & golden bells pinned onto the tree!
  const ornPalette = [entry.acc1, entry.acc2, "#E84A52", "#FFD76A", "#FFF9EE"];
  const ornCount = 11;
  for (let i = 0; i < ornCount; i++) {
    const f = .20 + (i / (ornCount - 1)) * .68;
    const halfW = 18 + f * 62;
    const side = (i % 2 === 0 ? -1 : 1) * (.22 + rS(0, .62));
    const ox = cx + side * halfW;
    const oy = topY + f * h + rS(-5, 5);
    const kind = (i + entry.id) % 4;
    const col = ornPalette[(i + entry.id) % ornPalette.length];

    k.save();
    k.translate(ox, oy);
    k.shadowColor = "rgba(0,0,0,.32)"; k.shadowBlur = 4; k.shadowOffsetY = 2;
    if (kind === 0 || kind === 1) {
      // Glossy 3D paper bauble with gold cap & crisp specular shine
      const r = 5.4 + rS(0, 2.4);
      k.fillStyle = "#F5C453"; k.fillRect(-2, -r - 2.2, 4, 2.6);
      k.fillStyle = col; k.beginPath(); k.arc(0, 0, r, 0, TAU); k.fill();
      k.fillStyle = "rgba(255,255,255,.55)"; k.beginPath(); k.arc(-r * .32, -r * .32, r * .28, 0, TAU); k.fill();
    } else if (kind === 2) {
      // Tiny festive paper bow
      k.fillStyle = col === "#FFF9EE" ? "#E2444C" : col;
      k.beginPath(); k.ellipse(-4.5, 0, 5, 3.2, -.25, 0, TAU); k.fill();
      k.beginPath(); k.ellipse( 4.5, 0, 5, 3.2,  .25, 0, TAU); k.fill();
      k.fillStyle = "#FFE28A"; k.beginPath(); k.arc(0, 0, 2.4, 0, TAU); k.fill();
    } else {
      // Crisp 4-point paper-foil star ornament
      k.fillStyle = "#FFF5CC";
      k.beginPath();
      for (let p = 0; p < 8; p++) {
        const a = p * Math.PI / 4, rd = p % 2 === 0 ? 7.2 : 2.6;
        p ? k.lineTo(Math.cos(a) * rd, Math.sin(a) * rd) : k.moveTo(Math.cos(a) * rd, Math.sin(a) * rd);
      }
      k.closePath(); k.fill();
    }
    k.restore();
  }

  // 3. Charming Wrapped Paper Gift Boxes piled under the tree!
  const gifts = [
    { x: cx - 52, y: botY + 8,  w: 28, h: 22, box: "#D93B44", rib: "#FFE07D", tilt: -.05 },
    { x: cx + 46, y: botY + 6,  w: 32, h: 24, box: "#2D8A62", rib: "#F8E3A3", tilt:  .04 },
    { x: cx - 26, y: botY + 14, w: 22, h: 17, box: "#F2C14E", rib: "#C92E38", tilt:  .03 },
    { x: cx + 22, y: botY + 15, w: 20, h: 16, box: "#4A80B4", rib: "#FFF5DF", tilt: -.04 }
  ];
  gifts.forEach(g => {
    k.save();
    k.translate(g.x, g.y);
    k.rotate(g.tilt);
    k.shadowColor = "rgba(0,0,0,.28)"; k.shadowBlur = 5; k.shadowOffsetY = 3;
    // Box body
    k.fillStyle = g.box; rr(k, -g.w * .5, -g.h * .5, g.w, g.h, 3); k.fill();
    // Lid highlight
    k.fillStyle = "rgba(255,255,255,.16)"; k.fillRect(-g.w * .5 - 1, -g.h * .5, g.w + 2, 5);
    // Cross ribbons
    k.fillStyle = g.rib;
    k.fillRect(-2.5, -g.h * .5, 5, g.h);
    k.fillRect(-g.w * .5, -2.5, g.w, 5);
    // Tiny top bow loops
    k.beginPath(); k.ellipse(-4, -g.h * .5 - 2, 4.2, 2.4, -.3, 0, TAU); k.ellipse(4, -g.h * .5 - 2, 4.2, 2.4, .3, 0, TAU); k.fill();
    k.restore();
  });
}

function drawPaperTopper(k, cx, ty, kind, entry) {
  k.save();
  k.translate(cx, ty);
  k.shadowColor = "rgba(0,0,0,.28)"; k.shadowBlur = 4; k.shadowOffsetY = 2;
  if (kind === 0) {
    k.fillStyle = entry.acc1;
    k.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 === 0 ? 15 : 6.5;
      i ? k.lineTo(Math.cos(a) * r, Math.sin(a) * r) : k.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    k.closePath(); k.fill();
    k.fillStyle = "rgba(255,255,255,.32)";
    k.beginPath(); k.moveTo(0, -15); k.lineTo(0, 0); k.lineTo(4.2, -5.2); k.closePath(); k.fill();
  } else if (kind === 1) {
    k.fillStyle = entry.acc2;
    k.beginPath(); k.ellipse(-8, 0, 9, 5.5, -.22, 0, TAU); k.fill();
    k.beginPath(); k.ellipse( 8, 0, 9, 5.5,  .22, 0, TAU); k.fill();
    k.fillStyle = entry.acc1;
    k.beginPath(); k.arc(0, 0, 4.2, 0, TAU); k.fill();
  } else if (kind === 2) {
    k.fillStyle = entry.acc1;
    k.beginPath(); k.arc(0, 0, 12, .4, TAU - .4); k.arc(4.5, -1, 9.5, TAU - .7, .7, true); k.closePath(); k.fill();
  } else {
    k.fillStyle = entry.acc1;
    k.beginPath(); k.moveTo(0, -16); k.lineTo(10, 0); k.lineTo(0, 12); k.lineTo(-10, 0); k.closePath(); k.fill();
    k.fillStyle = "rgba(0,0,0,.14)";
    k.beginPath(); k.moveTo(0, -16); k.lineTo(10, 0); k.lineTo(0, 12); k.closePath(); k.fill();
  }
  k.restore();
}

function drawPaperTreeCraft(k, cx, topY, botY, entry, seed) {
  const h = botY - topY, kind = entry.kind;
  const rSeed = rng(seed * 97 + entry.id * 31 + 7);

  // Paper pot / trunk base
  k.save();
  k.shadowColor = "rgba(0,0,0,.28)"; k.shadowBlur = 6; k.shadowOffsetY = 3;
  k.fillStyle = entry.pot;
  k.beginPath();
  k.moveTo(cx - 21, botY - 2); k.lineTo(cx + 21, botY - 2);
  k.lineTo(cx + 15, botY + 25); k.lineTo(cx - 15, botY + 25);
  k.closePath(); k.fill();
  k.fillStyle = "rgba(255,255,255,.18)";
  k.fillRect(cx - 24, botY - 5, 48, 6);
  k.restore();

  if (kind === "origami") {
    for (let i = 3; i >= 0; i--) {
      const f = i / 3, yA = topY + f * h * .58, tH = h * (.36 + f * .14), hW = 34 + f * 62, yB = yA + tH;
      k.save(); k.shadowColor = "rgba(0,0,0,.32)"; k.shadowBlur = 9; k.shadowOffsetY = 5;
      k.fillStyle = entry.c1; k.beginPath(); k.moveTo(cx, yA); k.lineTo(cx - hW, yB); k.lineTo(cx, yB + 10); k.closePath(); k.fill();
      k.fillStyle = entry.c3; k.beginPath(); k.moveTo(cx, yA); k.lineTo(cx + hW, yB); k.lineTo(cx, yB + 10); k.closePath(); k.fill();
      k.strokeStyle = "rgba(255,255,255,.35)"; k.lineWidth = 1.2; k.beginPath(); k.moveTo(cx, yA); k.lineTo(cx, yB + 10); k.stroke();
      k.restore();
      for (let d = 0; d < 2 + i; d++) {
        k.fillStyle = d % 2 ? entry.acc2 : entry.acc1;
        k.beginPath(); k.arc(cx + (rSeed() - .5) * hW * 1.2, yA + tH * (.45 + rSeed() * .42), 4.2, 0, TAU); k.fill();
      }
    }
  } else if (kind === "pleated") {
    for (let i = 4; i >= 0; i--) {
      const f = i / 4, yT = topY + f * h * .64, tH = h * (.30 + f * .08), hW = 28 + f * 68, folds = 6 + i * 2;
      k.save(); k.shadowColor = "rgba(0,0,0,.30)"; k.shadowBlur = 8; k.shadowOffsetY = 4;
      for (let fl = 0; fl < folds; fl++) {
        const xL = lerp(cx - hW, cx + hW, fl / folds), xR = lerp(cx - hW, cx + hW, (fl + 1) / folds);
        const xTL = lerp(cx - hW * .24, cx + hW * .24, fl / folds), xTR = lerp(cx - hW * .24, cx + hW * .24, (fl + 1) / folds);
        k.fillStyle = fl % 2 === 0 ? entry.c1 : entry.c3;
        k.beginPath(); k.moveTo(xTL, yT); k.lineTo(xTR, yT); k.lineTo(xR, yT + tH + (fl % 2 ? -2 : 5)); k.lineTo(xL, yT + tH + (fl % 2 ? 5 : -2)); k.closePath(); k.fill();
      }
      k.restore();
    }
  } else if (kind === "scalloped") {
    for (let i = 3; i >= 0; i--) {
      const f = i / 3, yA = topY + f * h * .56, tH = h * (.38 + f * .12), hW = 34 + f * 64, yB = yA + tH, scs = 4 + i * 2;
      k.save(); k.shadowColor = "rgba(0,0,0,.32)"; k.shadowBlur = 10; k.shadowOffsetY = 5;
      k.fillStyle = i % 2 === 0 ? entry.c1 : entry.c2;
      k.beginPath(); k.moveTo(cx, yA); k.lineTo(cx + hW, yB - 6);
      for (let s = scs - 1; s >= 0; s--) {
        const x1 = lerp(cx - hW, cx + hW, (s + 1) / scs), x0 = lerp(cx - hW, cx + hW, s / scs);
        k.quadraticCurveTo((x0 + x1) * .5, yB + 14, x0, yB - 6);
      }
      k.closePath(); k.fill(); k.restore();
      k.fillStyle = "#FFFDF8";
      for (let s = 0; s < scs; s++) { k.beginPath(); k.arc(lerp(cx - hW, cx + hW, (s + .5) / scs), yB - 1, 2.8, 0, TAU); k.fill(); }
    }
  } else if (kind === "quilled") {
    for (let i = 6; i >= 0; i--) {
      const f = i / 6, y = topY + 14 + f * (h - 24), hW = 16 + f * 78;
      k.save(); k.shadowColor = "rgba(0,0,0,.32)"; k.shadowBlur = 7; k.shadowOffsetY = 4;
      k.strokeStyle = i % 2 === 0 ? entry.c1 : entry.c2; k.lineWidth = 17 + f * 6; k.lineCap = "round";
      k.beginPath(); k.moveTo(cx - hW, y); k.quadraticCurveTo(cx, y + 14, cx + hW, y - 4); k.stroke();
      k.strokeStyle = "rgba(255,255,255,.42)"; k.lineWidth = 2.2;
      k.beginPath(); k.moveTo(cx - hW, y - 5); k.quadraticCurveTo(cx, y + 9, cx + hW, y - 9); k.stroke();
      k.restore();
      const rx = i % 2 === 0 ? cx - hW * .62 : cx + hW * .62;
      k.fillStyle = i % 2 === 0 ? entry.acc1 : entry.acc2; k.beginPath(); k.arc(rx, y + 2, 6, 0, TAU); k.fill();
    }
  } else if (kind === "nordic") {
    for (let l = 2; l >= 0; l--) {
      const sc = 1 - l * .13, offY = l * 5;
      k.save(); k.shadowColor = "rgba(0,0,0,.34)"; k.shadowBlur = 10; k.shadowOffsetY = 5;
      k.fillStyle = l === 2 ? entry.c3 : l === 1 ? entry.c2 : entry.c1;
      k.beginPath(); k.moveTo(cx, topY + offY);
      for (let b = 0; b < 4; b++) {
        const bf = (b + 1) / 4, yT = topY + offY + bf * (h - offY), wO = (28 + bf * 72) * sc;
        k.quadraticCurveTo(cx + wO * .62, yT - 18, cx + wO, yT);
        if (b < 3) k.lineTo(cx + wO * .58, yT - 4);
      }
      k.lineTo(cx, botY + 2);
      for (let b = 3; b >= 0; b--) {
        const bf = (b + 1) / 4, yT = topY + offY + bf * (h - offY), wO = (28 + bf * 72) * sc;
        k.lineTo(cx - wO, yT);
        if (b > 0) k.quadraticCurveTo(cx - wO * .62, yT - 18, cx - wO * .58, yT - 4);
      }
      k.closePath(); k.fill(); k.restore();
    }
    k.fillStyle = "#FFFDF8";
    for (let d = 0; d < 4; d++) {
      const dy = topY + 34 + d * (h * .20), dw = 6 + d * 2.5;
      k.beginPath(); k.moveTo(cx, dy - dw); k.lineTo(cx + dw * .7, dy); k.lineTo(cx, dy + dw); k.lineTo(cx - dw * .7, dy); k.closePath(); k.fill();
    }
  } else if (kind === "rings") {
    // 6. Stacked colorful paper rings / donuts
    for (let i = 5; i >= 0; i--) {
      const f = i / 5, y = topY + 18 + f * (h - 28), rx = 20 + f * 72, ry = 10 + f * 12;
      k.save(); k.shadowColor = "rgba(0,0,0,.32)"; k.shadowBlur = 8; k.shadowOffsetY = 5;
      k.fillStyle = i % 3 === 0 ? entry.c1 : i % 3 === 1 ? entry.c2 : entry.c3;
      k.beginPath(); k.ellipse(cx, y, rx, ry, 0, 0, TAU); k.fill();
      k.fillStyle = entry.acc1;
      k.beginPath(); k.ellipse(cx, y - 2, rx * .36, ry * .32, 0, 0, TAU); k.fill();
      k.restore();
    }
  } else if (kind === "fringe") {
    // 7. Piñata cut-paper fringe tassels
    for (let i = 6; i >= 0; i--) {
      const f = i / 6, y = topY + 10 + f * (h - 30), hW = 20 + f * 76, tH = 34;
      const strips = 10 + i * 3;
      k.save(); k.shadowColor = "rgba(0,0,0,.28)"; k.shadowBlur = 6; k.shadowOffsetY = 4;
      for (let s = 0; s < strips; s++) {
        const sx = lerp(cx - hW, cx + hW, s / (strips - 1));
        k.fillStyle = (s + i) % 3 === 0 ? entry.c1 : (s + i) % 3 === 1 ? entry.c2 : entry.c3;
        k.fillRect(sx - 3.2, y, 5.4, tH - (s % 2) * 4);
      }
      k.restore();
    }
  } else if (kind === "mosaic") {
    // 8. Paper-scrap triangle mosaic tree
    const rows = 6;
    for (let r = rows - 1; r >= 0; r--) {
      const y0 = topY + (r / rows) * h, y1 = topY + ((r + 1) / rows) * h;
      const w0 = (r / rows) * 90, w1 = ((r + 1) / rows) * 94;
      const cols = r + 2;
      for (let c = 0; c < cols; c++) {
        const xA = lerp(cx - w0, cx + w0, c / Math.max(1, cols - 1));
        const xB = lerp(cx - w1, cx + w1, c / cols);
        const xC = lerp(cx - w1, cx + w1, (c + 1) / cols);
        k.save(); k.shadowColor = "rgba(0,0,0,.25)"; k.shadowBlur = 4; k.shadowOffsetY = 2;
        const pick = (r * 5 + c * 3) % 4;
        k.fillStyle = pick === 0 ? entry.c1 : pick === 1 ? entry.c2 : pick === 2 ? entry.c3 : entry.acc1;
        k.beginPath(); k.moveTo(xA, y0 + 2); k.lineTo(xC - 2, y1 - 2); k.lineTo(xB + 2, y1 - 2); k.closePath(); k.fill();
        k.restore();
      }
    }
  } else if (kind === "ribbon") {
    // 9. Continuous folding zigzag S-ribbon paper tree
    const zigs = 6;
    for (let i = zigs - 1; i >= 0; i--) {
      const f0 = i / zigs, f1 = (i + 1) / zigs;
      const y0 = topY + f0 * h, y1 = topY + f1 * h;
      const w0 = 14 + f0 * 78, w1 = 14 + f1 * 78;
      const dir = i % 2 === 0 ? 1 : -1;
      // Back fold ribbon
      k.fillStyle = entry.c3;
      k.beginPath(); k.moveTo(cx - dir * w0, y0 + 10); k.lineTo(cx + dir * w1, y1 + 2); k.lineTo(cx + dir * w1, y1 + 14); k.lineTo(cx - dir * w0, y0 + 22); k.closePath(); k.fill();
      // Front bright ribbon
      k.save(); k.shadowColor = "rgba(0,0,0,.32)"; k.shadowBlur = 7; k.shadowOffsetY = 4;
      k.fillStyle = entry.c1;
      k.beginPath(); k.moveTo(cx + dir * w0, y0); k.lineTo(cx - dir * w1, y1 - 4); k.lineTo(cx - dir * w1, y1 + 10); k.lineTo(cx + dir * w0, y0 + 14); k.closePath(); k.fill();
      k.strokeStyle = entry.c2; k.lineWidth = 2; k.stroke();
      k.restore();
    }
  } else if (kind === "hearts") {
    // 10. Stacked layered paper hearts tree
    for (let i = 4; i >= 0; i--) {
      const f = i / 4, y = topY + 26 + f * (h - 46), sz = 24 + f * 48;
      k.save(); k.translate(cx, y); k.shadowColor = "rgba(0,0,0,.32)"; k.shadowBlur = 9; k.shadowOffsetY = 5;
      k.fillStyle = i % 3 === 0 ? entry.c1 : i % 3 === 1 ? entry.c2 : entry.c3;
      k.beginPath();
      k.moveTo(0, sz * .55);
      k.bezierCurveTo(-sz * 1.15, sz * .1, -sz * 1.05, -sz * .75, 0, -sz * .25);
      k.bezierCurveTo( sz * 1.05, -sz * .75,  sz * 1.15, sz * .1, 0, sz * .55);
      k.closePath(); k.fill();
      k.strokeStyle = "rgba(255,255,255,.35)"; k.lineWidth = 1.4; k.stroke();
      k.restore();
    }
  } else if (kind === "snowstack") {
    // 11. Stacked 6-point cut-paper snowflake tower
    for (let i = 4; i >= 0; i--) {
      const f = i / 4, y = topY + 22 + f * (h - 40), rad = 22 + f * 58;
      k.save(); k.translate(cx, y); k.scale(1, .52); k.shadowColor = "rgba(0,0,0,.30)"; k.shadowBlur = 8; k.shadowOffsetY = 6;
      k.strokeStyle = i % 2 === 0 ? entry.c1 : entry.c2; k.lineWidth = 6.5; k.lineCap = "round";
      for (let a = 0; a < 6; a++) {
        k.save(); k.rotate(a * Math.PI / 3 + i * .22);
        k.beginPath(); k.moveTo(0, 0); k.lineTo(0, -rad);
        k.moveTo(0, -rad * .55); k.lineTo(-rad * .25, -rad * .78);
        k.moveTo(0, -rad * .55); k.lineTo( rad * .25, -rad * .78);
        k.stroke(); k.restore();
      }
      k.fillStyle = entry.acc1; k.beginPath(); k.arc(0, 0, 8, 0, TAU); k.fill();
      k.restore();
    }
  } else if (kind === "corrugated") {
    // 12. Horizontal corrugated kraft cardboard slats tree
    const bars = 9;
    for (let i = 0; i < bars; i++) {
      const f = i / (bars - 1), y = topY + 10 + f * (h - 24), w = 30 + f * 158, bh = 15;
      const offX = (i % 2 === 0 ? -1 : 1) * 5;
      k.save(); k.shadowColor = "rgba(0,0,0,.32)"; k.shadowBlur = 6; k.shadowOffsetY = 4;
      k.fillStyle = i % 2 === 0 ? entry.c1 : entry.c2;
      rr(k, cx - w * .5 + offX, y, w, bh, 4); k.fill();
      // Corrugated vertical flute lines
      k.strokeStyle = "rgba(60,32,12,.22)"; k.lineWidth = 1.2;
      for (let x = cx - w * .5 + offX + 6; x < cx + w * .5 + offX - 4; x += 6) {
        k.beginPath(); k.moveTo(x, y + 1); k.lineTo(x, y + bh - 1); k.stroke();
      }
      k.restore();
      k.fillStyle = i % 2 ? entry.acc1 : entry.acc2;
      k.beginPath(); k.arc(cx + offX + (i % 2 ? w * .32 : -w * .32), y + bh * .5, 3.8, 0, TAU); k.fill();
    }
  } else if (kind === "crane") {
    // 13. Japanese origami swept-wing pagoda tiers
    for (let i = 4; i >= 0; i--) {
      const f = i / 4, yT = topY + f * h * .64, tH = h * .28, hW = 30 + f * 68;
      k.save(); k.shadowColor = "rgba(0,0,0,.34)"; k.shadowBlur = 9; k.shadowOffsetY = 5;
      k.fillStyle = i % 2 === 0 ? entry.c1 : entry.c2;
      k.beginPath();
      k.moveTo(cx, yT);
      k.quadraticCurveTo(cx + hW * .45, yT + tH * .75, cx + hW, yT + tH * .55); // upturned wing tip!
      k.quadraticCurveTo(cx + hW * .5, yT + tH * 1.05, cx, yT + tH * .88);
      k.quadraticCurveTo(cx - hW * .5, yT + tH * 1.05, cx - hW, yT + tH * .55);
      k.quadraticCurveTo(cx - hW * .45, yT + tH * .75, cx, yT);
      k.closePath(); k.fill();
      k.fillStyle = "rgba(0,0,0,.12)";
      k.beginPath(); k.moveTo(cx, yT); k.quadraticCurveTo(cx + hW * .45, yT + tH * .75, cx + hW, yT + tH * .55); k.quadraticCurveTo(cx + hW * .5, yT + tH * 1.05, cx, yT + tH * .88); k.closePath(); k.fill();
      k.restore();
    }
  } else if (kind === "scales") {
    // 14. Overlapping pinecone paper-scale shingles
    const rows = 7;
    for (let r = rows - 1; r >= 0; r--) {
      const f = r / (rows - 1), y = topY + 16 + f * (h - 26), cnt = r + 2, spanW = 14 + f * 144;
      for (let c = 0; c < cnt; c++) {
        const sx = cnt === 1 ? cx : lerp(cx - spanW * .5, cx + spanW * .5, c / (cnt - 1));
        k.save(); k.shadowColor = "rgba(0,0,0,.28)"; k.shadowBlur = 5; k.shadowOffsetY = 3;
        k.fillStyle = (r + c) % 3 === 0 ? entry.c1 : (r + c) % 3 === 1 ? entry.c2 : entry.c3;
        k.beginPath(); k.arc(sx, y, 16, 0, Math.PI); k.lineTo(sx, y - 14); k.closePath(); k.fill();
        k.strokeStyle = "rgba(255,255,255,.26)"; k.lineWidth = 1; k.stroke();
        k.restore();
      }
    }
  } else if (kind === "arch") {
    // 15. Pop-up Gothic paper arch & rose-window cutout tree
    k.save(); k.shadowColor = "rgba(0,0,0,.35)"; k.shadowBlur = 12; k.shadowOffsetY = 6;
    k.fillStyle = entry.c1;
    k.beginPath(); k.moveTo(cx, topY); k.quadraticCurveTo(cx + 96, topY + h * .55, cx + 88, botY); k.lineTo(cx - 88, botY); k.quadraticCurveTo(cx - 96, topY + h * .55, cx, topY); k.closePath(); k.fill();
    k.restore();
    // Glowing golden inner paper arch cutouts
    k.fillStyle = entry.acc1;
    k.beginPath(); k.arc(cx, topY + h * .34, 18, 0, TAU); k.fill();
    k.strokeStyle = entry.c2; k.lineWidth = 2.5;
    for (let a = 0; a < 8; a++) { const ang = a * Math.PI / 4; k.beginPath(); k.moveTo(cx, topY + h * .34); k.lineTo(cx + Math.cos(ang) * 18, topY + h * .34 + Math.sin(ang) * 18); k.stroke(); }
    [-34, 0, 34].forEach(ox => {
      k.fillStyle = entry.acc2;
      k.beginPath(); k.arc(cx + ox, botY - 46, 11, Math.PI, 0); k.lineTo(cx + ox + 11, botY - 12); k.lineTo(cx + ox - 11, botY - 12); k.closePath(); k.fill();
    });
  } else if (kind === "candycane") {
    // 16. Rolled candy-cane striped paper cone tree
    k.save(); k.shadowColor = "rgba(0,0,0,.34)"; k.shadowBlur = 10; k.shadowOffsetY = 5;
    k.beginPath(); k.moveTo(cx, topY); k.lineTo(cx + 88, botY); k.quadraticCurveTo(cx, botY + 14, cx - 88, botY); k.closePath();
    k.fillStyle = entry.c2; k.fill(); k.clip();
    k.fillStyle = entry.c1;
    for (let y = topY - 40; y < botY + 80; y += 28) {
      k.beginPath(); k.moveTo(cx - 110, y); k.lineTo(cx + 110, y - 48); k.lineTo(cx + 110, y - 34); k.lineTo(cx - 110, y + 14); k.closePath(); k.fill();
    }
    // Right-side cone shading
    const sh = k.createLinearGradient(cx - 88, 0, cx + 88, 0);
    sh.addColorStop(0, "rgba(255,255,255,.12)"); sh.addColorStop(.55, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,.28)");
    k.fillStyle = sh; k.fillRect(cx - 95, topY, 190, h + 20);
    k.restore();
  } else if (kind === "starstack") {
    // 17. Stacked rotated origami 5-point stars tower
    for (let i = 5; i >= 0; i--) {
      const f = i / 5, y = topY + 20 + f * (h - 32), rO = 20 + f * 66, rI = rO * .46;
      k.save(); k.translate(cx, y); k.rotate(i * .24); k.scale(1, .56);
      k.shadowColor = "rgba(0,0,0,.32)"; k.shadowBlur = 8; k.shadowOffsetY = 6;
      k.fillStyle = i % 3 === 0 ? entry.c1 : i % 3 === 1 ? entry.c2 : entry.c3;
      k.beginPath();
      for (let p = 0; p < 10; p++) {
        const a = -Math.PI / 2 + p * Math.PI / 5, rr0 = p % 2 === 0 ? rO : rI;
        p ? k.lineTo(Math.cos(a) * rr0, Math.sin(a) * rr0) : k.moveTo(Math.cos(a) * rr0, Math.sin(a) * rr0);
      }
      k.closePath(); k.fill(); k.restore();
    }
  } else if (kind === "bookfold") {
    // 18. Vintage folded-book-pages vertical fan tree
    const pages = 9;
    for (let p = 0; p < pages; p++) {
      const u = (p / (pages - 1)) * 2 - 1; // [-1..1]
      const tipX = cx + u * 88;
      k.save(); k.shadowColor = "rgba(0,0,0,.25)"; k.shadowBlur = 6; k.shadowOffsetX = u * 4;
      k.fillStyle = p % 2 === 0 ? entry.c1 : entry.c2;
      k.beginPath(); k.moveTo(cx, topY); k.lineTo(tipX, botY - Math.abs(u) * 14); k.lineTo(cx, botY + 6); k.closePath(); k.fill();
      k.strokeStyle = entry.c3; k.lineWidth = 1; k.stroke();
      k.restore();
    }
    k.strokeStyle = entry.acc1; k.lineWidth = 3;
    k.beginPath(); k.moveTo(cx, topY); k.lineTo(cx, botY + 6); k.stroke();
  } else if (kind === "cupcake") {
    // 19. Ruffled paper-cupcake-liner tiers with sprinkles
    for (let i = 4; i >= 0; i--) {
      const f = i / 4, y = topY + 14 + f * (h - 46), hW = 24 + f * 68, tH = 38;
      k.save(); k.shadowColor = "rgba(0,0,0,.28)"; k.shadowBlur = 7; k.shadowOffsetY = 4;
      k.fillStyle = i % 2 === 0 ? entry.c1 : entry.c2;
      k.beginPath(); k.moveTo(cx - hW * .65, y); k.lineTo(cx + hW * .65, y); k.lineTo(cx + hW, y + tH);
      for (let w = 8; w >= 0; w--) k.lineTo(lerp(cx - hW, cx + hW, w / 8), y + tH + (w % 2 ? 7 : -2));
      k.closePath(); k.fill(); k.restore();
      // Sugar sprinkles
      for (let s = 0; s < 5 + i; s++) {
        k.fillStyle = s % 2 ? entry.acc1 : entry.acc2;
        k.beginPath(); k.arc(cx + (rSeed() - .5) * hW * 1.4, y + 10 + rSeed() * 20, 3.6, 0, TAU); k.fill();
      }
    }
  } else if (kind === "bauhaus") {
    // 20. Bauhaus architectural stepped paper blocks
    const blocks = [[0, 38, 28, entry.c1], [-12, 68, 26, entry.c2], [10, 98, 28, entry.c3], [-8, 134, 30, entry.c1], [4, 168, 32, entry.acc2]];
    let yCur = topY + 6;
    blocks.forEach(([ox, bw, bh, col], i) => {
      k.save(); k.shadowColor = "rgba(0,0,0,.34)"; k.shadowBlur = 8; k.shadowOffsetY = 5;
      k.fillStyle = col; k.fillRect(cx - bw * .5 + ox, yCur, bw, bh);
      k.fillStyle = entry.acc1;
      k.beginPath(); k.arc(cx + ox + (i % 2 ? bw * .28 : -bw * .28), yCur + bh * .5, 6.5, 0, TAU); k.fill();
      k.restore();
      yCur += bh + 6;
    });
  } else if (kind === "ginkgo") {
    // 21. Radial fan-leaf pressed paper herbarium tree
    for (let i = 5; i >= 0; i--) {
      const f = i / 5, y = topY + 26 + f * (h - 36), spread = 22 + f * 58;
      [-1, 1].forEach(side => {
        k.save(); k.translate(cx, y); k.rotate(side * (.52 + f * .32));
        k.shadowColor = "rgba(0,0,0,.28)"; k.shadowBlur = 6; k.shadowOffsetY = 3;
        k.fillStyle = i % 2 === 0 ? entry.c1 : entry.c2;
        k.beginPath(); k.moveTo(0, 0); k.arc(0, 0, spread, -Math.PI * .72, -Math.PI * .28); k.closePath(); k.fill();
        k.strokeStyle = "rgba(255,255,255,.35)"; k.lineWidth = 1; k.stroke();
        k.restore();
      });
    }
    k.strokeStyle = entry.acc1; k.lineWidth = 3; k.beginPath(); k.moveTo(cx, topY + 12); k.lineTo(cx, botY); k.stroke();
  } else if (kind === "lantern") {
    // 22. Cut-paper glowing star & moon lantern tree
    k.save(); k.shadowColor = "rgba(0,0,0,.38)"; k.shadowBlur = 10; k.shadowOffsetY = 5;
    k.fillStyle = entry.c1;
    k.beginPath(); k.moveTo(cx, topY); k.lineTo(cx + 90, botY); k.lineTo(cx - 90, botY); k.closePath(); k.fill();
    k.strokeStyle = entry.acc1; k.lineWidth = 2.4; k.stroke(); k.restore();
    // Warm inner glowing paper cutouts
    k.save(); k.shadowColor = entry.acc1; k.shadowBlur = 12; k.fillStyle = entry.acc1;
    [[0, .30, 12], [-20, .54, 9], [22, .56, 9], [-36, .78, 10], [0, .74, 13], [36, .80, 9]].forEach(([ox, fy, r]) => {
      const sy = topY + h * fy;
      k.beginPath();
      for (let p = 0; p < 8; p++) { const a = p * Math.PI / 4, rd = p % 2 === 0 ? r : r * .36; p ? k.lineTo(cx + ox + Math.cos(a) * rd, sy + Math.sin(a) * rd) : k.moveTo(cx + ox + Math.cos(a) * rd, sy + Math.sin(a) * rd); }
      k.closePath(); k.fill();
    });
    k.restore();
  } else if (kind === "ribbons") {
    // 23. Stacked paper-bow ribbon tree
    for (let i = 6; i >= 0; i--) {
      const f = i / 6, y = topY + 18 + f * (h - 32), w = 18 + f * 66, bh = 11 + f * 6;
      k.save(); k.translate(cx, y); k.shadowColor = "rgba(0,0,0,.30)"; k.shadowBlur = 7; k.shadowOffsetY = 4;
      k.fillStyle = i % 2 === 0 ? entry.c1 : entry.c2;
      k.beginPath(); k.ellipse(-w * .52, 0, w * .52, bh, -.14, 0, TAU); k.fill();
      k.beginPath(); k.ellipse( w * .52, 0, w * .52, bh,  .14, 0, TAU); k.fill();
      k.fillStyle = entry.acc1; k.beginPath(); k.arc(0, 0, 5.5 + f * 3, 0, TAU); k.fill();
      k.restore();
    }
  } else {
    // 24. Gingerbread cookie paper tree with white icing piping & candy buttons
    for (let i = 3; i >= 0; i--) {
      const f = i / 3, yA = topY + f * h * .56, tH = h * (.38 + f * .12), hW = 34 + f * 64, yB = yA + tH;
      k.save(); k.shadowColor = "rgba(0,0,0,.34)"; k.shadowBlur = 9; k.shadowOffsetY = 5;
      k.fillStyle = entry.c1;
      k.beginPath(); k.moveTo(cx, yA); k.quadraticCurveTo(cx + hW * .9, yB - 14, cx + hW, yB); k.lineTo(cx - hW, yB); k.quadraticCurveTo(cx - hW * .9, yB - 14, cx, yA); k.closePath(); k.fill();
      // White royal-icing squiggle trim
      k.strokeStyle = entry.acc1; k.lineWidth = 3.2; k.lineCap = "round";
      k.beginPath();
      for (let s = 0; s <= 12; s++) {
        const sx = lerp(cx - hW + 6, cx + hW - 6, s / 12);
        const sy = yB - 4 + (s % 2 === 0 ? -4 : 3);
        s ? k.lineTo(sx, sy) : k.moveTo(sx, sy);
      }
      k.stroke(); k.restore();
      // Gumdrop candy buttons
      k.fillStyle = i % 2 ? entry.acc2 : "#44A86B";
      k.beginPath(); k.arc(cx - hW * .38, yB - tH * .34, 5.2, 0, TAU); k.arc(cx + hW * .38, yB - tH * .34, 5.2, 0, TAU); k.fill();
    }
  }

  drawPapercraftOrnaments(k, cx, topY, botY, entry, seed);
  drawPaperTopper(k, cx, topY - 4, (entry.id + seed) % 4, entry);
}

// High-DPI 2x Retina Front & Back Polaroid Canvases (720 x 900 pixels -> razor-sharp text & folds!)

export function buildPolaroidFaces(entryOrIndex, message, senderInfoOrSeed = null, seedOpt = null) {
  if (typeof document === "undefined") return { front: null, back: null, entry: PAPER_CATALOG[0] };
  const entry = typeof entryOrIndex === "number"
    ? PAPER_CATALOG[((entryOrIndex % PAPER_CATALOG.length) + PAPER_CATALOG.length) % PAPER_CATALOG.length]
    : (entryOrIndex || PAPER_CATALOG[0]);
  let senderInfo = null;
  let seed = 101 + entry.id * 37;
  if (typeof senderInfoOrSeed === "number") {
    seed = senderInfoOrSeed;
  } else if (senderInfoOrSeed && typeof senderInfoOrSeed === "object") {
    senderInfo = senderInfoOrSeed;
    if (typeof seedOpt === "number") seed = seedOpt;
  } else if (typeof seedOpt === "number") {
    seed = seedOpt;
  }
  const rS = rng(seed * 131 + entry.id * 17 + 3);

  // --- FRONT FACE (Papercraft Christmas Tree Polaroid, 2x Retina) ---
  const pfFrontC = document.createElement("canvas");
  pfFrontC.width = PF_CW * PF_DPR; pfFrontC.height = PF_CH * PF_DPR;
  const fk = pfFrontC.getContext("2d");
  fk.setTransform(PF_DPR, 0, 0, PF_DPR, 0, 0);

  fk.fillStyle = "#FBF8F1";
  rr(fk, 0, 0, PF_CW, PF_CH, 14); fk.fill();
  fk.fillStyle = "rgba(120, 100, 75, .045)";
  for (let i = 0; i < 220; i++) fk.fillRect(rS(0, PF_CW), rS(0, PF_CH), 1.4, 1.4);

  const px = 22, py = 22, pw = PF_CW - 44, ph = PF_CH - 114;
  fk.save();
  rr(fk, px, py, pw, ph, 6); fk.clip();
  drawPolaroidBackdrop(fk, px, py, pw, ph, entry, seed);

  drawPaperTreeCraft(fk, PF_CW * .5, py + 42, py + ph - 52, entry, seed);
  fk.restore();

  fk.strokeStyle = "rgba(24, 28, 40, .14)"; fk.lineWidth = 1.5;
  rr(fk, px, py, pw, ph, 6); fk.stroke();

  // Refined Editorial Polaroid Chin (NO tree name — centered calligraphic Merry Christmas + gold sprig dividers + edition tag)
  const chinMidY = PF_CH - 54;
  const inkCol = entry.id % 2 === 0 ? "#B4242E" : "#1E523C";
  // Delicate left & right gold-foil hairline + 4-point star accents
  fk.strokeStyle = "rgba(196, 152, 74, .65)";
  fk.lineWidth = 1.1;
  fk.beginPath();
  fk.moveTo(30, chinMidY); fk.lineTo(76, chinMidY);
  fk.moveTo(PF_CW - 76, chinMidY); fk.lineTo(PF_CW - 30, chinMidY);
  fk.stroke();
  fk.fillStyle = "#C9963E";
  [[84, chinMidY], [PF_CW - 84, chinMidY]].forEach(([sx, sy]) => {
    fk.beginPath();
    for (let p = 0; p < 8; p++) {
      const a = p * Math.PI / 4, rd = p % 2 === 0 ? 4.5 : 1.7;
      p ? fk.lineTo(sx + Math.cos(a) * rd, sy + Math.sin(a) * rd) : fk.moveTo(sx + Math.cos(a) * rd, sy + Math.sin(a) * rd);
    }
    fk.closePath(); fk.fill();
  });
  fk.fillStyle = inkCol;
  fk.font = `700 25px "Dancing Script",cursive`;
  fk.textAlign = "center"; fk.textBaseline = "middle";
  fk.fillText("Merry Christmas", PF_CW * .5, chinMidY);

  fk.fillStyle = "#7D6E5C";
  fk.font = `600 10.5px "Martian Mono",monospace`;
  fk.fillText(`WINTER EDITION  ·  2026  ·  NO.${String(entry.id + 1).padStart(2, "0")}`, PF_CW * .5, PF_CH - 24);

  // --- BACK FACE (Haute-Couture Obsidian-Silk & Brushed Champagne-Gold Atelier Keepsake Card) ---
  const pfBackC = document.createElement("canvas");
  pfBackC.width = PF_CW * PF_DPR; pfBackC.height = PF_CH * PF_DPR;
  const bk = pfBackC.getContext("2d");
  bk.setTransform(PF_DPR, 0, 0, PF_DPR, 0, 0);

  // Archival warm-ivory heavy cotton Polaroid outer rim
  bk.fillStyle = "#F7F3EA";
  rr(bk, 0, 0, PF_CW, PF_CH, 14); bk.fill();
  bk.strokeStyle = "rgba(182, 148, 86, .28)"; bk.lineWidth = 1;
  rr(bk, 1.5, 1.5, PF_CW - 3, PF_CH - 3, 13); bk.stroke();

  // Inner Obsidian-Midnight Silk Letterpress Plate
  const ix = 14, iy = 14, iw = PF_CW - 28, ih = PF_CH - 28;
  bk.save();
  rr(bk, ix, iy, iw, ih, 7); bk.clip();

  // Deep velvety obsidian-midnight radial base (quiet luxury contrast for champagne gold)
  const silkG = bk.createRadialGradient(PF_CW * .5, PF_CH * .36, 18, PF_CW * .5, PF_CH * .52, PF_CH * .68);
  silkG.addColorStop(0, "#13233C");
  silkG.addColorStop(.52, "#0A1527");
  silkG.addColorStop(1, "#050A14");
  bk.fillStyle = silkG;
  bk.fillRect(ix, iy, iw, ih);

  // Ultra-fine archival cotton-linen cross-weave texture
  bk.strokeStyle = "rgba(255, 242, 212, .018)"; bk.lineWidth = .6;
  bk.beginPath();
  for (let y = iy; y < iy + ih; y += 4) { bk.moveTo(ix, y); bk.lineTo(ix + iw, y); }
  for (let x = ix; x < ix + iw; x += 6) { bk.moveTo(x, iy); bk.lineTo(x, iy + ih); }
  bk.stroke();

  // Subtle diagonal satin-foil sheen across the dark silk
  const sheenG = bk.createLinearGradient(ix, iy, ix + iw, iy + ih);
  sheenG.addColorStop(0, "rgba(255, 238, 198, .055)");
  sheenG.addColorStop(.38, "rgba(255, 238, 198, 0)");
  sheenG.addColorStop(.54, "rgba(255, 238, 198, .042)");
  sheenG.addColorStop(.72, "rgba(255, 238, 198, 0)");
  sheenG.addColorStop(1, "rgba(255, 238, 198, .035)");
  bk.fillStyle = sheenG;
  bk.fillRect(ix, iy, iw, ih);

  // Subtle debossed inner plate edge shadow & bottom champagne catch-light
  bk.strokeStyle = "rgba(0, 0, 0, .55)"; bk.lineWidth = 3;
  rr(bk, ix + 1, iy + 1, iw - 2, ih - 2, 6); bk.stroke();
  bk.strokeStyle = "rgba(244, 216, 152, .16)"; bk.lineWidth = 1;
  rr(bk, ix + 2.5, iy + 2.5, iw - 5, ih - 5, 5.5); bk.stroke();

  // Brushed Champagne-Gold metallic gradient helper
  const foilG = bk.createLinearGradient(24, 24, PF_CW - 24, PF_CH - 24);
  foilG.addColorStop(0, "#C79B46");
  foilG.addColorStop(.26, "#F8E3A8");
  foilG.addColorStop(.50, "#D3A752");
  foilG.addColorStop(.74, "#FFF1C8");
  foilG.addColorStop(1, "#B88A38");

  // Subtle Dior Atelier Celestial Astrolabe & Radial Sunburst Watermark behind the message
  const astX = PF_CW * .5, astY = 238;
  bk.save();
  bk.translate(astX, astY);
  // Warm candlelit radial aura at heart of astrolabe
  const heartGlow = bk.createRadialGradient(0, 0, 6, 0, 0, 126);
  heartGlow.addColorStop(0, "rgba(248, 214, 134, .09)");
  heartGlow.addColorStop(.65, "rgba(248, 214, 134, .028)");
  heartGlow.addColorStop(1, "rgba(248, 214, 134, 0)");
  bk.fillStyle = heartGlow;
  bk.beginPath(); bk.arc(0, 0, 126, 0, TAU); bk.fill();

  // Concentric fine astrolabe rings
  bk.strokeStyle = "rgba(240, 206, 132, .085)"; bk.lineWidth = .75;
  [84, 102, 106].forEach(rad => { bk.beginPath(); bk.arc(0, 0, rad, 0, TAU); bk.stroke(); });
  // 24 precision compass ticks + 8 slender starburst rays
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU;
    const isMajor = i % 3 === 0;
    const r0 = isMajor ? 74 : 98, r1 = isMajor ? 114 : 106;
    bk.strokeStyle = isMajor ? "rgba(245, 216, 146, .11)" : "rgba(245, 216, 146, .065)";
    bk.lineWidth = isMajor ? .85 : .6;
    bk.beginPath();
    bk.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    bk.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    bk.stroke();
  }
  bk.restore();

  // Architectural Stepped / Notched Parisian Art-Deco Gold-Foil Double Frame
  const drawNotchedFrame = (x, y, w, h, n) => {
    bk.beginPath();
    bk.moveTo(x + n, y);
    bk.lineTo(x + w - n, y);
    bk.lineTo(x + w - n, y + n);
    bk.lineTo(x + w, y + n);
    bk.lineTo(x + w, y + h - n);
    bk.lineTo(x + w - n, y + h - n);
    bk.lineTo(x + w - n, y + h);
    bk.lineTo(x + n, y + h);
    bk.lineTo(x + n, y + h - n);
    bk.lineTo(x, y + h - n);
    bk.lineTo(x, y + n);
    bk.lineTo(x + n, y + n);
    bk.closePath();
    bk.stroke();
  };
  bk.strokeStyle = foilG; bk.lineWidth = 1.15;
  drawNotchedFrame(24, 24, PF_CW - 48, PF_CH - 48, 12);
  bk.strokeStyle = "rgba(242, 212, 144, .34)"; bk.lineWidth = .75;
  drawNotchedFrame(29, 29, PF_CW - 58, PF_CH - 58, 9);

  // Tiny champagne-gold corner diamonds nestled inside each stepped notch
  [[28, 28], [PF_CW - 28, 28], [28, PF_CH - 28], [PF_CW - 28, PF_CH - 28]].forEach(([dx, dy]) => {
    bk.fillStyle = "#F7DF9E";
    bk.beginPath();
    bk.moveTo(dx, dy - 3.2); bk.lineTo(dx + 3.2, dy); bk.lineTo(dx, dy + 3.2); bk.lineTo(dx - 3.2, dy);
    bk.closePath(); bk.fill();
  });

  // Helper: Luxury Tracked Letter-Spaced Text
  const drawTrackedText = (text, cx, cy, tracking) => {
    const chars = Array.from(text);
    const widths = chars.map(ch => bk.measureText(ch).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1);
    let x = cx - totalW * .5;
    const prevAlign = bk.textAlign;
    bk.textAlign = "left";
    for (let i = 0; i < chars.length; i++) {
      bk.fillText(chars[i], x, cy);
      x += widths[i] + tracking;
    }
    bk.textAlign = prevAlign;
  };

  // Top Minimalist Haute-Couture Atelier Crest (Slender North Star + Hairline Wings)
  const crestX = PF_CW * .5, crestY = 62;
  const starAura = bk.createRadialGradient(crestX, crestY, 1, crestX, crestY, 24);
  starAura.addColorStop(0, "rgba(255, 232, 162, .38)");
  starAura.addColorStop(1, "rgba(255, 232, 162, 0)");
  bk.fillStyle = starAura; bk.beginPath(); bk.arc(crestX, crestY, 24, 0, TAU); bk.fill();

  // Symmetrical tapering gold hairline wings
  [-1, 1].forEach(side => {
    const wg = bk.createLinearGradient(crestX + side * 16, crestY, crestX + side * 72, crestY);
    wg.addColorStop(0, "rgba(246, 218, 148, .75)");
    wg.addColorStop(1, "rgba(246, 218, 148, 0)");
    bk.strokeStyle = wg; bk.lineWidth = .9;
    bk.beginPath();
    bk.moveTo(crestX + side * 16, crestY);
    bk.lineTo(crestX + side * 72, crestY);
    bk.stroke();
    bk.fillStyle = "#F5D990";
    bk.beginPath(); bk.arc(crestX + side * 22, crestY, 1.5, 0, TAU); bk.fill();
  });

  // Slender 8-ray Atelier Star
  bk.fillStyle = "#FFF0C2";
  bk.beginPath();
  for (let p = 0; p < 16; p++) {
    const a = -Math.PI / 2 + (p / 16) * TAU;
    const rd = p % 4 === 0 ? 12.5 : p % 2 === 0 ? 6.2 : 2.1;
    p ? bk.lineTo(crestX + Math.cos(a) * rd, crestY + Math.sin(a) * rd) : bk.moveTo(crestX + Math.cos(a) * rd, crestY + Math.sin(a) * rd);
  }
  bk.closePath(); bk.fill();

  // Tracked Editorial Micro-Header: NOËL · MMXXVI
  bk.fillStyle = "rgba(242, 212, 142, .72)";
  bk.font = `600 9.5px "Cormorant Garamond","Georgia",serif`;
  bk.textBaseline = "middle";
  drawTrackedText("NOËL · MMXXVI", PF_CW * .5, 90, 3.2);

  // Airy Calligraphic Metallic Foil Title (no dark drop-shadow to prevent mobile WebKit black ghosting)
  const titleG = bk.createLinearGradient(86, 108, PF_CW - 86, 134);
  titleG.addColorStop(0, "#E2B55E");
  titleG.addColorStop(.5, "#FFF6DA");
  titleG.addColorStop(1, "#CFA04A");
  bk.save();
  bk.shadowColor = "transparent"; bk.shadowBlur = 0; bk.shadowOffsetY = 0;
  bk.fillStyle = titleG;
  bk.font = `400 34px "Alex Brush","Dancing Script",cursive`;
  bk.textAlign = "center"; bk.textBaseline = "middle";
  bk.fillText("Merry Christmas", PF_CW * .5, 122);
  bk.restore();

  // Delicate Hairline Dividers framing the Poetic Blessing Zone
  const drawAtelierRule = (ry) => {
    const rg = bk.createLinearGradient(58, ry, PF_CW - 58, ry);
    rg.addColorStop(0, "rgba(238, 202, 126, 0)");
    rg.addColorStop(.22, "rgba(238, 202, 126, .42)");
    rg.addColorStop(.5, "rgba(255, 236, 178, .62)");
    rg.addColorStop(.78, "rgba(238, 202, 126, .42)");
    rg.addColorStop(1, "rgba(238, 202, 126, 0)");
    bk.strokeStyle = rg; bk.lineWidth = .85;
    bk.beginPath();
    bk.moveTo(58, ry); bk.lineTo(PF_CW * .5 - 12, ry);
    bk.moveTo(PF_CW * .5 + 12, ry); bk.lineTo(PF_CW - 58, ry);
    bk.stroke();
    bk.fillStyle = "#F5D98E";
    bk.beginPath();
    bk.moveTo(PF_CW * .5, ry - 3.2); bk.lineTo(PF_CW * .5 + 3.2, ry);
    bk.lineTo(PF_CW * .5, ry + 3.2); bk.lineTo(PF_CW * .5 - 3.2, ry);
    bk.closePath(); bk.fill();
  };
  drawAtelierRule(154);
  drawAtelierRule(322);

  // Subtle Oversized Editorial Quotation Marks
  bk.fillStyle = "rgba(242, 208, 134, .18)";
  bk.font = `italic 500 44px "Cormorant Garamond","Georgia",serif`;
  bk.textAlign = "left"; bk.textBaseline = "middle";
  bk.fillText("“", 52, 186);
  bk.textAlign = "right";
  bk.fillText("”", PF_CW - 52, 302);

  // Poetic Tracked Serif Blessing Typography (Tailored for <= 20 characters!)
  const cleanMsg = Array.from((message || "圣诞快乐，愿你岁岁常欢愉，万事胜意").trim()).slice(0, MAX_W).join("");
  const msgChars = Array.from(cleanMsg);
  const fSize = msgChars.length <= 10 ? 25 : msgChars.length <= 16 ? 22.5 : 21;
  const tracking = /[\u4e00-\u9fff]/.test(cleanMsg) ? 2.4 : .9;
  const lineH = msgChars.length <= 10 ? 42 : 39;
  bk.font = `600 ${fSize}px "Noto Serif SC","Songti SC","STSong","Cormorant Garamond","Georgia",serif`;

  const measureTracked = (s) => {
    const cs = Array.from(s);
    if (!cs.length) return 0;
    return cs.reduce((sum, ch) => sum + bk.measureText(ch).width, 0) + tracking * (cs.length - 1);
  };

  // Smart balanced line split (prefer natural punctuation break if <= 20 chars)
  const maxLineW = PF_CW - 96;
  let lines = [];
  if (measureTracked(cleanMsg) <= maxLineW) {
    lines = [cleanMsg];
  } else {
    // Try natural punctuation split near center for balanced poetry look
    const mid = Math.floor(msgChars.length / 2);
    let splitAt = -1, bestDist = 99;
    const breaks = new Set(["，", ",", "。", "！", "!", "、", "；", ";", " "]);
    for (let i = 3; i < msgChars.length - 2; i++) {
      if (breaks.has(msgChars[i])) {
        const d = Math.abs(i + 1 - mid);
        if (d < bestDist) { bestDist = d; splitAt = i + 1; }
      }
    }
    if (splitAt > 0) {
      const p1 = msgChars.slice(0, splitAt).join("").trim();
      const p2 = msgChars.slice(splitAt).join("").trim();
      if (p1 && p2 && measureTracked(p1) <= maxLineW && measureTracked(p2) <= maxLineW) {
        lines = [p1, p2];
      }
    }
    if (!lines.length) {
      let cur = "";
      for (let i = 0; i < msgChars.length; i++) {
        const test = cur + msgChars[i];
        if (measureTracked(test) > maxLineW && cur.length > 0) {
          lines.push(cur); cur = msgChars[i];
        } else { cur = test; }
      }
      if (cur) lines.push(cur);
    }
  }

  const maxShow = Math.min(3, lines.length);
  const firstY = 238 - ((maxShow - 1) * lineH) * .5;

  const txtG = bk.createLinearGradient(0, firstY - 20, 0, firstY + maxShow * lineH + 10);
  txtG.addColorStop(0, "#FFFDF7");
  txtG.addColorStop(.55, "#FBF0D6");
  txtG.addColorStop(1, "#ECD19B");

  bk.save();
  bk.shadowColor = "transparent"; bk.shadowBlur = 0; bk.shadowOffsetY = 0;
  bk.fillStyle = txtG;
  bk.textBaseline = "middle";
  for (let i = 0; i < maxShow; i++) {
    drawTrackedText(lines[i], PF_CW * .5, firstY + i * lineH, tracking);
  }
  bk.restore();

  // Optional Sender Attribution on Haute-Couture Back Face
  const hasSender = Boolean(
    senderInfo && (senderInfo.isAnonymous || (senderInfo.senderName && String(senderInfo.senderName).trim()))
  );
  if (hasSender) {
    bk.save();
    bk.textBaseline = "middle";
    if (senderInfo.isAnonymous) {
      bk.fillStyle = "rgba(248, 224, 162, .90)";
      bk.font = `500 11.5px "Noto Serif SC","Cormorant Garamond","Georgia",serif`;
      drawTrackedText("From · 一位神秘朋友", PF_CW * .5, 339, 1.2);
    } else {
      const cleanName = Array.from(String(senderInfo.senderName || "").trim()).slice(0, 20).join("");
      const cleanEmail = senderInfo.senderEmail ? String(senderInfo.senderEmail).trim().slice(0, 42) : "";
      bk.fillStyle = "rgba(248, 224, 162, .92)";
      bk.font = `600 11.5px "Noto Serif SC","Cormorant Garamond","Georgia",serif`;
      drawTrackedText(`From · ${cleanName}`, PF_CW * .5, cleanEmail ? 335 : 339, 1.0);
      if (cleanEmail) {
        bk.fillStyle = "rgba(232, 206, 152, .56)";
        bk.font = `500 8.5px "Martian Mono",monospace`;
        bk.textAlign = "center";
        bk.fillText(cleanEmail, PF_CW * .5, 349);
      }
    }
    bk.restore();
  }

  // Bottom Sculpted Champagne-Gold & Deep-Burgundy Foil Medallion + Symmetrical Edition Stamp
  const mx = PF_CW * .5, my = hasSender ? 386 : 374;

  // Flanking micro-tracked edition labels
  bk.fillStyle = "rgba(236, 204, 134, .56)";
  bk.font = `500 8px "Martian Mono",monospace`;
  bk.textBaseline = "middle";
  bk.textAlign = "right";
  bk.fillText("WINTER EDITION", mx - 34, my);
  bk.textAlign = "left";
  bk.fillText(`NO.${String(entry.id + 1).padStart(2, "0")} / 24`, mx + 34, my);

  // Embossed Champagne-Gold & Deep Burgundy Medallion
  bk.save();
  bk.translate(mx, my);
  bk.shadowColor = "rgba(0, 0, 0, .55)"; bk.shadowBlur = 12; bk.shadowOffsetY = 3;
  // Outer brushed gold rim
  const rimG = bk.createLinearGradient(-22, -22, 22, 22);
  rimG.addColorStop(0, "#C79B46"); rimG.addColorStop(.42, "#FFF2C8"); rimG.addColorStop(.7, "#D1A34C"); rimG.addColorStop(1, "#8D6622");
  bk.fillStyle = rimG;
  bk.beginPath(); bk.arc(0, 0, 21.5, 0, TAU); bk.fill();
  bk.shadowColor = "transparent";

  // Deep imperial burgundy enamel well
  const enamG = bk.createRadialGradient(-5, -6, 2, 0, 0, 19);
  enamG.addColorStop(0, "#6E1824"); enamG.addColorStop(.62, "#450D16"); enamG.addColorStop(1, "#26060B");
  bk.fillStyle = enamG;
  bk.beginPath(); bk.arc(0, 0, 18.8, 0, TAU); bk.fill();

  // 12 micro-beaded celestial gold pearls inside the bezel
  bk.fillStyle = "rgba(248, 220, 152, .72)";
  for (let d = 0; d < 12; d++) {
    const a = (d / 12) * TAU;
    bk.beginPath(); bk.arc(Math.cos(a) * 15.8, Math.sin(a) * 15.8, .9, 0, TAU); bk.fill();
  }
  // Fine inner hairline circle
  bk.strokeStyle = "rgba(248, 222, 156, .48)"; bk.lineWidth = .7;
  bk.beginPath(); bk.arc(0, 0, 13.2, 0, TAU); bk.stroke();

  // Crisp gold-foil serif monogram "2026"
  bk.fillStyle = "#FFF0C2";
  bk.font = `600 10.5px "Cormorant Garamond","Georgia",serif`;
  bk.textAlign = "center"; bk.textBaseline = "middle";
  drawTrackedText("2026", 0, .5, 1.1);

  // Subtle diagonal glass/foil catch-light across the medallion
  const coinSheen = bk.createLinearGradient(-18, -18, 18, 18);
  coinSheen.addColorStop(0, "rgba(255, 250, 232, .22)");
  coinSheen.addColorStop(.45, "rgba(255, 250, 232, 0)");
  coinSheen.addColorStop(1, "rgba(255, 250, 232, 0)");
  bk.fillStyle = coinSheen;
  bk.beginPath(); bk.arc(0, 0, 18.8, 0, TAU); bk.fill();
  bk.restore();

  bk.restore(); // end inner velvet clip
  return { front: pfFrontC, back: pfBackC, entry };
}


function kTri(k, x, y, hw, h) {
  k.moveTo(x, y); k.lineTo(x + hw, y + h); k.lineTo(x - hw, y + h); k.closePath();
}


// 40-Vertical-Strip 3D Perspective Polaroid Renderer (FIXED: dx runs left->right so srcIdx is ALWAYS i -> zero scrambled text!)
function drawPolaroid40Strips(k, cx, cy, dispW, dispH, angle, pitch, roll, frontImg, backImg) {
  const cosA = Math.cos(angle), sinA = Math.sin(angle);
  const isBack = cosA < 0;
  const src = isBack ? backImg : frontImg;
  if (!src) return;

  const N = 40;
  const projW = Math.max(2, dispW * Math.abs(cosA));
  const halfW = projW * .5;
  const perspAmp = clamp(Math.abs(sinA), 0, 1) * .16;
  const sideDark = (1 - Math.abs(cosA)) * .50;

  k.save();
  k.translate(cx, cy);
  k.rotate(roll);

  const shadowW = Math.max(14, projW * .94);
  k.fillStyle = "rgba(0, 0, 0, .38)";
  k.beginPath(); k.ellipse(0, dispH * .54, shadowW * .52, 12, 0, 0, TAU); k.fill();

  const sw = src.width / N;
  for (let i = 0; i < N; i++) {
    const u0 = i / N, u1 = (i + 1) / N, um = (u0 + u1) * .5;
    const side = (um - .5) * 2;
    const zSign = sinA >= 0 ? 1 : -1;
    const hScale = 1 + side * zSign * perspAmp + Math.sin(pitch) * .04;
    const sh = dispH * hScale;
    const dx = -halfW + u0 * projW;
    const dw = Math.max(.8, (u1 - u0) * projW + .45);

    // Since dx already advances left-to-right (-halfW -> +halfW), sampling strip `i` keeps both front & back text 100% crisp and readable!
    k.drawImage(src, i * sw, 0, sw, src.height, dx, -sh * .5, dw, sh);

    if (sideDark > .01) {
      k.fillStyle = `rgba(4, 10, 24, ${sideDark.toFixed(3)})`;
      k.fillRect(dx, -sh * .5, dw, sh);
    }
  }

  const sheenA = Math.abs(sinA) * .34;
  if (sheenA > .01 && projW > 8) {
    const sweep = lerp(-halfW, halfW, (((angle % Math.PI) + Math.PI) % Math.PI) / Math.PI);
    const sg = k.createLinearGradient(sweep - projW * .35, -dispH * .45, sweep + projW * .35, dispH * .45);
    sg.addColorStop(0, "rgba(255,255,255,0)");
    sg.addColorStop(.5, `rgba(255,253,245,${sheenA.toFixed(3)})`);
    sg.addColorStop(1, "rgba(255,255,255,0)");
    k.fillStyle = sg;
    k.fillRect(-halfW, -dispH * .5, projW, dispH);
  }
  k.restore();
}


/**
 * Creates a self-contained Motion Prompt #2-144 3D spring flip engine on a <canvas>.
 * SSR-safe: call only on the client. Cleans up RAF and resize listeners on destroy().
 */
export function createPolaroidFlipEngine(canvas, opts = {}) {
  if (typeof window === "undefined" || typeof document === "undefined" || !canvas) {
    return {
      flip: () => false,
      updateCard: () => {},
      resize: () => {},
      isBack: () => false,
      destroy: () => {}
    };
  }

  const pfCtx = canvas.getContext("2d");
  const goldOrb = getGoldOrb();
  let pfFrontC = null;
  let pfBackC = null;

  const normalizeIndex = (idx) => {
    const n = Number.isFinite(Number(idx)) ? Math.floor(Number(idx)) : 0;
    return ((n % PAPER_CATALOG.length) + PAPER_CATALOG.length) % PAPER_CATALOG.length;
  };

  const initialIdx = normalizeIndex(opts.treeIndex ?? 0);
  const pfState = {
    destroyed: false,
    raf: 0,
    lastNow: 0,
    t: 0,
    entry: PAPER_CATALOG[initialIdx],
    message: opts.wishText || "",
    senderInfo: opts.senderInfo || null,
    seed: opts.seed || (101 + initialIdx * 37),
    angle: 0,
    targetAngle: 0,
    vel: 0,
    hits: [],
    w: 390,
    h: 520,
    cardRect: { cx: 195, cy: 260, hw: 110, hh: 138 }
  };

  function rebuildFaces() {
    const faces = buildPolaroidFaces(pfState.entry, pfState.message, pfState.senderInfo, pfState.seed);
    pfFrontC = faces.front;
    pfBackC = faces.back;
  }

  function sizePfCanvas() {
    const wrap = canvas.parentElement;
    const r = wrap ? wrap.getBoundingClientRect() : canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    pfState.w = Math.max(120, Math.round(r.width || window.innerWidth || 360));
    pfState.h = Math.max(200, Math.round(r.height || (window.innerHeight || 640) * .72));
    canvas.width = Math.round(pfState.w * dpr);
    canvas.height = Math.round(pfState.h * dpr);
    pfCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function triggerPolaroidFlip() {
    pfState.targetAngle = pfState.targetAngle < Math.PI * .5 ? Math.PI : 0;
    pfState.vel += (pfState.targetAngle > pfState.angle ? 2.6 : -2.6);
    pfState.hits.push({ t0: pfState.t, seed: Math.floor(Math.random() * 9999) });
    if (pfState.hits.length > 6) pfState.hits.shift();
    const toBack = pfState.targetAngle > Math.PI * .5;
    if (typeof opts.onFlipChange === "function") opts.onFlipChange(toBack);
    return toBack;
  }

  function renderFrame(dt) {
    pfState.t += dt;

    const sub = 4, sdt = dt / sub;
    for (let s = 0; s < sub; s++) {
      pfState.vel += (pfState.targetAngle - pfState.angle) * 34 * sdt;
      pfState.vel *= Math.exp(-6.2 * sdt);
      pfState.angle += pfState.vel * sdt;
    }

    const W = pfState.w, H = pfState.h, cx = W * .5, cy0 = H * .48;
    const baseH = Math.min(H * .82, W * .94, opts.maxCardHeight || 420);
    const baseW = baseH * (PF_CW / PF_CH);
    const unitScale = baseH / 160;

    const lift = Math.sin(clamp(pfState.angle, 0, Math.PI));
    let pop = 0;
    for (let i = pfState.hits.length - 1; i >= 0; i--) {
      const dtHit = pfState.t - pfState.hits[i].t0;
      if (dtHit > 1.2) { pfState.hits.splice(i, 1); continue; }
      if (dtHit > 0) pop += .14 * Math.min(1, dtHit / .06) * Math.exp(-7.5 * dtHit);
    }

    const sc = 1 + .10 * lift + pop;
    const cy = cy0 - 7 * unitScale * .55 * lift + 2.2 * Math.sin(TAU * pfState.t / 6.4);
    const pitch = Math.sin(pfState.angle) * .12 + pfState.vel * .025;
    const roll = -pfState.vel * .018;
    pfState.cardRect = { cx, cy, hw: baseW * sc * .5, hh: baseH * sc * .5 };

    pfCtx.clearRect(0, 0, W, H);

    for (let i = 0; i < 42; i++) {
      const tw = .4 + .6 * Math.sin(TAU * (1 + (i % 3)) * pfState.t / 6.4 + hash(i + 46000) * TAU);
      pfCtx.fillStyle = `rgba(225,238,255,${(.08 + .32 * tw * hash(i + 46500)).toFixed(3)})`;
      pfCtx.fillRect(hash(i + 47000) * W, hash(i + 47500) * H, 1.4, 1.4);
    }
    pfCtx.fillStyle = "rgba(240,248,255,.52)";
    for (let i = 0; i < 24; i++) {
      const sy = ((hash(i + 48000) + pfState.t * (.04 + .03 * (i % 3))) % 1) * H;
      const sx = (hash(i + 48500) * W + Math.sin(pfState.t * 1.1 + i) * 12 + W) % W;
      pfCtx.fillRect(sx, sy, 1.6, 1.6);
    }

    if (goldOrb) {
      pfCtx.save();
      pfCtx.globalCompositeOperation = "lighter";
      const auraR = Math.max(baseW, baseH) * (.68 + .10 * lift);
      pfCtx.globalAlpha = .16 + .18 * lift;
      pfCtx.drawImage(goldOrb, cx - auraR, cy - auraR, auraR * 2, auraR * 2);
      pfCtx.restore();
    }

    drawPolaroid40Strips(pfCtx, cx, cy, baseW * sc, baseH * sc, pfState.angle, pitch, roll, pfFrontC, pfBackC);

    pfCtx.save();
    pfCtx.globalCompositeOperation = "lighter";
    for (let h = 0; h < pfState.hits.length; h++) {
      const hit = pfState.hits[h];
      for (let i = 0; i < 12; i++) {
        const o = i + hit.seed;
        const q = (pfState.t - hit.t0 - .05 * hash(o + 45000)) / .9;
        if (q <= 0 || q >= 1) continue;
        const ang = (TAU * (i + hash(o + 45100))) / 12;
        const dist = lerp(26, 60 + 34 * hash(o + 45200), easeOut(q)) * Math.min(1.55, unitScale * .78);
        const sx = cx + dist * Math.cos(ang), sy = cy + .85 * dist * Math.sin(ang);
        const sr = (3.0 + 3.2 * hash(o + 45300)) * Math.sin(Math.PI * q);
        drawFourPointStar(pfCtx, sx, sy, sr, pfState.t * 2 + i, .90 * Math.sin(Math.PI * q));
      }
    }
    pfCtx.restore();
  }

  function pfLoop(now) {
    if (pfState.destroyed) { pfState.raf = 0; return; }
    const dt = clamp((now - pfState.lastNow) / 1000, 0, .04);
    pfState.lastNow = now;
    renderFrame(dt);
    pfState.raf = window.requestAnimationFrame(pfLoop);
  }

  const onResize = () => sizePfCanvas();
  window.addEventListener("resize", onResize);

  let resizeObserver = null;
  if (typeof ResizeObserver !== "undefined" && canvas.parentElement) {
    resizeObserver = new ResizeObserver(() => sizePfCanvas());
    resizeObserver.observe(canvas.parentElement);
  }

  rebuildFaces();
  sizePfCanvas();
  pfState.lastNow = typeof performance !== "undefined" ? performance.now() : Date.now();
  pfState.raf = window.requestAnimationFrame(pfLoop);

  if (typeof document !== "undefined" && document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!pfState.destroyed) rebuildFaces();
    }).catch(() => {});
  }

  return {
    flip: triggerPolaroidFlip,
    updateCard(nextOpts = {}) {
      if (nextOpts.treeIndex !== undefined) {
        const idx = normalizeIndex(nextOpts.treeIndex);
        pfState.entry = PAPER_CATALOG[idx];
        pfState.seed = nextOpts.seed || (101 + idx * 37);
      }
      if (nextOpts.wishText !== undefined) pfState.message = nextOpts.wishText;
      if (nextOpts.senderInfo !== undefined) pfState.senderInfo = nextOpts.senderInfo;
      rebuildFaces();
      if (nextOpts.spark) {
        pfState.hits.push({ t0: pfState.t, seed: Math.floor(Math.random() * 9999) });
      }
    },
    resize: sizePfCanvas,
    isBack: () => pfState.targetAngle > Math.PI * .5,
    stepForTest: renderFrame,
    destroy() {
      pfState.destroyed = true;
      if (pfState.raf) {
        window.cancelAnimationFrame(pfState.raf);
        pfState.raf = 0;
      }
      window.removeEventListener("resize", onResize);
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
    }
  };
}
