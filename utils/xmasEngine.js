/* ==================== ULTRA-SMOOTH DUAL-MODE CHRISTMAS ENGINE (PORTED 1:1) ====================
   MIT License (c) 2026 sadjjk (#1-220, #2-140, #2-141, #2-146)
   MIT License (c) 2026 Justin Finkelman (#1-270) · SimpleMkt (#2-143)
   ============================================================================================ */
export function initXmasEngine(rootEl, opts = {}) {
  const $ = (s, r = rootEl) => (r ? r.querySelector(s) : null) || document.querySelector(s);
  const $$ = (s, r = rootEl) => Array.from((r || document).querySelectorAll(s));
  const body = document.body;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const smoother = t => t * t * t * (t * (t * 6 - 15) + 10);
  const seg = (u, a, b) => clamp((u - a) / (b - a));
  const TAU = Math.PI * 2;
  const reduced = typeof matchMedia !== 'undefined' && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let xmasOpen = false;
  const toast = (msg) => { if (opts.onToast) opts.onToast(msg); };

const xmModal = $("#xmasModal"), xmStage = $("#xmStage"), xmCanvas = $("#xmCanvas"), xctx = xmCanvas.getContext("2d");
const xmHud = $("#xmHud"), xmStar = $("#xmStar"), xmBadge = $("#xmBadge"), xmLbl = $("#xmLbl");
const xmReplay = $("#xmReplay"), xmClose = $("#xmClose"), xmBottomDecor = $("#xmBottomDecor"), xmBlessingText = $("#xmBlessingText"), xmCountdown = $("#xmCountdown");
const xmInput = $("#xmInput"), xmCnt = $("#xmCnt"), xmSend = $("#xmSend"), xmChips = $$(".xm-chip");

const CW = 539, CH = 208, CYC = 6.4, SANS = "-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif";
const CAP_X = 24, CAP_Y = 150, CAP_W = 266, CAP_H = 32, TREE_TX = 392, TREE_TB = 190, TREE_TH = 148, TREE_TOP = 36, MAX_W = 20;
// Motion Prompt #1-220 Pixel Swap Specs: 15px blocks, 260 px/s wave speed, 18px violet leading edge
const PS_C = 15, PS_V = 260, PS_EDGE = 18, HOLD_MS = 210;
const XMAS_TURN = TAU / 3;
const XCOL = { green:[60,190,100], pine:[25,135,70], mint:[140,225,140], gold:[255,196,80], red:[230,55,55], blue:[80,140,255], ice:[120,214,255], cyan:[168,234,255], frost:[242,252,255], lemon:[255,244,150], sapphire:[56,128,224], silver:[216,234,248] };
const FRS_BINS = Array.from({ length: 24 }, (_, i) => {
  const t = i / 23, c0 = [16,48,88], c1 = [86,170,218], c2 = [248,253,255];
  const c = t < .5 ? [lerp(c0[0],c1[0],t*2), lerp(c0[1],c1[1],t*2), lerp(c0[2],c1[2],t*2)] : [lerp(c1[0],c2[0],(t-.5)*2), lerp(c1[1],c2[1],(t-.5)*2), lerp(c1[2],c2[2],(t-.5)*2)];
  return `rgb(${c[0]|0},${c[1]|0},${c[2]|0})`;
});

function rng(seed) {
  let s = (Math.floor(seed) * 16807 + 12345) % 2147483647; if (s <= 0) s += 2147483646;
  return (a, b) => { s = (s * 16807) % 2147483647; const r = (s - 1) / 2147483646; return a === undefined ? r : b === undefined ? (r * 2 - 1) * a : a + (b - a) * r; };
}
function rr(k, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); k.beginPath(); k.moveTo(x + r, y); k.arcTo(x + w, y, x + w, y + h, r); k.arcTo(x + w, y + h, x, y + h, r); k.arcTo(x, y + h, x, y, r); k.arcTo(x, y, x + w, y, r); k.closePath();
}

const glowSp = {}, ballSp = {}, frsGlowSp = {};
let goldSkyImg = null, frostSkyImg = null, stormScrim = null, flakeSp = null, frsBaubleSp = [];
let psFromC = null, psToC = null, psFromCtx = null, psToCtx = null;
let XMAS_PTS = null, FRS_TREE = null, NEB_GOLD = null, NEB_FROST = null, STORM_SIM = null, warmed = false;
const NBUCKETS = [Array.from({ length: 24 }, () => []), Array.from({ length: 24 }, () => []), Array.from({ length: 24 }, () => [])];
const FRS_FW = [
  { t0:2.35,dur:1.5,x:282,y:58,w:0,col:[130,215,255],n:26,sp:48 },{ t0:2.85,dur:1.6,x:490,y:52,w:1,col:[255,214,118],n:28,sp:52 },
  { t0:3.50,dur:1.5,x:300,y:54,w:0,col:[120,212,255],n:28,sp:50 },{ t0:3.62,dur:1.55,x:484,y:48,w:1,col:[255,218,122],n:30,sp:52 },
  { t0:3.74,dur:1.5,x:256,y:82,w:1,col:[255,210,110],n:26,sp:46 },{ t0:3.85,dur:1.5,x:506,y:78,w:0,col:[158,232,255],n:26,sp:48 },
  { t0:3.96,dur:1.45,x:324,y:40,w:0,col:[215,245,255],n:24,sp:44 },{ t0:4.08,dur:1.55,x:462,y:38,w:1,col:[255,224,136],n:28,sp:50 },
  { t0:4.45,dur:1.4,x:274,y:70,w:0,col:[130,215,255],n:24,sp:44 },{ t0:4.80,dur:1.4,x:494,y:64,w:1,col:[255,214,118],n:26,sp:46 },
  { t0:5.10,dur:1.2,x:294,y:48,w:0,col:[185,238,255],n:22,sp:40 }
];
const STORM_BW = 300, STORM_BH = 38, STORM_BXc = 270, STORM_CY = 114, STORM_L = 120, STORM_R = 420, STORM_TOP = 95, STORM_GY = 163, STORM_HS = 1 / 240;
const STORM_LOBES = [[0,-.95,1],[.78,-.55,.74],[-.72,-.78,.72],[.36,-1.7,.7],[-.4,-1.62,.62],[1.1,-1.32,.52],[-1.18,-.28,.52],[.62,.3,.5],[-.86,.5,.52],[-1.5,.82,.38],[-2.05,1,.24],[.16,.72,.4]];
const STORM_PEB = [.14, .31, .5, .69, .87];
const NEB_H = 11, NEB_R = 4.4, NEB_CAM = 22, NEB_PX = 13.45, NEB_CY = 116, NEB_TOTAL = 4.25;

function makeGlow(col) {
  const key = col.join(","); if (frsGlowSp[key]) return frsGlowSp[key];
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const x = c.getContext("2d"), g = x.createRadialGradient(16, 16, .01, 16, 16, 16);
  g.addColorStop(0, `rgba(${Math.round(lerp(col[0],255,.68))},${Math.round(lerp(col[1],255,.68))},${Math.round(lerp(col[2],255,.68))},1)`);
  g.addColorStop(.24, `rgba(${col[0]},${col[1]},${col[2]},.84)`);
  g.addColorStop(.58, `rgba(${col[0]},${col[1]},${col[2]},.22)`);
  g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
  x.fillStyle = g; x.fillRect(0, 0, 32, 32); return (frsGlowSp[key] = c);
}

function prewarmXmas() {
  if (warmed) return; warmed = true;
  Object.entries(XCOL).forEach(([name, c]) => {
    glowSp[name] = makeGlow(c);
    const bc = document.createElement("canvas"); bc.width = bc.height = 32;
    const x = bc.getContext("2d"), gr = x.createRadialGradient(11, 10, 1.5, 16, 16, 13);
    gr.addColorStop(0, `rgb(${Math.round(lerp(c[0],255,.6))},${Math.round(lerp(c[1],255,.6))},${Math.round(lerp(c[2],255,.6))})`);
    gr.addColorStop(.55, `rgb(${c[0]},${c[1]},${c[2]})`);
    gr.addColorStop(1, `rgb(${(c[0]*.45)|0},${(c[1]*.45)|0},${(c[2]*.45)|0})`);
    x.fillStyle = gr; x.beginPath(); x.arc(16, 16, 13, 0, TAU); x.fill();
    x.fillStyle = "rgba(255,255,255,.85)"; x.beginPath(); x.arc(11.5, 10.5, 2.8, 0, TAU); x.fill();
    ballSp[name] = bc;
  });

  goldSkyImg = document.createElement("canvas"); goldSkyImg.width = CW; goldSkyImg.height = CH;
  const gx = goldSkyImg.getContext("2d"), gg = gx.createLinearGradient(0, 0, 0, CH);
  gg.addColorStop(0, "#050B18"); gg.addColorStop(1, "#0E1A30"); gx.fillStyle = gg; gx.fillRect(0, 0, CW, CH);

  frostSkyImg = document.createElement("canvas"); frostSkyImg.width = CW; frostSkyImg.height = CH;
  const fx = frostSkyImg.getContext("2d"), fg = fx.createRadialGradient(CW * .5, CH * .46, 10, CW * .5, CH * .48, CW * .85);
  fg.addColorStop(0, "rgb(13,35,66)"); fg.addColorStop(.4, "rgb(7,20,43)"); fg.addColorStop(.78, "rgb(3,8,20)"); fg.addColorStop(1, "#02040a");
  fx.fillStyle = fg; fx.fillRect(0, 0, CW, CH);

  stormScrim = document.createElement("canvas"); stormScrim.width = CW; stormScrim.height = CH;
  const sx = stormScrim.getContext("2d"), sg = sx.createRadialGradient(STORM_BXc, STORM_CY, 28, STORM_BXc, STORM_CY, 320);
  sg.addColorStop(0, "rgba(6,8,16,.66)"); sg.addColorStop(1, "rgba(6,8,16,.2)"); sx.fillStyle = sg; sx.fillRect(0, 0, CW, CH);

  flakeSp = document.createElement("canvas"); flakeSp.width = flakeSp.height = 32;
  const flx = flakeSp.getContext("2d"); flx.translate(16, 16); flx.strokeStyle = "rgba(235,248,255,.95)"; flx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    flx.save(); flx.rotate(i * Math.PI / 3); flx.lineWidth = 1.4;
    flx.beginPath(); flx.moveTo(0, 0); flx.lineTo(0, -12); flx.stroke();
    flx.lineWidth = 1; flx.beginPath(); flx.moveTo(0, -6); flx.lineTo(-3.2, -9.2); flx.moveTo(0, -6); flx.lineTo(3.2, -9.2); flx.stroke();
    flx.restore();
  }

  // Offscreen 2x buffers for crisp real-time Pixel Swap (#1-220)
  psFromC = document.createElement("canvas"); psFromC.width = CW * 2; psFromC.height = CH * 2; psFromCtx = psFromC.getContext("2d");
  psToC = document.createElement("canvas"); psToC.width = CW * 2; psToC.height = CH * 2; psToCtx = psToC.getContext("2d");

  frsBaubleSp = [[[255,232,162],[235,176,62],[118,72,16]],[[222,248,255],[96,188,238],[26,76,128]],[[255,255,255],[198,224,242],[86,114,142]],[[180,220,255],[52,124,212],[16,44,98]],[[212,252,244],[122,216,206],[42,102,108]]].map(([hi,mid,lo]) => {
    const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"), gr = x.createRadialGradient(11,10,2,16,16,13);
    gr.addColorStop(0,`rgb(${hi})`); gr.addColorStop(.55,`rgb(${mid})`); gr.addColorStop(1,`rgb(${lo})`);
    x.fillStyle = gr; x.beginPath(); x.arc(16,16,13,0,TAU); x.fill(); x.fillStyle = "rgba(255,255,255,.88)"; x.beginPath(); x.arc(11.5,10.5,3,0,TAU); x.fill(); return c;
  });

  const base = [], GRS = ["green","pine","mint"], BLS = ["red","gold","blue","red","gold"];
  for (let i = 0; i < 130; i++) { const c = hash(i + 1200); base.push([1 - Math.sqrt(hash(i * 3 + 1)), hash(i * 3 + 2) * XMAS_TURN, .7 + .3 * hash(i * 3 + 3), .6 + .6 * hash(i + 900), 0, GRS[c < .45 ? 0 : c < .85 ? 1 : 2]]); }
  for (let i = 0; i < 36; i++) { const h = i / 36; base.push([h, h * 1.6 * TAU, 1.04, 1, 1, "gold"]); }
  for (let i = 0; i < 14; i++) base.push([.1 + .74 * (i + hash(i + 1500)) / 14, ((i * .618) % 1) * XMAS_TURN, 1.02, 1, 2, BLS[i % 5]]);
  XMAS_PTS = []; base.forEach(p => { for (let s = 0; s < 3; s++) XMAS_PTS.push([p[0], p[1] + s * XMAS_TURN, p[2], p[3], p[4], p[5]]); });

  const trunk = [], needle = [], puff = [], light = [], flake = [], bauble = [], ribbon = [], bead = [], treeH = 1.68, maxR = .72;
  let sd = 1000; const rnd = () => hash(++sd), brs = [];
  for (let i = 0; i < 42; i++) { const f = i / 41, a = i * 2.399, r = .015 + .045 * f; trunk.push({ x:Math.cos(a)*r*.5, y:-.7+f*1.6, z:Math.sin(a)*r*.5, sz:.028+.02*f, c:"#192a3e", at:f*.65 }); }
  for (let t = 0; t < 16; t++) { const f = t / 15, len = (.085 + .9 * f) * maxR, cnt = Math.round(6 + 11 * f), dr = .04 + .24 * f, y0 = -.76 + f * (treeH - .14); for (let b = 0; b < cnt; b++) brs.push({ f, y0, ang:(b / cnt) * TAU + t * .42 + (rnd() - .5) * .22, len:len * (.88 + .22 * rnd()), droop:dr }); }
  for (let b = 0; b < 16; b++) { const f = .03 + .07 * rnd(); brs.push({ f, y0:-.79 + f * .12, ang:(b / 16) * TAU + .2, len:(.06 + .08 * rnd()) * maxR, droop:.02 }); }
  const perBr = Math.round(38000 / brs.length);
  for (let bi = 0; bi < brs.length; bi++) {
    const br = brs[bi], ca = Math.cos(br.ang), sa = Math.sin(br.ang);
    for (let k = 0; k < perBr; k++) {
      if (rnd() > .11) continue;
      const u = Math.pow(rnd(), .72), r = u * br.len, na = br.ang + (rnd() - .5) * 1.45, up = rnd() > .42, nl = .034 + .034 * rnd();
      const fr = clamp(u * .65 + Math.pow(u, 1.35) * .42 + (up ? .28 : -.14) + (rnd() - .5) * .24);
      needle.push({ x:ca*r, y:br.y0 + br.droop*u*u, z:sa*r, dx:Math.cos(na)*nl, dy:(up ? -.35-.45*rnd() : .22+.35*rnd())*nl, dz:Math.sin(na)*nl, bin:Math.min(23, Math.max(0, (fr * 24) | 0)), at:clamp(br.f * .68 + u * .08, 0, .76) });
    }
  }
  for (let i = 0; i < 60; i++) { const f = .08 + .88 * rnd(), a = rnd() * TAU, r = (.085 + .86 * f) * maxR * (.45 + .5 * rnd()); puff.push({ x:Math.cos(a)*r, y:-.74+f*(treeH-.16), z:Math.sin(a)*r, sz:.07+.08*rnd(), a:.18+.22*rnd(), tint:rnd()>.45, at:f*.7 }); }
  for (let i = 0; i < 56; i++) { const f = .12 + .84 * (i / 55), a = i * 2.4, r = (.085 + .88 * f) * maxR * (.86 + .14 * rnd()); bauble.push({ x:Math.cos(a)*r, y:-.72+f*(treeH-.18), z:Math.sin(a)*r, sz:.022+.014*rnd(), st:i%5, at:clamp(f*.68+.06,0,.76) }); }
  for (let i = 0; i < 86; i++) { const f = .06 + .9 * rnd(), a = rnd() * TAU, r = (.085 + .9 * f) * maxR * (.72 + .28 * rnd()); light.push({ x:Math.cos(a)*r, y:-.75+f*(treeH-.15), z:Math.sin(a)*r, sz:.026+.02*rnd(), warm:rnd()>.46, sp:3.2+3.8*rnd(), ph:rnd()*TAU, at:clamp(f*.7+.05,0,.76) }); }
  for (let i = 0; i < 17; i++) { const f = .14 + .78 * (i / 16), a = i * 2.4 + 1.1, r = (.085 + .92 * f) * maxR * 1.03; flake.push({ x:Math.cos(a)*r, y:-.73+f*(treeH-.18), z:Math.sin(a)*r, sz:.032+.018*rnd(), a:.68+.3*rnd(), rot:rnd()*TAU, spin:i%2?.55:-.55, at:clamp(f*.68+.08,0,.76) }); }
  for (let i = 0; i <= 144; i++) { const t = i / 144, a = t * 4.95 * TAU, r = (.09 + .92 * t) * maxR * 1.04, pt = { x:Math.cos(a)*r, y:-.75+t*(treeH-.14), z:Math.sin(a)*r, t, at:clamp(t*.72,0,.75) }; ribbon.push(pt); if (i % 4 === 0 && i > 0) bead.push({ x:pt.x, y:pt.y, z:pt.z, t, sz:.028, at:pt.at }); }
  FRS_TREE = { trunk, needle, puff, light, flake, bauble, ribbon, bead };

  function mkNeb(frost) {
    const bc = frost ? ["ice","cyan","frost","sapphire"] : ["green","pine","mint"], bl = frost ? ["ice","silver","gold","frost"] : ["red","gold","blue","red"], lc = frost ? ["ice","gold"] : ["gold","gold"], pts = [];
    for (let i = 0; i < 620; i++) { const t = Math.pow(hash(i*5+101), .78), y = -NEB_H/2 + t*NEB_H, rB = (1-t)*NEB_R*(1+.12*Math.sin(11*Math.PI*t))*(.72+.28*hash(i*5+102)), a = hash(i*5+103)*TAU, er = 3.4+8.6*hash(i*5+104), eth = hash(i*5+105)*TAU, eph = Math.acos(clamp(2*hash(i*5+106)-1,-1,1)); pts.push({ k:0,i,p:[Math.cos(a)*rB,y,Math.sin(a)*rB],e:[er*Math.sin(eph)*Math.cos(eth)*1.55,er*Math.cos(eph)*.6,er*Math.sin(eph)*Math.sin(eth)*1.55],s:.68+.62*hash(i*5+107),ph:hash(i*5+108)*TAU,col:bc[i%bc.length] }); }
    for (let i = 0; i < 150; i++) { const t = i/149, y = -NEB_H/2 + t*NEB_H, r = (1-t)*(NEB_R+.18)*(1+.12*Math.sin(11*Math.PI*t)), a = t*5.2*TAU, er = 4.2+7.4*hash(i*5+901), eth = hash(i*5+902)*TAU, eph = Math.acos(clamp(2*hash(i*5+903)-1,-1,1)); pts.push({ k:1,i,p:[Math.cos(a)*r,y,Math.sin(a)*r],e:[er*Math.sin(eph)*Math.cos(eth)*1.55,er*Math.cos(eph)*.6,er*Math.sin(eph)*Math.sin(eth)*1.55],s:.95,ph:0,col:lc[i%2] }); }
    for (let i = 0; i < 18; i++) { const t = .08+.78*(i/17), y = -NEB_H/2 + t*NEB_H, r = (1-t)*(NEB_R+.12), a = i*2.4, er = 4.5+6.5*hash(i*5+1401), eth = hash(i*5+1402)*TAU, eph = Math.acos(clamp(2*hash(i*5+1403)-1,-1,1)); pts.push({ k:2,i,p:[Math.cos(a)*r,y,Math.sin(a)*r],e:[er*Math.sin(eph)*Math.cos(eth)*1.55,er*Math.cos(eph)*.6,er*Math.sin(eph)*Math.sin(eth)*1.55],s:1,ph:0,col:bl[i%4] }); }
    return pts;
  }
  NEB_GOLD = mkNeb(false); NEB_FROST = mkNeb(true);

  const N = Math.ceil(CYC / STORM_HS) + 2, A = {};
  ["p","S","drag","ck","rs","l0","l1","l2","l3","l4","v0","v1","v2","v3","v4"].forEach(n => A[n] = new Float32Array(N));
  const sp = (s, to, K, D) => { for (let j = 0; j < 4; j++) { s.v += (-K * (s.x - to) - D * s.v) * STORM_HS / 4; s.x += s.v * STORM_HS / 4; } };
  const sz = { x:0,v:0 }, lag = { x:0,v:0 }, ck = { x:0,v:0 }, rs = { x:0,v:0 }, lift = STORM_PEB.map(() => ({ x:0,v:0 }));
  let g = 0, p = 0, spd = 0, done = 0, said = 0, acc = 0, em = [];
  for (let i = 0; i < N; i++) {
    const t = i * STORM_HS;
    if (t >= .6 && !done) {
      const tau = t - .6;
      g = Math.min(1, g + STORM_HS * 2.6 * Math.max(0, .14 + .115 * Math.sin(tau * 2.1) + .07 * Math.sin(tau * 4.7)));
      const was = p; if (p < g) p = Math.min(g, p + STORM_HS * clamp((g - p) * 3, .12, .9));
      spd = lerp(spd, (p - was) / STORM_HS, Math.min(1, STORM_HS * 8));
      if (p > .06 && spd > .02) { acc += STORM_HS * (4 + spd * 60); while (acc > 1) { acc -= 1; em.push([t, p, spd, em.length]); } }
      if (!said && p > .3) said = t; if (p >= 1) done = t;
    }
    const lead = STORM_L + 4 + (STORM_BW - 8) * p;
    A.p[i] = p; A.S[i] = sz.x; A.drag[i] = lag.x; A.ck[i] = ck.x; A.rs[i] = rs.x;
    lift.forEach((q, j) => { A["l"+j][i] = q.x; A["v"+j][i] = q.v; });
    sp(sz, done || p < .015 ? 0 : 10 + 25 * Math.sqrt(p), 90, 13); sp(lag, done ? 0 : spd, 120, 16);
    sp(ck, done ? 1 : 0, 260, 13); sp(rs, done ? 1 : 0, 160, 14);
    lift.forEach((q, j) => sp(q, !done && lead > STORM_L + STORM_BW * STORM_PEB[j] - 16 ? 1 : 0, 70, 7));
  }
  STORM_SIM = { A, N, em, said, done };
}

function xGlow(k, x, y, r, a, col = "gold") { if (a <= .005 || r <= .1) return; k.globalAlpha = clamp(a); k.drawImage(glowSp[col] || glowSp.gold, x - r, y - r, 2 * r, 2 * r); k.globalAlpha = 1; }
function xBall(k, x, y, r, a, col) {
  if (a <= .005 || r <= .3) return;
  k.save(); k.globalCompositeOperation = "lighter"; xGlow(k, x, y, r * 2.5, .28 * a, col);
  k.globalCompositeOperation = "source-over"; k.globalAlpha = clamp(a);
  k.drawImage(ballSp[col] || ballSp.gold, x - r * 1.15, y - r * 1.15, r * 2.3, r * 2.3); k.restore();
}
function xStar(k, x, y, s, b) {
  if (b <= .005 || s <= .1) return;
  k.save(); k.globalCompositeOperation = "lighter"; xGlow(k, x, y, s * 3.2, .9 * b, "gold");
  k.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s * .42 : s, t = -Math.PI / 2 + i * Math.PI / 5; k.lineTo(x + r * Math.cos(t), y + r * Math.sin(t)); }
  k.closePath(); k.fillStyle = `rgba(255,222,120,${clamp(b)})`; k.fill(); k.restore();
}
function frsProj(x, y, z, cy, sy, cp, sp) {
  const rx = x * cy + z * sy, rz0 = -x * sy + z * cy, ry = y * cp - rz0 * sp, rz = y * sp + rz0 * cp, sc = 360 / Math.max(.5, 3.85 - rz);
  return [TREE_TX + rx * sc, CH * .51 + ry * sc, rz, sc];
}
function frsBloom(p, rev) {
  if (rev >= 1) return [p.x, p.y, p.z, 1];
  const prog = clamp((rev - p.at) / .24); if (prog <= 0) return null;
  const e = 1 - Math.pow(1 - prog, 3), rem = 1 - e, ang = rem * 1.6, rad = lerp(1, .55, rem), ca = Math.cos(ang), sa = Math.sin(ang);
  return [(p.x * ca - p.z * sa) * rad, p.y + rem * .28, (p.x * sa + p.z * ca) * rad, e];
}
function frsStar(k, sx, sy, sc, u, sa) {
  if (sa <= .005) return;
  k.save(); k.globalCompositeOperation = "lighter";
  const r = Math.max(1, .14 * sc * (.88 + .12 * Math.sin(u * 5.2)));
  k.globalAlpha = clamp(.9 * sa); k.drawImage(makeGlow([230,248,255]), sx - r * 1.9, sy - r * 1.9, r * 3.8, r * 3.8);
  const fw = Math.max(2, r * 6.5 * sa), fh = Math.max(1.2, r * .28);
  const fg = k.createLinearGradient(sx - fw, sy, sx + fw, sy);
  fg.addColorStop(0, "rgba(130,210,255,0)"); fg.addColorStop(.5, `rgba(255,255,255,${.95*sa})`); fg.addColorStop(1, "rgba(130,210,255,0)");
  k.fillStyle = fg; k.fillRect(sx - fw, sy - fh * .5, fw * 2, fh);
  k.fillStyle = `rgba(255,252,240,${clamp(sa)})`; k.beginPath();
  for (let i = 0; i < 8; i++) { const rd = i % 2 === 0 ? r * 1.15 : r * .24, a = i * Math.PI / 4; i ? k.lineTo(sx + Math.cos(a)*rd, sy + Math.sin(a)*rd) : k.moveTo(sx + Math.cos(a)*rd, sy + Math.sin(a)*rd); }
  k.closePath(); k.fill(); k.restore();
}

let treeMode = "gold", xmTime = 0, activeWish = null, typeSparks = [];
let stormState = "idle", stormU = 0, stormAlpha = 0, nebula = null;
let pxSwap = null, pressInfo = null, holdTimer = 0;
let xmRaf = 0, xmLast = 0, lastHudStr = "";

function drawWishCapsule(k, tTotal, wish, dt, TX, TOP, isFrost, alpha) {
  if (alpha <= .005) return;
  const SX = CAP_X + CAP_W - 16, SY = CAP_Y + CAP_H / 2, tx = CAP_X + 14, maxW = CAP_W - 44;
  const isT = wish && (wish.phase === "typing" || wish.phase === "pause"), isF = wish && wish.phase === "flying", wt = isF ? wish.elapsed : -1;
  const aRgb = isFrost ? "127,216,255" : "255,196,80", aHex = isFrost ? "#A8E4FF" : "#FFC450", tCol = isFrost ? "ice" : "gold";

  k.save(); k.globalAlpha = clamp(alpha);
  const br = isT ? .5 + .5 * Math.sin(tTotal * 7.5) : 0;
  k.fillStyle = isT ? `rgba(${aRgb},${.1+.05*br})` : isFrost ? "rgba(10,24,48,.56)" : "rgba(255,255,255,.06)";
  rr(k, CAP_X, CAP_Y, CAP_W, CAP_H, 16); k.fill();
  k.strokeStyle = isT ? `rgba(${aRgb},${.82+.18*br})` : isF && wt < .35 ? `rgba(${aRgb},.8)` : `rgba(${aRgb},.45)`;
  k.lineWidth = isT ? 1.3 : 1; k.stroke();

  const len = wish ? wish.chars.length : 0, fs = len <= 11 ? 13 : len <= 16 ? 11 : 9.6, wf = `400 ${fs}px ${SANS}`, pf = `400 12px ${SANS}`;
  k.save(); k.beginPath(); k.rect(CAP_X + 10, CAP_Y + 2, maxW + 4, CAP_H - 4); k.clip();
  k.textAlign = "left"; k.textBaseline = "middle";
  if (wish && wish.phase === "typing") {
    const cnt = Math.min(len, Math.floor(wish.elapsed / .075) + 1), sub = wish.chars.slice(0, cnt).join("");
    k.font = wf; const tw = k.measureText(sub).width;
    if (cnt > wish.typedCount) {
      wish.typedCount = cnt;
      for (let i = 0; i < 3; i++) { const a = -Math.PI/2 + (Math.random()-.5)*2.1, sp = 8 + Math.random()*16; typeSparks.push({ x:Math.min(tx+tw, CAP_X+maxW), y:SY+(Math.random()-.5)*5, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp-4, life:.45, col:tCol }); }
    }
    k.fillStyle = "rgba(255,248,236,.98)"; k.fillText(sub, tx, SY);
    if (Math.sin(tTotal * 12) > -.25) { k.fillStyle = aHex; k.fillRect(Math.min(tx + tw + 2, CAP_X + maxW + 2), SY - fs * .55, 1.3, fs * 1.1); }
  } else if (wish && wish.phase === "pause") {
    k.font = wf; k.fillStyle = "rgba(255,252,240,1)"; k.fillText(wish.text, tx, SY);
  } else if (isF) {
    const wa = 1 - seg(wt, 0, .28);
    if (wa > 0) { k.font = wf; k.fillStyle = `rgba(255,248,236,${wa})`; k.fillText(wish.text, tx, SY); }
    else { const pfA = seg(wt, 2.25, 2.85); if (pfA > 0) { k.font = pf; k.fillStyle = `rgba(230,240,255,${.42*pfA})`; k.fillText("许个愿吧…", tx, SY); } }
  } else { k.font = pf; k.fillStyle = "rgba(230,240,255,.42)"; k.fillText("许个愿吧…", tx, SY); }
  k.restore();

  if (typeSparks.length) {
    k.save(); k.globalCompositeOperation = "lighter";
    for (let i = typeSparks.length - 1; i >= 0; i--) {
      const sp = typeSparks[i]; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt;
      if (sp.life <= 0) { typeSparks.splice(i, 1); continue; }
      const q = clamp(sp.life / .45); xGlow(k, sp.x, sp.y, 2.6 * (.5 + .6 * q), q * .9 * alpha, sp.col);
    }
    k.restore();
  }

  const pr = isF ? Math.sin(Math.PI * seg(wt, 0, .2)) : 0;
  if (isF && wt < .36) { k.save(); k.globalCompositeOperation = "lighter"; xGlow(k, SX, SY, 22, (1 - seg(wt, 0, .36)) * .85 * alpha, tCol); k.restore(); }
  k.save(); k.translate(SX, SY); k.scale(1 - .18 * pr, 1 - .18 * pr);
  k.fillStyle = `rgba(${aRgb},${isF ? .88 + .12 * pr : isT ? .85 : .48})`; k.beginPath(); k.arc(0, 0, 11, 0, TAU); k.fill();
  k.strokeStyle = "#0A1628"; k.lineWidth = 1.8; k.lineCap = "round"; k.lineJoin = "round";
  k.beginPath(); k.moveTo(0, 4.5); k.lineTo(0, -4.5); k.moveTo(-3.8, -.8); k.lineTo(0, -4.5); k.lineTo(3.8, -.8); k.stroke(); k.restore();

  const atP = t => { const q = ease(seg(t, 0, 1.25)), m = 1 - q; return [m*m*SX + 2*m*q*265 + q*q*TX, m*m*SY + 2*m*q*-8 + q*q*TOP]; };
  if (isF && wt > 0 && wt < 1.4) {
    k.save(); k.globalCompositeOperation = "lighter";
    for (let j = 23; j >= 0; j--) { const t = wt - j * .025; if (t < 0 || t > 1.25) continue; const [x, y] = atP(t), e = 1 - j / 24; xGlow(k, x, y, 3 + 9 * e, .85 * e * e * alpha, tCol); }
    const [hx, hy] = atP(Math.min(wt, 1.25)); xGlow(k, hx, hy, 16, (1 - seg(wt, 1.25, 1.4)) * alpha, tCol); k.restore();
  }
  const ft = wt - 1.25;
  if (isF && ft > 0 && ft < 1.6) {
    const rings = isFrost ? [[40,2.3,0,"ice"],[26,1.3,.12,"gold"]] : [[40,2.3,0,"red"],[26,1.3,.12,"gold"]];
    k.save(); k.globalCompositeOperation = "lighter";
    rings.forEach(([N, S, dl, col]) => {
      const t2 = ft - dl; if (t2 <= 0) return;
      const e = easeOut(clamp(t2)) * S, fa = (1 - clamp(t2 / (1.6 - dl))) * alpha;
      for (let i = 0; i < N; i++) {
        const t = i / N * TAU;
        xGlow(k, TX + 16 * Math.pow(Math.sin(t), 3) * e, TOP + 34 - (13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)) * e + 14 * t2 * t2, 4.5, fa, col);
      }
    });
    k.restore();
  }
  k.restore();
}

// Pre-baked ultra-fine silk film-grain texture (tactile gallery depth at ~0ms cost)
let bgGrainPattern = null;
function getBgGrainPattern(k) {
  if (bgGrainPattern) return bgGrainPattern;
  const gc = document.createElement("canvas");
  gc.width = gc.height = 128;
  const gx = gc.getContext("2d");
  const img = gx.createImageData(128, 128);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = hash(i * .25 + 17.3);
    const v = n > .5 ? 255 : 180;
    d[i] = v; d[i + 1] = v; d[i + 2] = 255;
    d[i + 3] = Math.round(n * 9);
  }
  gx.putImageData(img, 0, 0);
  bgGrainPattern = k.createPattern(gc, "repeat");
  return bgGrainPattern;
}

// Minimalist-yet-Sophisticated Animated Backdrop behind the 3D Christmas Tree
function renderTreeBackdrop(k, t, isFrost, tA) {
  const cx = TREE_TX, cy = 112, ringR = 74;
  const accRgb = isFrost ? "156,228,255" : "255,218,136";
  const softRgb = isFrost ? "82,184,244" : "242,176,88";
  const fade = clamp(.35 + .65 * tA);

  k.save();

  // 0. Subtle Atmospheric Depth Bloom & Tactile Silk Film Grain
  const depthG = k.createRadialGradient(cx, cy - 6, 10, cx, cy, 210);
  depthG.addColorStop(0, isFrost ? `rgba(26,74,128,${(.22 * fade).toFixed(3)})` : `rgba(38,54,96,${(.24 * fade).toFixed(3)})`);
  depthG.addColorStop(.55, isFrost ? `rgba(10,30,62,${(.10 * fade).toFixed(3)})` : `rgba(18,28,56,${(.10 * fade).toFixed(3)})`);
  depthG.addColorStop(1, "rgba(0,0,0,0)");
  k.fillStyle = depthG;
  k.fillRect(0, 0, CW, CH);

  const pat = getBgGrainPattern(k);
  if (pat) { k.fillStyle = pat; k.fillRect(0, 0, CW, CH); }

  // 1. Weightless Flowing Silk Aurora Veil & 50mm Soft Bokeh Orbs
  k.save();
  k.globalCompositeOperation = "lighter";
  for (let b = 0; b < 2; b++) {
    const baseY = 42 + b * 26, amp = 10 + b * 5, bandH = 30;
    const phase = t * (.26 + b * .12) + b * 2.2;
    const vg = k.createLinearGradient(0, baseY - bandH * .5, 0, baseY + bandH * 1.15);
    if (isFrost) {
      vg.addColorStop(0, "rgba(80,210,235,0)");
      vg.addColorStop(.42, `rgba(${b ? "108,182,255" : "80,224,212"},${(.058 * fade).toFixed(3)})`);
      vg.addColorStop(.72, `rgba(${b ? "158,142,255" : "116,204,255"},${(.032 * fade).toFixed(3)})`);
      vg.addColorStop(1, "rgba(116,196,255,0)");
    } else {
      vg.addColorStop(0, "rgba(255,198,108,0)");
      vg.addColorStop(.42, `rgba(${b ? "228,148,106" : "255,208,120"},${(.052 * fade).toFixed(3)})`);
      vg.addColorStop(.72, `rgba(${b ? "122,164,236" : "250,182,108"},${(.028 * fade).toFixed(3)})`);
      vg.addColorStop(1, "rgba(255,198,108,0)");
    }
    k.fillStyle = vg;
    k.beginPath();
    k.moveTo(0, baseY + Math.sin(phase) * amp);
    k.bezierCurveTo(
      CW * .34, baseY - amp * 1.35 + Math.cos(phase * .85) * 9,
      CW * .68, baseY + amp * 1.25 + Math.sin(phase * 1.05) * 9,
      CW, baseY - Math.cos(phase) * amp
    );
    k.lineTo(CW, baseY + bandH - Math.cos(phase) * amp);
    k.bezierCurveTo(
      CW * .68, baseY + bandH + amp * .9,
      CW * .34, baseY + bandH * .82 - amp * .9,
      0, baseY + bandH * .88 + Math.sin(phase) * amp
    );
    k.closePath();
    k.fill();
  }

  [[.56, .26, 18], [.90, .48, 22], [.62, .74, 16], [.84, .78, 15]].forEach(([fx, fy, br], idx) => {
    const bx = CW * fx + Math.sin(t * (.35 + idx * .08) + idx * 1.7) * 5;
    const by = CH * fy + Math.cos(t * (.28 + idx * .07) + idx * 2.1) * 4;
    const pulse = .7 + .3 * Math.sin(t * (1.1 + idx * .3) + idx);
    const bg = k.createRadialGradient(bx, by, 1, bx, by, br);
    bg.addColorStop(0, `rgba(${idx % 2 ? accRgb : softRgb},${(.048 * pulse * fade).toFixed(3)})`);
    bg.addColorStop(.65, `rgba(${accRgb},${(.018 * pulse * fade).toFixed(3)})`);
    bg.addColorStop(1, `rgba(${accRgb},0)`);
    k.fillStyle = bg;
    k.beginPath(); k.arc(bx, by, br, 0, TAU); k.fill();
  });
  k.restore();

  // 2. Haute-Horlogerie Celestial Astrolabe Rings behind the tree
  k.save();
  k.translate(cx, cy);

  const halo = k.createRadialGradient(0, 0, ringR * .12, 0, 0, ringR * 1.4);
  halo.addColorStop(0, `rgba(${softRgb},${(.075 * fade).toFixed(3)})`);
  halo.addColorStop(.55, `rgba(${accRgb},${(.024 * fade).toFixed(3)})`);
  halo.addColorStop(1, `rgba(${accRgb},0)`);
  k.fillStyle = halo;
  k.beginPath(); k.arc(0, 0, ringR * 1.4, 0, TAU); k.fill();

  const ringGrad = k.createLinearGradient(0, -ringR, 0, ringR);
  ringGrad.addColorStop(0, `rgba(${accRgb},${(.20 * fade).toFixed(3)})`);
  ringGrad.addColorStop(.5, `rgba(${accRgb},${(.05 * fade).toFixed(3)})`);
  ringGrad.addColorStop(1, `rgba(${accRgb},${(.18 * fade).toFixed(3)})`);

  k.save();
  k.rotate(t * .038);
  k.strokeStyle = ringGrad;
  k.lineWidth = .65;
  k.setLineDash([2.2, 5.8]);
  k.beginPath(); k.arc(0, 0, ringR, 0, TAU); k.stroke();
  k.setLineDash([]);

  k.strokeStyle = `rgba(${accRgb},${(.15 * fade).toFixed(3)})`;
  k.lineWidth = .55;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, isMaj = i % 3 === 0;
    const r0 = ringR - (isMaj ? 3.5 : 1.8), r1 = ringR + (isMaj ? 3.5 : 1.8);
    k.beginPath(); k.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); k.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); k.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * .5 + .35, sx = Math.cos(a) * ringR, sy = Math.sin(a) * ringR;
    const rS = (i % 2 === 0 ? 3.0 : 1.9) * (.72 + .28 * Math.sin(t * 2.0 + i));
    k.fillStyle = `rgba(${accRgb},${(.46 * fade).toFixed(3)})`;
    k.beginPath(); k.moveTo(sx, sy - rS); k.lineTo(sx + rS * .36, sy); k.lineTo(sx, sy + rS); k.lineTo(sx - rS * .36, sy); k.closePath(); k.fill();
  }
  k.restore();

  k.save();
  k.rotate(-t * .055);
  k.strokeStyle = `rgba(${accRgb},${(.10 * fade).toFixed(3)})`;
  k.lineWidth = .55;
  const rIn = ringR * .77;
  [0, Math.PI * .68, Math.PI * 1.34].forEach(a0 => { k.beginPath(); k.arc(0, 0, rIn, a0, a0 + .78); k.stroke(); });
  k.restore();

  const axG = k.createLinearGradient(0, -ringR * 1.18, 0, ringR * .95);
  axG.addColorStop(0, `rgba(${accRgb},0)`);
  axG.addColorStop(.5, `rgba(${accRgb},${(.085 * fade).toFixed(3)})`);
  axG.addColorStop(1, `rgba(${accRgb},0)`);
  k.strokeStyle = axG;
  k.lineWidth = .5;
  k.beginPath(); k.moveTo(0, -ringR * 1.18); k.lineTo(0, ringR * .95); k.stroke();
  k.restore();

  // 3. Sculpted Slender Crescent Moon (dual corona + subtle earthshine) + Winter Constellation
  const mx = CW * .89, my = 34, mr = 8.5;
  const mOuter = k.createRadialGradient(mx, my, mr * .3, mx, my, mr * 4.4);
  mOuter.addColorStop(0, `rgba(${accRgb},${(.18 * fade).toFixed(3)})`);
  mOuter.addColorStop(.45, `rgba(${softRgb},${(.06 * fade).toFixed(3)})`);
  mOuter.addColorStop(1, `rgba(${accRgb},0)`);
  k.fillStyle = mOuter; k.beginPath(); k.arc(mx, my, mr * 4.4, 0, TAU); k.fill();

  const mInner = k.createRadialGradient(mx, my, .5, mx, my, mr * 1.75);
  mInner.addColorStop(0, `rgba(255,252,240,${(.24 * fade).toFixed(3)})`);
  mInner.addColorStop(1, `rgba(${accRgb},0)`);
  k.fillStyle = mInner; k.beginPath(); k.arc(mx, my, mr * 1.75, 0, TAU); k.fill();

  k.save();
  k.translate(mx, my);
  k.rotate(-.34);
  k.fillStyle = isFrost ? "rgba(180,224,255,.055)" : "rgba(255,232,188,.055)";
  k.beginPath(); k.arc(0, 0, mr * .96, 0, TAU); k.fill();
  const moonG = k.createLinearGradient(-mr, -mr, mr, mr);
  if (isFrost) { moonG.addColorStop(0, "rgba(246,252,255,.94)"); moonG.addColorStop(1, "rgba(174,224,255,.78)"); }
  else { moonG.addColorStop(0, "rgba(255,250,232,.95)"); moonG.addColorStop(1, "rgba(255,218,142,.78)"); }
  k.fillStyle = moonG;
  k.beginPath();
  k.arc(0, 0, mr, -Math.PI * .44, Math.PI * .44, true);
  k.quadraticCurveTo(-mr * .26, 0, Math.cos(-Math.PI * .44) * mr, Math.sin(-Math.PI * .44) * mr);
  k.closePath(); k.fill();
  k.restore();

  const constPts = [[278, 28], [300, 20], [318, 34], [336, 24], [312, 50]];
  k.strokeStyle = `rgba(${accRgb},${(.10 * fade).toFixed(3)})`;
  k.lineWidth = .5;
  k.beginPath();
  k.moveTo(constPts[0][0], constPts[0][1]); k.lineTo(constPts[1][0], constPts[1][1]);
  k.lineTo(constPts[2][0], constPts[2][1]); k.lineTo(constPts[3][0], constPts[3][1]);
  k.moveTo(constPts[2][0], constPts[2][1]); k.lineTo(constPts[4][0], constPts[4][1]);
  k.stroke();
  constPts.forEach(([px, py], i) => {
    const tw = .45 + .55 * Math.sin(t * 2.0 + i * 1.4);
    k.fillStyle = `rgba(255,252,240,${(.44 * tw * fade).toFixed(3)})`;
    k.beginPath(); k.arc(px, py, i === 2 ? 1.45 : 1.0, 0, TAU); k.fill();
  });

  // Occasional delicate shooting star gliding across the upper sky every 5.8s
  const shCycle = (t + 1.4) % 5.8;
  if (shCycle < .95) {
    const u = easeOut(shCycle / .95), shA = Math.sin(Math.PI * (shCycle / .95)) * .66 * fade;
    const hx = CW * .48 + 125 * u, hy = 14 + 36 * u, tx = hx - 30, ty = hy - 8.64;
    const sg = k.createLinearGradient(hx, hy, tx, ty);
    sg.addColorStop(0, `rgba(255,253,245,${shA.toFixed(3)})`);
    sg.addColorStop(.38, `rgba(${accRgb},${(shA * .52).toFixed(3)})`);
    sg.addColorStop(1, `rgba(${accRgb},0)`);
    k.strokeStyle = sg; k.lineWidth = 1.15; k.lineCap = "round";
    k.beginPath(); k.moveTo(hx, hy); k.lineTo(tx, ty); k.stroke();
    k.fillStyle = `rgba(255,255,255,${shA.toFixed(3)})`;
    k.beginPath(); k.arc(hx, hy, 1.3, 0, TAU); k.fill();
  }

  // 4. Misty Layered Distant Alpine Ridge, Soft Valley Haze & Cozy Corner Snow Cottages
  const ridgeBaseY = CH, ridgePeakH = 26;
  const hazeG = k.createLinearGradient(0, ridgeBaseY - ridgePeakH * 1.8, 0, ridgeBaseY);
  hazeG.addColorStop(0, "rgba(0,0,0,0)");
  hazeG.addColorStop(.7, `rgba(${softRgb},${(.055 * fade).toFixed(3)})`);
  hazeG.addColorStop(1, `rgba(${accRgb},${(.025 * fade).toFixed(3)})`);
  k.fillStyle = hazeG; k.fillRect(0, ridgeBaseY - ridgePeakH * 1.8, CW, ridgePeakH * 1.8);

  const ridgeGrad = k.createLinearGradient(0, ridgeBaseY - ridgePeakH, 0, ridgeBaseY);
  if (isFrost) { ridgeGrad.addColorStop(0, "rgba(14,38,72,.48)"); ridgeGrad.addColorStop(1, "rgba(5,16,36,.68)"); }
  else { ridgeGrad.addColorStop(0, "rgba(18,32,60,.46)"); ridgeGrad.addColorStop(1, "rgba(7,14,30,.66)"); }
  k.fillStyle = ridgeGrad;
  k.beginPath();
  k.moveTo(0, ridgeBaseY); k.lineTo(0, ridgeBaseY - ridgePeakH * .55);
  k.bezierCurveTo(CW * .24, ridgeBaseY - ridgePeakH * 1.15, CW * .48, ridgeBaseY - ridgePeakH * .35, CW * .74, ridgeBaseY - ridgePeakH * 1.05);
  k.quadraticCurveTo(CW * .90, ridgeBaseY - ridgePeakH * .72, CW, ridgeBaseY - ridgePeakH * .48);
  k.lineTo(CW, ridgeBaseY); k.closePath(); k.fill();

  k.strokeStyle = `rgba(${accRgb},${(.15 * fade).toFixed(3)})`; k.lineWidth = .65;
  k.beginPath();
  k.moveTo(0, ridgeBaseY - ridgePeakH * .55);
  k.bezierCurveTo(CW * .24, ridgeBaseY - ridgePeakH * 1.15, CW * .48, ridgeBaseY - ridgePeakH * .35, CW * .74, ridgeBaseY - ridgePeakH * 1.05);
  k.quadraticCurveTo(CW * .90, ridgeBaseY - ridgePeakH * .72, CW, ridgeBaseY - ridgePeakH * .48);
  k.stroke();

  const drawTinyPine = (px, py, ph) => {
    const pw = ph * .44;
    k.fillStyle = isFrost ? "rgba(6,18,38,.78)" : "rgba(7,15,32,.78)";
    for (let tr = 0; tr < 3; tr++) {
      const yB = py - ph * (.14 + tr * .26), yT = py - ph * (.48 + tr * .25), tw = pw * (1 - tr * .22);
      k.beginPath(); k.moveTo(px, yT); k.lineTo(px + tw * .5, yB); k.lineTo(px - tw * .5, yB); k.closePath(); k.fill();
    }
  };
  [[476, CH - 6, 22], [492, CH - 4, 28], [514, CH - 5, 19], [526, CH - 3, 25], [312, CH - 6, 17]].forEach(([px, py, ph]) => drawTinyPine(px, py, ph));
  [[503, CH - 11], [466, CH - 10]].forEach(([hx, hy]) => {
    k.fillStyle = isFrost ? "rgba(6,18,38,.86)" : "rgba(7,15,32,.86)";
    k.fillRect(hx - 6, hy - 6, 12, 7);
    k.beginPath(); k.moveTo(hx - 8, hy - 6); k.lineTo(hx, hy - 12); k.lineTo(hx + 8, hy - 6); k.closePath(); k.fill();
    const wg = k.createRadialGradient(hx, hy - 2.5, .5, hx, hy - 2.5, 9);
    wg.addColorStop(0, "rgba(255,216,120,.45)"); wg.addColorStop(1, "rgba(255,216,120,0)");
    k.fillStyle = wg; k.beginPath(); k.arc(hx, hy - 2.5, 9, 0, TAU); k.fill();
    k.fillStyle = "#FFE6A8";
    k.fillRect(hx - 2.6, hy - 4, 2, 2.5);
    k.fillRect(hx + .8, hy - 4, 2, 2.5);
  });

  k.restore();
}

function renderGold(k, t, wish, dt, tA, tSc, chg, capA) {
  k.drawImage(goldSkyImg, 0, 0);
  renderTreeBackdrop(k, t, false, tA);
  k.fillStyle = "rgba(236,244,255,.5)";
  for (let i = 0; i < 42; i++) {
    const y = ((hash(i+6000) + (1+(i%2))*t/CYC) % 1) * (CH+10) - 5, x = hash(i+5000)*CW + 6*Math.sin(TAU*t/CYC + hash(i+7000)*TAU), s = 1 + 1.3*hash(i+9000);
    k.globalAlpha = .25 + .45 * hash(i+8000); k.fillRect(x, y, s, s);
  }
  k.globalAlpha = 1;
  if (tA > .005) {
    const isF = wish && wish.phase === "flying", wt = isF ? wish.elapsed : -1;
    const hit = isF ? seg(wt, 1.25, 1.75) * (1 - seg(wt, 2.35, 2.85)) : 0, fl = isF && wt >= 1.25 ? Math.exp(-2.2 * (wt - 1.25)) : 0;
    const a = XMAS_TURN * t / CYC, jx = chg ? Math.sin(t * 55) * 1.6 * chg : 0, jy = chg ? Math.cos(t * 48) * 1.1 * chg : 0;
    k.save();
    if (tSc !== 1 || chg > 0) { k.translate(TREE_TX + jx, NEB_CY + jy); k.scale(tSc, tSc); k.translate(-TREE_TX, -NEB_CY); }
    if (chg > 0) { k.save(); k.globalCompositeOperation = "lighter"; xGlow(k, TREE_TX, NEB_CY, 95 + 35 * chg, .34 * chg * tA, "gold"); k.restore(); }
    xGlow(k, TREE_TX, 192, 115, (.25 * seg(t, .4, 2.9) + .15 * hit) * tA, "gold");
    const balls = [], lit = (.8 + .2 * hit + .25 * chg) * tA;
    k.save(); k.globalCompositeOperation = "lighter";
    for (let j = 0; j < XMAS_PTS.length; j++) {
      const p = XMAS_PTS[j];
      const g = p[4] === 2 ? (() => { const q = seg(t, 2.1+.6*hash(j+700), 2.45+.6*hash(j+700)); return q < 1 ? easeOut(q)*(1+.3*Math.sin(Math.PI*q)) : 1; })() : easeOut(seg(t, .3+1.8*p[0]+.3*hash(j+300), 1.1+1.8*p[0]+.3*hash(j+300)));
      if (g <= .005) continue;
      if (p[4] === 2) { const th = p[1]+a, r = (1-p[0])*p[2], X = r*58*Math.cos(th), Z = r*58*Math.sin(th); balls.push([TREE_TX+X, TREE_TB-p[0]*TREE_TH+.18*Z, Z, .5+.5*Z/58, g, p[5]]); continue; }
      const rad = (1-p[0])*lerp(p[2]*1.5+.25, p[2], g), th = p[1]+a+(1-g)*1.5, X = rad*58*Math.cos(th), Z = rad*58*Math.sin(th), d = .5+.5*Z/58;
      xGlow(k, TREE_TX+X, TREE_TB-p[0]*g*TREE_TH+.18*Z, (p[4]?5:4.2)*p[3]*(.75+.7*d), g*lit*(.3+.7*d), p[5]);
    }
    k.restore();
    balls.sort((A, B) => A[2] - B[2]);
    for (let i = 0; i < balls.length; i++) { const [x, y, , d, g, col] = balls[i]; xBall(k, x, y, 3.4 * (.75 + .7 * d) * g, clamp(g) * lit * (.35 + .65 * d), col); }
    const st = seg(t, 2.7, 3.1), pop = st < 1 ? easeOut(st) * (1 + .25 * Math.sin(Math.PI * st)) : 1;
    const sa = st > 0 ? Math.max(.55 + .25 * (.5 + .5 * Math.sin(TAU * (t - 2.7) / .8)), .55 + .45 * Math.max(hit, fl, chg)) : 0;
    xStar(k, TREE_TX, TREE_TOP, 7 * pop * (1 + .9 * fl + .35 * chg), sa * tA);
    k.restore();
  }
  drawWishCapsule(k, t, wish, dt, TREE_TX, TREE_TOP, false, capA);
}

function renderFrost(k, t, wish, dt, tA, tSc, chg, capA) {
  k.drawImage(frostSkyImg, 0, 0);
  renderTreeBackdrop(k, t, true, tA);
  const u = t % CYC, isF = wish && wish.phase === "flying", wt = isF ? wish.elapsed : -1, fl = isF && wt >= 1.25 ? Math.exp(-2.2 * (wt - 1.25)) : 0;
  const rev = seg(t, .2, 2.8);
  xGlow(k, TREE_TX, 108, 118, (.16 + .28 * rev + .18 * fl + .2 * chg) * tA, "ice");
  k.fillStyle = "rgb(222,240,255)";
  for (let i = 0; i < 54; i++) {
    const tw = .52 + .48 * Math.sin(TAU * (1 + (i % 3)) * u / CYC + hash(i + 81000) * TAU), sz = .8 + 1.1 * hash(i + 82000);
    k.globalAlpha = (.16 + .52 * hash(i + 81500)) * tw; k.fillRect(hash(i + 82500) * CW, hash(i + 83000) * CH * .92, sz, sz);
  }
  k.globalAlpha = 1;

  if (tA > .005) {
    k.save(); k.globalCompositeOperation = "lighter";
    for (let bi = 0; bi < FRS_FW.length; bi++) {
      const b = FRS_FW[bi], ft = u - b.t0; if (ft <= 0 || ft >= b.dur) continue;
      const dr = b.w ? .36 : .24, gr = (b.w ? .085 : .048) * CH, rem = clamp(1 - ft / b.dur), al = Math.pow(rem, 1.32) * tA, dm = (1 - Math.exp(-dr * ft)) / dr, gl = makeGlow(b.col);
      if (ft < .22) { k.globalAlpha = clamp(.75 * (1 - ft / .22) * tA); k.drawImage(gl, b.x - 16, b.y - 16, 32, 32); }
      for (let i = 0; i < b.n; i++) {
        const a = (i / b.n) * TAU + hash(bi * 100 + i) * .28, sp = b.sp * (.45 + .62 * hash(bi * 200 + i)), r = (b.w ? 3 : 2.5) * (.45 + .55 * rem);
        k.globalAlpha = clamp(al * (.65 + .35 * hash(bi * 300 + i)));
        k.drawImage(gl, b.x + Math.cos(a)*sp*dm - r, b.y + Math.sin(a)*sp*dm + .5*gr*ft*ft - r, r*2, r*2);
      }
    }
    k.restore();
  }

  const yaw = .25 + .22 * t, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(.04), sp = Math.sin(.04);
  const [starX, starY, , starSc] = frsProj(0, -.86, 0, cy, sy, cp, sp);

  if (tA > .005) {
    const jx = chg ? Math.sin(t * 55) * 1.6 * chg : 0, jy = chg ? Math.cos(t * 48) * 1.1 * chg : 0;
    k.save();
    if (tSc !== 1 || chg > 0) { k.translate(TREE_TX + jx, NEB_CY + jy); k.scale(tSc, tSc); k.translate(-TREE_TX, -NEB_CY); }
    if (chg > 0) { k.save(); k.globalCompositeOperation = "lighter"; xGlow(k, TREE_TX, NEB_CY, 95 + 35 * chg, .36 * chg * tA, "ice"); k.restore(); }

    for (let d = 0; d < 3; d++) for (let b = 0; b < 24; b++) NBUCKETS[d][b].length = 0;
    const nds = FRS_TREE.needle, steady = rev >= 1;
    for (let i = 0; i < nds.length; i++) {
      const p = nds[i]; let bx = p.x, by = p.y, bz = p.z, e = 1;
      if (!steady) {
        const prog = clamp((rev - p.at) / .24); if (prog <= 0) continue;
        e = 1 - Math.pow(1 - prog, 3); const rem = 1 - e, ang = rem * 1.6, rd = lerp(1, .55, rem), ca = Math.cos(ang), sa = Math.sin(ang);
        bx = (p.x * ca - p.z * sa) * rd; by = p.y + rem * .28; bz = (p.x * sa + p.z * ca) * rd;
      }
      const rx = bx*cy + bz*sy, rz0 = -bx*sy + bz*cy, ry = by*cp - rz0*sp, rz = by*sp + rz0*cp, sc = 360 / Math.max(.5, 3.85 - rz);
      const ex0 = bx + p.dx*e, ey0 = by + p.dy*e, ez0 = bz + p.dz*e;
      const erx = ex0*cy + ez0*sy, erz0 = -ex0*sy + ez0*cy, ery = ey0*cp - erz0*sp, erz = ey0*sp + erz0*cp, esc = 360 / Math.max(.5, 3.85 - erz);
      NBUCKETS[rz < -.22 ? 0 : rz < .22 ? 1 : 2][p.bin].push(TREE_TX + rx*sc, CH*.51 + ry*sc, TREE_TX + erx*esc, CH*.51 + ery*esc);
    }

    const layers = [[], [], []], kinds = ["trunk","puff","light","flake","bauble","bead"];
    for (let ki = 0; ki < kinds.length; ki++) {
      const list = FRS_TREE[kinds[ki]];
      for (let pi = 0; pi < list.length; pi++) {
        const p = list[pi], bl = frsBloom(p, rev); if (!bl) continue;
        const pr = frsProj(bl[0], bl[1], bl[2], cy, sy, cp, sp);
        layers[pr[2] < -.22 ? 0 : pr[2] < .22 ? 1 : 2].push({ kind:kinds[ki], p, e:bl[3], pr });
      }
    }
    const gW = makeGlow([225,245,255]), gT = makeGlow([86,170,218]), gG = makeGlow([255,218,115]), bAlpha = [.56,.78,.96];
    k.lineCap = "butt"; k.lineWidth = .82;
    for (let d = 0; d < 3; d++) {
      k.globalAlpha = clamp(bAlpha[d] * tA);
      for (let b = 0; b < 24; b++) {
        const arr = NBUCKETS[d][b]; if (!arr.length) continue;
        k.strokeStyle = FRS_BINS[b]; k.beginPath();
        for (let j = 0; j < arr.length; j += 4) { k.moveTo(arr[j], arr[j+1]); k.lineTo(arr[j+2], arr[j+3]); }
        k.stroke();
      }
      layers[d].sort((a, b) => a.pr[2] - b.pr[2]);
      for (let i = 0; i < layers[d].length; i++) {
        const it = layers[d][i], [sx, sy2, rz, sc] = it.pr, e = it.e, p = it.p, ds = clamp((rz + 1.05) / 2, .28, 1.15);
        if (it.kind === "trunk") { k.globalAlpha = clamp(e * tA); k.fillStyle = p.c; k.beginPath(); k.arc(sx, sy2, Math.max(.5, p.sz * sc * .5), 0, TAU); k.fill(); }
        else if (it.kind === "puff") { const r = p.sz * sc * e * 1.2; k.globalAlpha = clamp(p.a * e * ds, .08, .6) * tA; k.drawImage(p.tint ? gT : gW, sx - r, sy2 - r, 2 * r, 2 * r); }
        else if (it.kind === "flake") { const s = p.sz * sc * 2.4 * e; k.save(); k.translate(sx, sy2); k.rotate(p.rot + t * p.spin); k.globalAlpha = clamp(p.a * e * ds * tA); k.drawImage(flakeSp, -s/2, -s/2, s, s); k.restore(); }
        else if (it.kind === "bauble") { const s = p.sz * sc * 2.7 * e; k.globalAlpha = clamp(e * (.55 + .45 * ds) * tA); k.drawImage(frsBaubleSp[p.st], sx - s/2, sy2 - s/2, s, s); }
        else {
          k.globalCompositeOperation = "lighter";
          if (it.kind === "light") { const tw = .45 + .55 * Math.sin(t * p.sp + p.ph), r = p.sz * sc * e * (.78 + .52 * tw); k.globalAlpha = clamp((.38 + .62 * tw) * e * ds, .14, 1) * tA; k.drawImage(p.warm ? gG : gT, sx - r, sy2 - r, 2 * r, 2 * r); }
          else { const tw = .68 + .32 * Math.sin(t * 4.2 - p.t * 24), r = p.sz * sc * e * (.9 + .45 * tw); k.globalAlpha = clamp(e * ds * tA); k.drawImage(gT, sx - r, sy2 - r, 2 * r, 2 * r); k.fillStyle = "#fff"; k.fillRect(sx - .7, sy2 - .7, 1.4, 1.4); }
          k.globalCompositeOperation = "source-over";
        }
      }
    }
    k.globalAlpha = 1;

    k.save(); k.globalCompositeOperation = "lighter";
    const rib = FRS_TREE.ribbon, wave = (t * .24) % 1, rPts = [];
    for (let i = 0; i < rib.length; i++) { const bl = frsBloom(rib[i], rev); rPts.push(bl ? [frsProj(bl[0], bl[1], bl[2], cy, sy, cp, sp), bl[3], rib[i].t] : null); }
    const chunks = 8, cLen = Math.ceil(rPts.length / chunks);
    for (let ch = 0; ch < chunks; ch++) {
      const s0 = ch * cLen, s1 = Math.min(rPts.length - 1, s0 + cLen), mid = rPts[Math.min(rPts.length - 1, (s0 + s1) >> 1)];
      if (!mid) continue;
      const ws = (1.35 - .52 * mid[2]) * (mid[0][3] / 360), ff = clamp((mid[0][2] + 1) / 1.9, .3, 1) * mid[1] * tA;
      const dist = Math.abs(mid[2] - wave), boost = dist < .11 ? 1 + (1 - dist / .11) * .65 : 1;
      const path = new Path2D(); let started = false;
      for (let i = s0; i <= s1; i++) { const it = rPts[i]; if (!it) { started = false; continue; } if (!started) { path.moveTo(it[0][0], it[0][1]); started = true; } else path.lineTo(it[0][0], it[0][1]); }
      [["rgb(86,170,218)", .42*ff*boost, Math.max(.8, 8.8*ws)], ["rgb(164,228,255)", .68*ff*boost, Math.max(.45, 4.1*ws)], ["#fff", .92*ff, Math.max(.3, 1.7*ws)]].forEach(([c, al, wd]) => { k.strokeStyle = c; k.globalAlpha = clamp(al); k.lineWidth = wd; k.stroke(path); });
    }
    k.restore();

    const sa = clamp((rev - .62) / .32) * tA;
    if (sa > 0) frsStar(k, starX, starY, starSc * (1 + .55 * fl + .3 * chg), t, sa);
    k.restore();
  }

  k.fillStyle = "rgb(232,246,255)";
  for (let i = 0; i < 42; i++) { const y = ((hash(i+84000) + u/CYC) % 1) * (CH+8) - 4, x = hash(i+84500)*CW + 6*Math.sin(TAU*u/CYC + hash(i+85000)*TAU), s = 1 + 1.2*hash(i+86000); k.globalAlpha = .2 + .55 * hash(i+85500); k.fillRect(x, y, s, s); }
  for (let i = 0; i < 6; i++) { const y = ((hash(i+86500) + u/CYC) % 1) * (CH+24) - 12, s = 7 + 8*hash(i+87000), x = hash(i+87500)*CW + 10*Math.sin(TAU*u/CYC + i); k.save(); k.translate(x, y); k.rotate(TAU*u/CYC*(i%2?1:-1)+i); k.globalAlpha = .45 + .35*hash(i+88000); k.drawImage(flakeSp, -s/2, -s/2, s, s); k.restore(); }
  k.globalAlpha = 1;
  drawWishCapsule(k, t, wish, dt, starX, starY, true, capA);
}

function renderNebula(k, nt, theme, cx, ef, nA) {
  if (nA <= .005) return;
  const isF = theme === "frost", yaw = ef * (1 - ef) * 2.4 + TAU * nt / CYC, cy = Math.cos(yaw), sy = Math.sin(yaw), PC = Math.cos(.14), PS = Math.sin(.14);
  const proj = q => { const x = q[0]*cy + q[2]*sy, z0 = -q[0]*sy + q[2]*cy, y = q[1]*PC - z0*PS, z = q[1]*PS + z0*PC, s = NEB_CAM / Math.max(1, NEB_CAM - z); return [cx + x*NEB_PX*s, NEB_CY - y*NEB_PX*s, z, s]; };
  const [bx, by] = proj([0, -NEB_H/2 - .15, 0]), br = Math.max(.5, 5.4 * NEB_PX * (1 - .92 * ef));
  k.save(); k.translate(bx, by); k.scale(1, .2); xGlow(k, 0, 0, br, .45 * nA, isF ? "ice" : "gold"); k.restore();
  if (nt < .48) xGlow(k, cx, NEB_CY, 155, .72 * Math.exp(-5.8 * nt), isF ? "frost" : "lemon");
  if (nt > 2.95 && nt < 4.15) {
    const convA = Math.sin(Math.PI * seg(nt, 2.95, 4.15));
    xGlow(k, TREE_TX, NEB_CY, 108, .28 * convA, isF ? "ice" : "gold");
    xGlow(k, TREE_TX, TREE_TOP, 44, .68 * Math.sin(Math.PI * seg(nt, 3.10, 4.10)), isF ? "frost" : "gold");
  }
  const P = isF ? NEB_FROST : NEB_GOLD, balls = [], pos = [];
  k.save(); k.globalCompositeOperation = "lighter";
  for (let i = 0; i < P.length; i++) {
    const p = P[i], [x, y, z, s] = proj([lerp(p.p[0],p.e[0],ef), lerp(p.p[1],p.e[1],ef), lerp(p.p[2],p.e[2],ef)]), d = clamp(.5 + z / 12);
    if (p.k === 2) { balls.push([x, y, z, s, d, p.col]); continue; }
    if (p.k === 0) pos.push([x, y]);
    const b = p.k === 1 ? .45 + .65 * Math.pow(.5 + .5 * Math.sin(p.i * .28 - TAU * 5 * nt / CYC), 2) : .72 + .36 * Math.sin(TAU * 3 * nt / CYC + p.ph);
    xGlow(k, x, y, (p.k ? 3.6 : 3.1) * p.s * s, b * (.3 + .7 * d) * nA, p.col);
  }
  if (pos.length) {
    k.fillStyle = "#FFFDF5";
    for (let i = 0; i < 28; i++) {
      const q = (nt - (.08 + 1.55 * hash(i + 41000))) / (.45 + .42 * hash(i + 41500)); if (q <= 0 || q >= 1) continue;
      const [sx, sy2] = pos[Math.min(pos.length - 1, (hash(i + 42000) * pos.length) | 0)], r = 2.6 + 2.4 * hash(i + 42500);
      k.globalAlpha = clamp(Math.sin(Math.PI * q) * .92 * nA);
      k.beginPath(); k.moveTo(sx, sy2-r*1.8); k.quadraticCurveTo(sx,sy2,sx+r*1.8,sy2); k.quadraticCurveTo(sx,sy2,sx,sy2+r*1.8); k.quadraticCurveTo(sx,sy2,sx-r*1.8,sy2); k.quadraticCurveTo(sx,sy2,sx,sy2-r*1.8); k.fill();
    }
  }
  k.restore();
  balls.sort((A, B) => A[2] - B[2]);
  for (let i = 0; i < balls.length; i++) { const [x, y, , s, d, col] = balls[i]; xBall(k, x, y, 3.1 * s * (1 + .42 * ef), (.35 + .65 * d) * nA, col); }
  const [tx, ty] = proj([0, NEB_H/2 + .45, 0]);
  xStar(k, tx, ty, 7.5, (1 - ef) * (1 - ef) * (.82 + .18 * Math.sin(TAU * 8 * nt / CYC)) * nA);
}

/* Complete Faithful Storm Progress Bar (#1-270: 「轰隆隆」「砰！」+ Checkmark + 11 Shards + 7 Puffs + Resting Clouds) */
function skBlob(k, cs, lw, P) {
  if (!cs.length) return;
  [[P.ink, lw, 0, 0, 1], [P.shade, 0, 0, 0, 1], [P.fill, 0, -.12, -.14, .86]].forEach(([col, pad, ox, oy, sc]) => {
    k.fillStyle = col;
    for (let i = 0; i < cs.length; i++) { const [x, y, r] = cs[i]; if (r > .6) { k.beginPath(); k.arc(x + r * ox, y + r * oy, r * sc + pad, 0, TAU); k.fill(); } }
  });
}
function skBurst(k, dt, x, y, seed, opt, P) {
  if (dt <= 0 || dt >= opt.life) return;
  const q = dt / opt.life, R2 = rng(seed), spk = opt.spikes || 12, rad = opt.r * easeOut(clamp(q * 2.2)), inn = rad * (.28 + .25 * q);
  k.save(); k.globalAlpha = clamp(1 - Math.pow(q, 1.5)); k.translate(x, y); k.rotate(R2(.4)); k.beginPath();
  for (let i = 0; i < spk * 2; i++) { const a = (i / (spk * 2)) * TAU, rr0 = (i % 2 === 0 ? rad : inn) * (.8 + .35 * hash(seed + i)); i ? k.lineTo(Math.cos(a)*rr0, Math.sin(a)*rr0) : k.moveTo(Math.cos(a)*rr0, Math.sin(a)*rr0); }
  k.closePath(); k.fillStyle = P.accent; k.fill(); k.strokeStyle = P.ink; k.lineWidth = 2.4; k.stroke(); k.restore();
}
function skPuff(k, dt, x, y, seed, opt, P) {
  if (dt <= 0 || dt >= opt.life) return;
  const q = dt / opt.life, R2 = rng(seed), px = x + opt.vx * dt * (1 - .35 * q), py = y + opt.vy * dt * (1 - .35 * q), sc = Math.sin(Math.PI * clamp(q)) * (1 - .25 * q), cs = [];
  for (let i = 0; i < (opt.n || 2); i++) cs.push([px + R2(opt.size * .7), py + R2(opt.size * .5), opt.size * sc * (.65 + .45 * hash(seed + i))]);
  k.save(); k.globalAlpha = clamp((1 - q) * 1.4); skBlob(k, cs, 1.3, P); k.restore();
}
function skLines(k, dt, x, y, opt, P) {
  if (dt <= 0 || dt >= opt.life) return;
  const q = dt / opt.life, len = opt.len * (1 - q * .5), ox = Math.cos(opt.dir) * opt.len * .35 * q, oy = Math.sin(opt.dir) * opt.len * .35 * q;
  k.save(); k.globalAlpha = clamp(1 - q); k.strokeStyle = P.line; k.lineWidth = 1.6; k.lineCap = "round";
  k.beginPath(); k.moveTo(x + ox, y + oy); k.lineTo(x + ox + Math.cos(opt.dir) * len, y + oy + Math.sin(opt.dir) * len); k.stroke(); k.restore();
}
function skTicks(k, dt, x, y, opt, P) {
  if (dt <= 0 || dt >= opt.life) return;
  const q = dt / opt.life;
  k.save(); k.globalAlpha = clamp(1 - q); k.strokeStyle = P.accent; k.lineWidth = 2.2; k.lineCap = "round"; k.beginPath();
  for (let i = 0; i < opt.n; i++) { const a = opt.dir + (i - (opt.n - 1) / 2) * .32, r0 = opt.r + q * 8, r1 = r0 + opt.len * (1 - q * .4); k.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); k.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); }
  k.stroke(); k.restore();
}
function skShards(k, dt, x, y, seed, opt, P) {
  if (dt <= 0 || dt >= opt.life) return;
  const q = dt / opt.life, R2 = rng(seed);
  k.save(); k.globalAlpha = clamp((1 - q) * 1.5);
  for (let i = 0; i < opt.n; i++) {
    const a = (i / opt.n) * TAU + R2(.35), sp = opt.speed * (.45 + .65 * hash(seed + i)), sz = opt.size * (1 - .55 * q);
    k.save(); k.translate(x + Math.cos(a) * sp * dt * (1 - .4 * q), y + Math.sin(a) * sp * dt * (1 - .4 * q) + 45 * dt * dt); k.rotate(a + q * 4);
    k.fillStyle = i % 2 === 0 ? P.accent : P.fill; k.strokeStyle = P.ink; k.lineWidth = 1.4;
    k.beginPath(); k.moveTo(-sz, -sz * .45); k.lineTo(sz, 0); k.lineTo(-sz * .3, sz * .55); k.closePath(); k.fill(); k.stroke(); k.restore();
  }
  k.restore();
}
function skSfx(k, dt, text, x, y, opt, P) {
  if (dt <= 0 || dt >= opt.life) return;
  const q = dt / opt.life, sc = dt < .14 ? easeOut(dt / .14) * (opt.pop || 1.12) : q > .82 ? 1 - (q - .82) / .18 : 1; if (sc <= .02) return;
  const fSize = opt.size || Math.round(opt.width / Math.max(2.2, text.length * 1.1));
  k.save(); k.translate(x + Math.sin(dt * 42) * 1.5, y + Math.cos(dt * 37) * 1.2); k.rotate(opt.rot || 0); k.scale(sc, sc);
  k.font = `900 italic ${fSize}px "Archivo",${SANS}`;
  k.textAlign = "center"; k.textBaseline = "middle"; k.lineJoin = "round"; k.lineWidth = Math.max(4, Math.round(fSize * .16)); k.strokeStyle = P.ink; k.strokeText(text, 0, 0); k.fillStyle = P.sfx; k.fillText(text, 0, 0); k.restore();
}
function renderStorm(k, u, alpha, theme) {
  if (alpha <= .008) return;
  const isF = theme === "frost";
  const P = isF ? { accent:"#38BDF8", sfx:"#A8E4FF", ink:"#07142b", fill:"#EEF9FF", shade:"#A9D6F0", line:"rgba(180,232,255,.75)", bg:"rgba(7,20,43,.88)", rim:"rgba(168,228,255,.55)" }
                : { accent:"#FF4A1C", sfx:"#D8FF3C", ink:"#090A0D", fill:"#FFF7E6", shade:"#D6C6B2", line:"rgba(255,220,165,.75)", bg:"rgba(9,10,13,.88)", rim:"rgba(255,196,80,.55)" };
  const S = STORM_SIM, fi = clamp(u / STORM_HS, 0, S.N - 1), i0 = fi | 0, i1 = Math.min(S.N - 1, i0 + 1), at = n => lerp(S.A[n][i0], S.A[n][i1], fi - i0);
  const p = at("p"), done = S.done && u >= S.done, lead = STORM_L + 4 + (STORM_BW - 8) * p;

  k.save(); k.globalAlpha = clamp(alpha);
  k.drawImage(stormScrim, 0, 0);
  skBurst(k, u - S.done, STORM_R - 74, STORM_CY, 81, { r: 92, spikes: 15, life: .5 }, P);

  k.save(); rr(k, STORM_L, STORM_TOP, STORM_BW, STORM_BH, 19); k.fillStyle = P.bg; k.fill(); k.clip();
  if (p > 0) {
    k.fillStyle = P.accent; k.fillRect(STORM_L, STORM_TOP, STORM_BW * p, STORM_BH);
    k.fillStyle = "rgba(255,255,255,.9)";
    [[22,9],[37,6]].forEach(([hx,hw]) => { if (STORM_BW * p > hx) { k.save(); k.translate(STORM_L + hx, STORM_TOP + 5); k.transform(1,0,-.53,1,0,0); k.fillRect(0,0,hw,11); k.restore(); } });
  }
  k.restore();
  k.strokeStyle = P.ink; k.lineWidth = 4; rr(k, STORM_L, STORM_TOP, STORM_BW, STORM_BH, 19); k.stroke();
  k.strokeStyle = P.rim; k.lineWidth = 1.2; rr(k, STORM_L - 2, STORM_TOP - 2, STORM_BW + 4, STORM_BH + 4, 21); k.stroke();

  const reach = clamp(p * 1.25 + (done ? 1 : 0)), gx1 = lerp(STORM_L + 10, STORM_R - 10, reach);
  if (reach > .02) {
    k.strokeStyle = P.line; k.lineWidth = 1.4; k.beginPath(); k.moveTo(STORM_L + 10, STORM_GY); k.lineTo(gx1, STORM_GY);
    for (let x = STORM_L + 26; x < gx1 - 6; x += 37) { k.moveTo(x, STORM_GY); k.lineTo(x + 3, STORM_GY - 4); k.moveTo(x + 5, STORM_GY); k.lineTo(x + 6.5, STORM_GY - 2.5); }
    k.stroke();
  }
  STORM_PEB.forEach((pu, j) => {
    const R2 = rng(160 + j), s = R2(3.4, 5.6), ph = R2(0, TAU), up = at("l"+j), lv = at("v"+j), px = STORM_L + STORM_BW * pu;
    if (reach < pu - .04 && up < .01) return;
    const py = STORM_GY - s * .7 - up * (7 + s * 1.5) + Math.sin(u * 3 + ph) * 2 * up;
    k.save(); k.translate(px, py); k.rotate(R2(.5) + up * Math.sin(u * 2 + ph) * .5);
    k.fillStyle = P.fill; k.strokeStyle = P.ink; k.lineWidth = 1.2; k.beginPath();
    [[-1,.4],[-.5,-.8],[.5,-1],[1,.1],[.3,.9]].forEach(([a,b], n) => n ? k.lineTo(a*s,b*s) : k.moveTo(a*s,b*s));
    k.closePath(); k.fill(); k.stroke(); k.restore();
    if (up > .15 && up < .9 && lv > .6) {
      k.strokeStyle = P.accent; k.lineWidth = 2.2; k.beginPath();
      [-1.9,-1.57,-1.24].forEach(a => { k.moveTo(px + Math.cos(a)*(s+5), py + Math.sin(a)*(s+5)); k.lineTo(px + Math.cos(a)*(s+11), py + Math.sin(a)*(s+11)); });
      k.stroke();
    }
  });

  // 2 Resting Ground Clouds after completion
  const rs = Math.max(0, at("rs"));
  if (rs > .02) {
    [[STORM_L + 34, -1], [STORM_R - 40, 1]].forEach(([x, d]) => {
      skBlob(k, [[x, STORM_GY - 9*rs, 8*rs], [x + 8*d, STORM_GY - 6*rs, 6*rs], [x - 6*d, STORM_GY - 5*rs, 5.5*rs], [x + 2*d, STORM_GY - 15*rs, 5.5*rs]].map(([a,b,r], n) => [a, b, r * (1 + Math.sin(u * 3 + n) * .06)]), 1.3, P);
    });
  }

  // 12-Lobe Boiling Storm Cloud riding the leading edge
  const SZ = Math.max(0, at("S")), drag = at("drag");
  if (SZ > .6) {
    skBlob(k, STORM_LOBES.map(([lx, ly, lr], n) => {
      const ph = hash(n + 11) * TAU, lw = 1.4 + 1.2 * hash(n + 23), boil = 1 + .16 * Math.sin(u * lw + ph), roll = .82 + .22 * Math.sin(u * 2.6 - n * .9);
      return [lead + 3 + (lx + Math.cos(u * lw * .7 + ph) * .1 - drag * 1.6 * Math.max(0, -ly) * .5) * SZ, STORM_CY - 3 + (ly + Math.sin(u * lw * .7 + ph) * .1) * SZ, lr * SZ * boil * roll];
    }), 1.6, P);
  }

  // Spring Checkmark + 4 Radial Rays + 4-Point Sparkle above bar on completion
  const ck = Math.max(0, at("ck"));
  if (ck > .02) {
    k.save(); k.translate(STORM_BXc + 4, STORM_TOP - 46); k.rotate((1 - ck) * -.5); k.scale(ck, ck);
    k.lineJoin = "miter"; k.lineCap = "butt";
    k.beginPath(); k.moveTo(-38, 4); k.lineTo(-10, 29); k.lineTo(40, -33);
    k.strokeStyle = P.ink; k.lineWidth = 19; k.stroke();
    k.strokeStyle = P.sfx; k.lineWidth = 13; k.stroke();
    k.lineCap = "round"; k.lineWidth = 4.5; k.strokeStyle = P.sfx; k.beginPath();
    [[-2.6,68],[-2.95,70],[-.35,66],[-.1,70]].forEach(([a,d]) => { k.moveTo(Math.cos(a)*d, Math.sin(a)*d*.7); k.lineTo(Math.cos(a)*(d+15), Math.sin(a)*(d+15)*.7); });
    k.stroke();
    const s = 18 * (.9 + .1 * Math.sin(u * 5)), q = s * .14, star = new Path2D(); k.translate(88, 24);
    star.moveTo(0,-s); star.quadraticCurveTo(q,-q,s*.75,0); star.quadraticCurveTo(q,q,0,s); star.quadraticCurveTo(-q,q,-s*.75,0); star.quadraticCurveTo(-q,-q,0,-s);
    k.fillStyle = P.fill; k.fill(star); k.strokeStyle = P.ink; k.lineWidth = 2.6; k.stroke(star);
    k.restore();
  }

  // Trailing Puffs, Speed Lines & Action Ticks
  for (let i = 0; i < S.em.length; i++) {
    const [t0, pp, sd, n] = S.em[i], dt = u - t0; if (dt < 0 || dt > .8) continue;
    const R3 = rng(900 + n), SZ0 = 10 + 25 * Math.sqrt(pp), ld = STORM_L + 4 + (STORM_BW - 8) * pp;
    if (hash(n * 3 + 1) < .5) skPuff(k, dt, ld - SZ0 * R3(.9, 1.6), STORM_TOP - SZ0 * R3(.1, .9), 900 + n, { size: R3(3, 5.5) + pp * 3, n: 2, vx: -R3(40, 90), vy: R3(-12, 4), life: R3(.4, .7) }, P);
    else skLines(k, dt, ld - SZ0 * 1.4, STORM_TOP - SZ0 * R3(.2, 1.3), { dir: Math.PI, len: 30 + sd * 160, life: .3 }, P);
    if (hash(n * 3 + 2) < .16) skTicks(k, dt, ld + SZ0 * 1.1, STORM_TOP - SZ0 * 1.5, { dir: -.7, n: 3, r: 4, len: 8, life: .35 }, P);
  }

  // Onomatopoeia: compact "RUMBLE" (30% -> 100%) & large punchy "BOOM!" (100% + 11 Shards + 7 Puffs)
  skSfx(k, u - S.said, "RUMBLE", STORM_BXc - 30, STORM_TOP - 46, { size: 22, rot: -.09, life: Math.min(2.9, S.done - S.said) }, P);
  skTicks(k, u - S.said, STORM_BXc + 36, STORM_TOP - 62, { dir: -.5, n: 2, r: 4, len: 9, life: .6 }, P);
  skTicks(k, u - S.said, STORM_L + 22, STORM_TOP - 34, { dir: Math.PI + .3, n: 2, r: 4, len: 9, life: .6 }, P);

  const D = S.done;
  skBurst(k, u - D, STORM_R - 60, STORM_CY, 82, { r: 40, spikes: 10, life: .3 }, P);
  skShards(k, u - D, STORM_R - 60, STORM_CY, 83, { n: 11, speed: 270, size: 7, life: .9 }, P);
  for (let n = 0; n < 7; n++) {
    const R4 = rng(90 + n), a = n / 7 * TAU + R4(.5);
    skPuff(k, u - D, STORM_R - 70 + Math.cos(a) * 70, STORM_CY + Math.sin(a) * 34, 90 + n, { size: R4(8, 13), n: 4, vx: Math.cos(a) * 46, vy: Math.sin(a) * 30 - 8, life: R4(.6, 1) }, P);
  }
  skSfx(k, u - D, "BOOM!", STORM_BXc - 8, STORM_TOP - 52, { size: 54, pop: 1.2, rot: -.11, life: 1.05 }, P);
  k.restore();
}

let xmScale = 1, xmOffX = 0, xmOffY = 0;
function sizeXmCanvas() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const r = xmStage.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
  xmCanvas.width = Math.min(1078, Math.round(w * dpr));
  xmCanvas.height = Math.min(416, Math.round(h * dpr));
  xmScale = Math.min(xmCanvas.width / CW, xmCanvas.height / CH);
  xmOffX = (xmCanvas.width - CW * xmScale) * .5;
  xmOffY = (xmCanvas.height - CH * xmScale) * .5;
  syncBottomDecorLayout(w, h);
}

const STAGE_BLESSINGS = [
  "愿冬日星河长明，所愿皆如期而至",
  "雪落成诗，岁岁常欢愉，万事皆胜意",
  "点亮一棵许愿树，收藏一整年的温柔",
  "愿今夜星光璀璨，照亮你来年的梦"
];
let stageBlessIdx = 0, lastWishEcho = "", lastCountdownStr = "";

function syncBottomDecorLayout(sW, sH) {
  if (!xmBottomDecor) return;
  if (!sW || !sH || xmCanvas.width <= 0 || xmCanvas.height <= 0) {
    xmBottomDecor.classList.remove("is-visible", "is-compact");
    return;
  }
  const capLeftCSS = ((xmOffX + CAP_X * xmScale) / xmCanvas.width) * sW;
  const capWidthCSS = ((CAP_W * xmScale) / xmCanvas.width) * sW;
  const capTopCSS = ((xmOffY + CAP_Y * xmScale) / xmCanvas.height) * sH;
  const topSafeCSS = 36;
  const availH = Math.max(0, capTopCSS - topSafeCSS - 8);
  if (availH < 40) {
    xmBottomDecor.classList.remove("is-visible", "is-compact");
    return;
  }
  xmBottomDecor.classList.add("is-visible");
  xmBottomDecor.classList.toggle("is-compact", availH < 68);
  xmBottomDecor.style.left = `${capLeftCSS.toFixed(1)}px`;
  xmBottomDecor.style.width = `${Math.max(200, capWidthCSS + 20).toFixed(1)}px`;
  xmBottomDecor.style.top = `${topSafeCSS.toFixed(1)}px`;
  xmBottomDecor.style.height = `${availH.toFixed(1)}px`;
}

function updateStageCountdown() {
  if (!xmCountdown) return;
  const now = new Date();
  const xmas = new Date(2026, 11, 25, 0, 0, 0);
  const diff = xmas.getTime() - now.getTime();
  let txt = "";
  if (diff <= 0) {
    txt = "2026 圣诞快乐 · MERRY CHRISTMAS";
  } else {
    const totalSec = Math.floor(diff / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const pad = n => String(n).padStart(2, "0");
    txt = `距 2026 圣诞节 · ${d}天 ${pad(h)}:${pad(m)}:${pad(s)}`;
  }
  if (txt !== lastCountdownStr) {
    lastCountdownStr = txt;
    xmCountdown.textContent = txt;
  }
}
updateStageCountdown();
setInterval(updateStageCountdown, 1000);

setInterval(() => {
  if (!xmasOpen || !xmBlessingText || lastWishEcho || !xmBottomDecor || !xmBottomDecor.classList.contains("is-visible")) return;
  stageBlessIdx = (stageBlessIdx + 1) % STAGE_BLESSINGS.length;
  xmBlessingText.classList.add("is-fading");
  setTimeout(() => {
    if (!lastWishEcho && xmBlessingText) {
      xmBlessingText.textContent = STAGE_BLESSINGS[stageBlessIdx];
      xmBlessingText.classList.remove("is-fading");
    }
  }, 420);
}, 5600);

function syncWishUI() {
  const val = xmInput.value.trim(), len = Array.from(xmInput.value).length;
  xmCnt.textContent = `${len}/${MAX_W}`;
  const locked = Boolean(activeWish || nebula || stormState === "holding");
  xmSend.disabled = locked || val.length === 0;
  xmChips.forEach(c => { c.disabled = locked; });
}

function launchWish(raw) {
  const text = Array.from((raw || "").trim()).slice(0, MAX_W).join("");
  if (!text || activeWish || nebula || stormState === "holding") return;
  activeWish = { text, chars: Array.from(text), phase: "typing", elapsed: 0, typedCount: 0 };
  typeSparks = [];
  xmInput.value = "";
  lastWishEcho = text;
  if (xmBlessingText) {
    xmBlessingText.classList.remove("is-fading");
    xmBlessingText.textContent = `✦ 最新心愿 · 「${text}」`;
  }
  syncWishUI();
}

function triggerPixelSwap(ox, oy) {
  const prevMode = treeMode;
  const nextMode = treeMode === "gold" ? "frost" : "gold";
  let frozenFrom = false;
  if (pxSwap && xmCanvas.width > 0 && xmCanvas.height > 0) {
    psFromCtx.setTransform(1, 0, 0, 1, 0, 0);
    psFromCtx.drawImage(xmCanvas, xmOffX, xmOffY, CW * xmScale, CH * xmScale, 0, 0, CW * 2, CH * 2);
    frozenFrom = true;
  }
  treeMode = nextMode;
  const isF = nextMode === "frost";
  xmModal.dataset.theme = nextMode;
  xmStar.textContent = isF ? "❄" : "✦";
  xmBadge.textContent = isF ? "2026 圣诞限定 · 冰霜松针树" : "2026 圣诞限定 · 金色许愿树";
  xmLbl.textContent = isF ? "❄ 写下心愿" : "✦ 写下心愿";
  // Keep tree fully formed during swap so the pixel wave immediately reveals the alternate tree
  xmTime = Math.max(xmTime, 3.2);
  const maxDist = Math.max(
    Math.hypot(ox, oy), Math.hypot(CW - ox, oy),
    Math.hypot(ox, CH - oy), Math.hypot(CW - ox, CH - oy)
  );
  pxSwap = { fromMode: prevMode, toMode: nextMode, ox, oy, t: 0, maxDist, frozenFrom };
  syncWishUI();
}

function renderSceneByMode(k, mode, t, wish, dt, tA, tSc, chg, capA) {
  if (mode === "frost") renderFrost(k, t, wish, dt, tA, tSc, chg, capA);
  else renderGold(k, t, wish, dt, tA, tSc, chg, capA);
}

// Motion Prompt #1-220 · MIT License (c) 2026 sadjjk · https://reactbits.dev/
function renderPixelSwapComposite(k, dt, tA, tSc, chg, capA) {
  pxSwap.t += dt;
  const R = pxSwap.t * PS_V;
  if (!pxSwap.frozenFrom) {
    psFromCtx.setTransform(2, 0, 0, 2, 0, 0);
    psFromCtx.globalAlpha = 1;
    psFromCtx.globalCompositeOperation = "source-over";
    renderSceneByMode(psFromCtx, pxSwap.fromMode, xmTime, activeWish, 0, tA, tSc, chg, capA);
  }
  psToCtx.setTransform(2, 0, 0, 2, 0, 0);
  psToCtx.globalAlpha = 1;
  psToCtx.globalCompositeOperation = "source-over";
  renderSceneByMode(psToCtx, pxSwap.toMode, xmTime, activeWish, dt, tA, tSc, chg, capA);

  // Paint full source frame first, then sweep 15px destination blocks over it (zero seams, 2x faster)
  k.drawImage(psFromC, 0, 0, CW * 2, CH * 2, 0, 0, CW, CH);
  const rows = Math.ceil(CH / PS_C), cols = Math.ceil(CW / PS_C);
  for (let r = 0; r < rows; r++) {
    const y = r * PS_C, sh = Math.min(PS_C, CH - y);
    for (let c = 0; c < cols; c++) {
      const x = c * PS_C, sw = Math.min(PS_C, CW - x);
      const jit = 14 * hash(r * 37 + c * 11 + 5);
      const d = Math.hypot(x + sw * .5 - pxSwap.ox, y + sh * .5 - pxSwap.oy) + jit;
      if (R > d) {
        k.drawImage(psToC, x * 2, y * 2, sw * 2, sh * 2, x, y, sw, sh);
        const fr = R - d;
        if (fr < PS_EDGE) {
          k.fillStyle = `rgba(122,92,255,${(.85 * (1 - fr / PS_EDGE)).toFixed(3)})`;
          k.fillRect(x, y, sw, sh);
        }
      }
    }
  }
  if (R > pxSwap.maxDist + PS_EDGE + 16) pxSwap = null;
}


/* ==================== XMAS MODAL FESTIVE OPENING (EXACT PORT) ==================== */
let xmTreeRising = true;
const xmasIntroCtrl = (() => {
  const giftIntro = $("#xmasIntro"), giftCanvas = $("#xmasIntroCanvas"), gCtx = giftCanvas.getContext("2d");
  let gW = innerWidth, gH = innerHeight, giftDone = true, treeStarted = false;
  const easeIO = t => t < .5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
const makeOrbSprite = (r, g, b, sz = 48) => {
  const c = document.createElement("canvas"); c.width = c.height = sz;
  const x = c.getContext("2d"), h = sz * .5;
  const gr = x.createRadialGradient(h, h, .5, h, h, h);
  gr.addColorStop(0, `rgba(${Math.min(255, r + 95)},${Math.min(255, g + 95)},${Math.min(255, b + 95)},1)`);
  gr.addColorStop(.24, `rgba(${r},${g},${b},.78)`);
  gr.addColorStop(.60, `rgba(${r},${g},${b},.16)`);
  gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, sz, sz);
  return c;
};
const gGoldOrb  = makeOrbSprite(255, 206, 98, 48);
const gWarmOrb  = makeOrbSprite(255, 168, 64, 48);
const gIceOrb   = makeOrbSprite(156, 232, 255, 48);
const gWhiteOrb = makeOrbSprite(255, 252, 242, 48);

// High-DPI Procedural 6-Fold Crystal Snowflake Sprites (4 distinct realistic crystal morphologies!)
function makeSnowflakeSprite(variant, sz = 96) {
  const c = document.createElement("canvas"); c.width = c.height = sz;
  const k = c.getContext("2d"), h = sz * .5, R = sz * .40;
  k.translate(h, h);

  if (variant === 3) {
    // Soft Cinema Depth-of-Field Bokeh Snowflake
    const gr = k.createRadialGradient(0, 0, 1, 0, 0, R * 1.15);
    gr.addColorStop(0, "rgba(255,253,248,.88)");
    gr.addColorStop(.38, "rgba(220,242,255,.52)");
    gr.addColorStop(.72, "rgba(176,222,255,.18)");
    gr.addColorStop(1, "rgba(176,222,255,0)");
    k.fillStyle = gr;
    k.beginPath(); k.arc(0, 0, R * 1.15, 0, TAU); k.fill();
    return c;
  }

  // Soft translucent crystal aura behind the arms
  const aura = k.createRadialGradient(0, 0, 1, 0, 0, R * 1.1);
  aura.addColorStop(0, "rgba(240,250,255,.42)");
  aura.addColorStop(.5, "rgba(170,224,255,.14)");
  aura.addColorStop(1, "rgba(170,224,255,0)");
  k.fillStyle = aura;
  k.beginPath(); k.arc(0, 0, R * 1.1, 0, TAU); k.fill();

  k.lineCap = "round";
  k.lineJoin = "round";

  for (let i = 0; i < 6; i++) {
    k.save();
    k.rotate((i / 6) * TAU);

    if (variant === 0) {
      // Variant 0: Classic Stellar Dendrite (delicate 3-tier feathered crystal arms)
      k.strokeStyle = "rgba(244,252,255,.96)";
      k.lineWidth = sz * .026;
      k.beginPath(); k.moveTo(0, 0); k.lineTo(0, -R); k.stroke();

      // Secondary feathered dendrite branches
      const tiers = [[.28, .22, .020], [.52, .34, .019], [.74, .24, .016], [.88, .12, .013]];
      tiers.forEach(([pos, len, lw]) => {
        const y = -R * pos, bl = R * len;
        k.lineWidth = sz * lw;
        k.strokeStyle = "rgba(222,246,255,.92)";
        k.beginPath();
        k.moveTo(0, y); k.lineTo(-bl * .76, y - bl * .62);
        k.moveTo(0, y); k.lineTo( bl * .76, y - bl * .62);
        k.stroke();
        // Tiny sub-twigs on the widest middle branch
        if (pos === .52) {
          k.lineWidth = sz * .012;
          k.strokeStyle = "rgba(205,240,255,.78)";
          k.beginPath();
          const mx = bl * .42, my = y - bl * .34;
          k.moveTo(-mx, my); k.lineTo(-mx - bl * .22, my + bl * .05);
          k.moveTo(-mx, my); k.lineTo(-mx - bl * .06, my - bl * .22);
          k.moveTo( mx, my); k.lineTo( mx + bl * .22, my + bl * .05);
          k.moveTo( mx, my); k.lineTo( mx + bl * .06, my - bl * .22);
          k.stroke();
        }
      });
      // Diamond crystal tip
      k.fillStyle = "#FFFFFF";
      k.beginPath(); k.arc(0, -R, sz * .020, 0, TAU); k.fill();

    } else if (variant === 1) {
      // Variant 1: Royal Fernlike Star with crystalline diamond facets
      k.strokeStyle = "rgba(248,253,255,.95)";
      k.lineWidth = sz * .024;
      k.beginPath(); k.moveTo(0, 0); k.lineTo(0, -R * .96); k.stroke();

      // Etched diamond lozenge along each arm
      k.strokeStyle = "rgba(200,238,255,.88)";
      k.fillStyle = "rgba(225,246,255,.26)";
      k.lineWidth = sz * .016;
      k.beginPath();
      k.moveTo(0, -R * .34); k.lineTo(R * .14, -R * .52);
      k.lineTo(0, -R * .70); k.lineTo(-R * .14, -R * .52);
      k.closePath(); k.fill(); k.stroke();

      // Delicate fern needles
      [[.26, .16], [.46, .28], [.66, .24], [.82, .15]].forEach(([pos, len]) => {
        const y = -R * pos, bl = R * len;
        k.lineWidth = sz * .015;
        k.strokeStyle = "rgba(232,248,255,.86)";
        k.beginPath();
        k.moveTo(0, y); k.lineTo(-bl * .78, y - bl * .58);
        k.moveTo(0, y); k.lineTo( bl * .78, y - bl * .58);
        k.stroke();
      });

    } else {
      // Variant 2: Hexagonal Jewel Plate Crystal
      k.strokeStyle = "rgba(236,250,255,.92)";
      k.lineWidth = sz * .022;
      k.beginPath(); k.moveTo(0, 0); k.lineTo(0, -R * .88); k.stroke();
      // Broad crystalline plate edge
      k.fillStyle = "rgba(210,240,255,.32)";
      k.strokeStyle = "rgba(240,252,255,.84)";
      k.lineWidth = sz * .015;
      k.beginPath();
      k.moveTo(0, -R * .18); k.lineTo(R * .22, -R * .42);
      k.lineTo(R * .16, -R * .74); k.lineTo(0, -R * .88);
      k.lineTo(-R * .16, -R * .74); k.lineTo(-R * .22, -R * .42);
      k.closePath(); k.fill(); k.stroke();
    }
    k.restore();
  }

  // Crisp inner hexagonal crystal core
  k.fillStyle = "rgba(255,255,255,.78)";
  k.strokeStyle = "rgba(216,244,255,.95)";
  k.lineWidth = sz * .016;
  k.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU - Math.PI / 2;
    const cr = R * (variant === 2 ? .28 : .18);
    i ? k.lineTo(Math.cos(a) * cr, Math.sin(a) * cr) : k.moveTo(Math.cos(a) * cr, Math.sin(a) * cr);
  }
  k.closePath(); k.fill(); k.stroke();
  return c;
}

const gFlakeSprites = [
  makeSnowflakeSprite(0, 96),
  makeSnowflakeSprite(1, 96),
  makeSnowflakeSprite(2, 84),
  makeSnowflakeSprite(3, 72)
];

// Two completely isolated offscreen canvases for Line 1 ("2026") and Line 2 ("Merry Christmas")
let line1Obj = null, line2Obj = null;

function buildHandwritingLine(text, font, fillStops, targetW, padY) {
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  // 先在临时上下文精确测量花体字左右真实墨迹外溢（尤其是 Alex Brush 首字母 M 的左侧拖尾）
  const probe = document.createElement("canvas").getContext("2d");
  probe.font = font;
  probe.textAlign = "center";
  probe.textBaseline = "middle";
  const m0 = probe.measureText(text);
  const leftB = Math.max(m0.width * .5, m0.actualBoundingBoxLeft || 0) + 46;
  const rightB = Math.max(m0.width * .5, m0.actualBoundingBoxRight || 0) + 46;
  const w = Math.max(64, Math.ceil(Math.max(targetW, leftB + rightB + 20)));
  const h = Math.max(64, Math.ceil(padY * 2.15));
  const off = document.createElement("canvas");
  off.width = Math.ceil(w * dpr);
  off.height = Math.ceil(h * dpr);
  const oc = off.getContext("2d");
  oc.setTransform(dpr, 0, 0, dpr, 0, 0);
  oc.font = font;
  oc.textAlign = "center";
  oc.textBaseline = "middle";

  // 让视觉墨迹真实居中于画布内，彻底避免首字母 M 左侧被裁切
  const drawX = w * .5 + (leftB - rightB) * .5;
  const x0 = Math.max(4, drawX - leftB + 8);
  const x1 = Math.min(w - 4, drawX + rightB - 8);
  const cy = h * .5;

  oc.save();
  oc.shadowColor = "rgba(255, 198, 92, .52)";
  oc.shadowBlur = 14;
  const gr = oc.createLinearGradient(x0, cy - padY * .45, x1, cy + padY * .45);
  fillStops.forEach(([stop, col]) => gr.addColorStop(stop, col));
  oc.fillStyle = gr;
  oc.fillText(text, drawX, cy);
  oc.restore();

  const samples = 96;
  const inkY = new Float32Array(samples);
  const inkHas = new Uint8Array(samples);
  try {
    const img = oc.getImageData(0, 0, off.width, off.height).data;
    const ow = off.width, oh = off.height;
    for (let s = 0; s < samples; s++) {
      const lx = lerp(x0, x1, s / (samples - 1));
      const px = clamp(Math.round(lx * dpr), 0, ow - 1);
      let sumY = 0, sumA = 0;
      for (let py = 0; py < oh; py += 2) {
        const a = img[(py * ow + px) * 4 + 3];
        if (a > 28) { sumY += (py / dpr) * a; sumA += a; }
      }
      if (sumA > 0) { inkY[s] = sumY / sumA; inkHas[s] = 1; }
      else { inkY[s] = cy; inkHas[s] = 0; }
    }
    let lastY = cy;
    for (let s = 0; s < samples; s++) { if (inkHas[s]) lastY = inkY[s]; else inkY[s] = lastY; }
    const sm = new Float32Array(samples);
    for (let s = 0; s < samples; s++) {
      const a = inkY[Math.max(0, s - 1)], b = inkY[s], c = inkY[Math.min(samples - 1, s + 1)];
      sm[s] = a * .25 + b * .5 + c * .25;
    }
    inkY.set(sm);
  } catch (_) {
    inkY.fill(cy);
  }

  return { canvas: off, w, h, x0, x1, cy, inkY, samples };
}

function layoutHandwriting() {
  if (gW < 16 || gH < 16) return;
  const minD = Math.min(gW, gH);
  const fs1 = clamp(minD * .125, 38, 68);
  let fs2 = clamp(gW * .132, 36, 90);
  const maxAvailW = Math.min(gW * .94, 860);
  // 针对花体 "Merry Christmas" 自动适配字号，确保 M 左侧飘逸起笔完整留白不溢出视口
  const probe = document.createElement("canvas").getContext("2d");
  if (probe) {
    probe.font = `400 ${fs2.toFixed(1)}px "Alex Brush","Dancing Script","Brush Script MT","Segoe Script",cursive`;
    const pm = probe.measureText("Merry Christmas");
    const needW = Math.max(pm.width, (pm.actualBoundingBoxLeft || 0) + (pm.actualBoundingBoxRight || 0)) + 116;
    if (needW > maxAvailW) {
      fs2 = Math.max(28, fs2 * (maxAvailW / needW));
    }
  }
  const boxW = maxAvailW;

  line1Obj = buildHandwritingLine(
    "2026",
    `700 ${fs1.toFixed(1)}px "Dancing Script","Brush Script MT","Segoe Script",cursive`,
    [[0, "#FFF4CC"], [.5, "#FFD270"], [1, "#FFF0B8"]],
    boxW, fs1 * 1.15
  );
  line2Obj = buildHandwritingLine(
    "Merry Christmas",
    `400 ${fs2.toFixed(1)}px "Alex Brush","Dancing Script","Brush Script MT","Segoe Script",cursive`,
    [[0, "#FFFDF5"], [.48, "#FFE6A8"], [1, "#FFFDF5"]],
    boxW, fs2 * 1.15
  );
}

function getTreeScreenCoords() {
  const cEl = xmCanvas, sEl = xmStage;
  const mob = gW <= 680;
  if (cEl && sEl) {
    const r = sEl.getBoundingClientRect();
    if (r.width > 40 && r.height > 40) {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const cw = CW, ch = CH;
      const tx = TREE_TX, top = TREE_TOP, tb = TREE_TB, rad = 58;
      const bufW = Math.max(1, xmCanvas.width || Math.min(1078, Math.round(r.width * dpr)));
      const bufH = Math.max(1, xmCanvas.height || Math.min(416, Math.round(r.height * dpr)));
      const sc = Math.min(bufW / cw, bufH / ch);
      const offX = (bufW - cw * sc) * .5;
      const offY = (bufH - ch * sc) * .5;
      const toX = lx => r.left + ((offX + lx * sc) / bufW) * r.width;
      const toY = ly => r.top  + ((offY + ly * sc) / bufH) * r.height;
      const topY = toY(top), botY = toY(tb);
      return {
        cx: toX(tx), topY, botY, cy: (topY + botY) * .5,
        rad: (rad * sc / bufW) * r.width
      };
    }
  }
  const topY = mob ? gH * .17 : gH * .20, botY = mob ? gH * .58 : gH * .64;
  return { cx: mob ? gW * .5 : gW * .68, topY, botY, cy: (topY + botY) * .5, rad: mob ? gW * .25 : Math.min(gW * .14, gH * .22) };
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

function drawHandwritingReveal(lineObj, topX, topY, prog, alpha, spawnSparks, tNow) {
  if (!lineObj || prog <= .001 || alpha <= .01) return null;
  const p = clamp(prog);
  const penLocalX = lerp(lineObj.x0, lineObj.x1, p);
  const sIdx = clamp(Math.round(p * (lineObj.samples - 1)), 0, lineObj.samples - 1);
  const penLocalY = lineObj.inkY[sIdx];
  const penScreenX = topX + penLocalX;
  const penScreenY = topY + penLocalY;

  const slant = lineObj.h * .22;
  gCtx.save();
  gCtx.globalAlpha = clamp(alpha);
  if (p < .985) {
    gCtx.beginPath();
    gCtx.moveTo(topX - slant - 48, topY);
    gCtx.lineTo(penScreenX + slant * .55, topY);
    gCtx.lineTo(penScreenX - slant * .45, topY + lineObj.h);
    gCtx.lineTo(topX - slant - 48, topY + lineObj.h);
    gCtx.closePath();
    gCtx.clip();
  }
  gCtx.drawImage(lineObj.canvas, topX, topY, lineObj.w, lineObj.h);
  gCtx.restore();

  if (p > .01 && p < .995) {
    gCtx.save();
    gCtx.globalCompositeOperation = "lighter";
    gCtx.globalAlpha = alpha * .92;
    gCtx.drawImage(gGoldOrb, penScreenX - 24, penScreenY - 24, 48, 48);
    gCtx.drawImage(gWhiteOrb, penScreenX - 11, penScreenY - 11, 22, 22);
    gCtx.restore();
    drawFourPointStar(gCtx, penScreenX, penScreenY, 13 + Math.sin(tNow * 24) * 2.5, tNow * 2.6, alpha * .95);

    if (spawnSparks && giftState.sparks.length < 110) {
      for (let i = 0; i < 2; i++) {
        const a = Math.random() * TAU;
        const sp = 14 + Math.random() * 44;
        giftState.sparks.push({
          x: penScreenX + (Math.random() - .5) * 4,
          y: penScreenY + (Math.random() - .5) * 4,
          vx: Math.cos(a) * sp - 12,
          vy: Math.sin(a) * sp + 10,
          life: .48 + Math.random() * .28,
          maxLife: .76,
          sz: 1.2 + Math.random() * 1.9,
          orb: i === 0 ? gGoldOrb : gWarmOrb
        });
      }
    }
  }
  return { x: penScreenX, y: penScreenY };
}

function finishGiftIntro() {
  if (giftDone) return;
  giftDone = true; giftState.active = false;
  xmModal.classList.remove("pre-xmas-intro");
  giftIntro.classList.add("is-gone");
  gCtx.clearRect(0, 0, gW, gH);
  xmTreeRising = true;
}

// Starry Christmas Eve Village, Moonlit Reindeer Sleigh & Bethlehem Star Opening
// Preserves 3D tumbling crystal snowflakes & authentic cursive handwriting 100%!
function createSnowflakes() {
  const arr = [];
  for (let i = 0; i < 58; i++) {
    const layer = i < 28 ? 0 : i < 48 ? 1 : 2;
    arr.push({
      layer,
      x: hash(i * 19 + 1),
      y: hash(i * 31 + 4),
      sz: layer === 0 ? (7 + hash(i * 13 + 2) * 7)
        : layer === 1 ? (12 + hash(i * 13 + 5) * 13)
        : (24 + hash(i * 13 + 8) * 26),
      vy: layer === 0 ? (.032 + hash(i * 23 + 3) * .032)
        : layer === 1 ? (.056 + hash(i * 23 + 6) * .048)
        : (.088 + hash(i * 23 + 9) * .055),
      driftAmp: layer === 0 ? 10 : layer === 1 ? 20 : 32,
      driftFreq: .52 + hash(i * 37 + 2) * .8,
      rot: hash(i * 41 + 1) * TAU,
      rotSp: (hash(i * 43 + 3) - .5) * (layer === 2 ? .45 : .95),
      tumblePh: hash(i * 47 + 5) * TAU,
      tumbleSp: .85 + hash(i * 53 + 7) * 1.25,
      ph: hash(i * 59 + 2) * TAU,
      alpha: layer === 0 ? (.34 + hash(i * 61) * .28)
           : layer === 1 ? (.58 + hash(i * 61) * .28)
           : (.18 + hash(i * 61) * .18),
      sprite: layer === 2 ? gFlakeSprites[3] : gFlakeSprites[i % 3]
    });
  }
  return arr;
}

const giftState = {
  active: !reduced, t: 0, topperBurst: false,
  stars: Array.from({ length: 76 }, (_, i) => ({
    x: hash(i * 17 + 1), y: hash(i * 31 + 4),
    sz: .7 + hash(i * 13 + 7) * 1.5, ph: hash(i * 23 + 9) * TAU, sp: 1.2 + hash(i * 41 + 2) * 2.8
  })),
  sparks: [],
  sleighWake: [],
  flakes: createSnowflakes()
};

let villageCanvas = null;

function drawPineTreeSil(k, x, baseY, h, col) {
  const w = h * .42;
  k.fillStyle = col;
  for (let tier = 0; tier < 3; tier++) {
    const ty = baseY - h * (.22 + tier * .24);
    const top = baseY - h * (.54 + tier * .23);
    const tw = w * (1 - tier * .22);
    k.beginPath();
    k.moveTo(x, top);
    k.lineTo(x + tw * .5, ty);
    k.lineTo(x - tw * .5, ty);
    k.closePath();
    k.fill();
  }
  k.fillRect(x - w * .06, baseY - h * .24, w * .12, h * .24);
}

function drawCottageSil(k, x, baseY, w, h, hasSteeple) {
  k.fillStyle = "#060D1D";
  k.fillRect(x - w * .5, baseY - h, w, h);
  // Steep snow-capped alpine roof
  k.beginPath();
  k.moveTo(x - w * .6, baseY - h);
  k.lineTo(x, baseY - h * (hasSteeple ? 2.15 : 1.58));
  k.lineTo(x + w * .6, baseY - h);
  k.closePath();
  k.fill();

  // Snow cap along roof ridge
  k.strokeStyle = "rgba(216, 236, 255, .42)";
  k.lineWidth = 1.6;
  k.beginPath();
  k.moveTo(x - w * .58, baseY - h);
  k.lineTo(x, baseY - h * (hasSteeple ? 2.15 : 1.58));
  k.lineTo(x + w * .58, baseY - h);
  k.stroke();

  if (!hasSteeple) {
    // Chimney
    k.fillStyle = "#060D1D";
    k.fillRect(x + w * .18, baseY - h * 1.52, w * .12, h * .38);
  } else {
    // Tiny cross / star finial on steeple
    k.strokeStyle = "rgba(255, 224, 150, .55)";
    k.lineWidth = 1.2;
    const tipY = baseY - h * 2.15;
    k.beginPath();
    k.moveTo(x, tipY); k.lineTo(x, tipY - 7);
    k.moveTo(x - 3, tipY - 4); k.lineTo(x + 3, tipY - 4);
    k.stroke();
  }

  // Warm cozy amber glowing windows
  const cols = hasSteeple ? 1 : 2;
  for (let i = 0; i < cols; i++) {
    const wx = hasSteeple ? x : lerp(x - w * .22, x + w * .22, i);
    const wy = baseY - h * .52;
    const ww = w * .18, wh = h * .28;
    const wg = k.createRadialGradient(wx, wy, 1, wx, wy, ww * 2.4);
    wg.addColorStop(0, "rgba(255, 218, 124, .55)");
    wg.addColorStop(.45, "rgba(255, 184, 76, .16)");
    wg.addColorStop(1, "rgba(255, 184, 76, 0)");
    k.fillStyle = wg;
    k.beginPath(); k.arc(wx, wy, ww * 2.4, 0, TAU); k.fill();

    k.fillStyle = "#FFE29A";
    k.fillRect(wx - ww * .5, wy - wh * .5, ww, wh);
  }
}

// Pre-render the snowy Christmas Eve village & pine ridge horizon for ultra-smooth 60fps
function buildVillageHorizon() {
  if (gW < 16 || gH < 16) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const hH = Math.ceil(gH * .32);
  villageCanvas = document.createElement("canvas");
  villageCanvas.width = Math.ceil(gW * dpr);
  villageCanvas.height = Math.ceil(hH * dpr);
  const vc = villageCanvas.getContext("2d");
  vc.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Far misty alpine ridge
  vc.fillStyle = "#09142B";
  vc.beginPath(); vc.moveTo(0, hH);
  for (let i = 0; i <= 16; i++) {
    const x = (i / 16) * gW;
    const y = hH * .44 - Math.sin(i * .72 + .6) * hH * .14 - Math.cos(i * 1.3) * hH * .07;
    vc.lineTo(x, y);
  }
  vc.lineTo(gW, hH); vc.closePath(); vc.fill();

  // Mid snowy pine forest ridge
  const treeCount = gW <= 680 ? 22 : 38;
  for (let i = 0; i < treeCount; i++) {
    const tx = ((i + .35 + (hash(i * 17) - .5) * .5) / treeCount) * gW;
    const ridgeY = hH * .58 - Math.sin((tx / gW) * Math.PI * 1.4) * hH * .09;
    const th = (24 + hash(i * 29 + 3) * 32) * (gW <= 680 ? .88 : 1.05);
    drawPineTreeSil(vc, tx, ridgeY + 6, th, "#060F22");
  }

  // Cozy warm-lit Christmas cottages & village church steeple nestled in the snow
  const cottages = gW <= 680
    ? [[.22, .68, 28, 18, false], [.48, .66, 22, 22, true], [.76, .70, 32, 20, false]]
    : [[.16, .68, 34, 21, false], [.34, .66, 24, 25, true], [.64, .69, 36, 22, false], [.82, .67, 28, 18, false]];
  cottages.forEach(([fx, fy, cw, ch, st]) => {
    drawCottageSil(vc, gW * fx, hH * fy, cw, ch, st);
  });

  // Foreground snowdrifts with soft moonlit rim highlight
  const sg = vc.createLinearGradient(0, hH * .64, 0, hH);
  sg.addColorStop(0, "#102140");
  sg.addColorStop(.35, "#0A152C");
  sg.addColorStop(1, "#040812");
  vc.fillStyle = sg;
  vc.beginPath(); vc.moveTo(0, hH);
  vc.lineTo(0, hH * .72);
  vc.bezierCurveTo(gW * .28, hH * .60, gW * .62, hH * .80, gW, hH * .66);
  vc.lineTo(gW, hH); vc.closePath(); vc.fill();

  vc.strokeStyle = "rgba(196, 226, 255, .28)";
  vc.lineWidth = 1.4;
  vc.beginPath();
  vc.moveTo(0, hH * .72);
  vc.bezierCurveTo(gW * .28, hH * .60, gW * .62, hH * .80, gW, hH * .66);
  vc.stroke();

  // Foreground crisp dark evergreen silhouettes framing left & right edges
  const fgTrees = gW <= 680
    ? [[.06, .88, 52], [.13, .92, 36], [.88, .90, 42], [.95, .86, 56]]
    : [[.04, .88, 64], [.10, .92, 44], [.90, .90, 48], [.96, .86, 68]];
  fgTrees.forEach(([fx, fy, fh]) => drawPineTreeSil(vc, gW * fx, hH * fy, fh, "#040814"));
}

// Festive Warm-Lit Storybook Reindeer, Crimson-Gold Victorian Sleigh & 2-Bone Analytical IK Santa Toss
function drawTaperedLimb(k, a, b, c, d, wA, wB, wC, fillCol) {
  const perp = (p1, p2, w) => {
    const dx = p2[0] - p1[0], dy = p2[1] - p1[1], l = Math.hypot(dx, dy) || 1;
    return [-dy / l * w, dx / l * w];
  };
  const p1 = perp(a, b, wA), p2 = perp(a, c, wB), p3 = perp(b, d, wC), p4 = perp(c, d, wC * .55);
  k.fillStyle = fillCol;
  k.beginPath();
  k.moveTo(a[0] + p1[0], a[1] + p1[1]);
  k.quadraticCurveTo(b[0] + p2[0], b[1] + p2[1], c[0] + p3[0], c[1] + p3[1]);
  k.lineTo(d[0] + p4[0] * .6, d[1] + p4[1] * .6);
  k.lineTo(d[0] - p4[0] * 1.1, d[1] - p4[1] * 1.1);
  k.lineTo(c[0] - p3[0] * .85, c[1] - p3[1] * .85);
  k.quadraticCurveTo(b[0] - p2[0] * .85, b[1] - p2[1] * .85, a[0] - p1[0] * 1.1, a[1] - p1[1] * 1.1);
  k.closePath();
  k.fill();
}

function drawArticulatedReindeer(k, x, y, sc, phase, isLead, alpha) {
  const pitch = Math.sin(phase) * .07;
  const bob = Math.sin(phase - .45) * 2.0;
  k.save();
  k.translate(x, y + bob * sc);
  k.rotate(pitch);
  k.scale(sc, sc);

  const solveFront = (ph) => {
    const s = Math.sin(ph), c = Math.cos(ph);
    const a1 = .36 + s * .52;
    const a2 = a1 - (.28 + Math.max(0, -c) * .68);
    const a3 = a2 - (.10 + Math.max(0, -c) * .25);
    const hip = [5.4, 1.0];
    const knee = [hip[0] + Math.sin(a1) * 5.2, hip[1] + Math.cos(a1) * 5.2];
    const ank  = [knee[0] + Math.sin(a2) * 4.6, knee[1] + Math.cos(a2) * 4.6];
    const hoof = [ank[0] + Math.sin(a3) * 1.9, ank[1] + Math.cos(a3) * 1.9];
    return [hip, knee, ank, hoof];
  };
  const solveHind = (ph) => {
    const s = Math.sin(ph), c = Math.cos(ph);
    const a1 = -.42 + s * .44;
    const a2 = a1 - .38 + Math.max(0, c) * .28;
    const a3 = a2 + .42 + Math.max(0, -s) * .22;
    const hip = [-5.8, .4];
    const knee = [hip[0] + Math.sin(a1) * 5.0, hip[1] + Math.cos(a1) * 5.0];
    const ank  = [knee[0] + Math.sin(a2) * 4.8, knee[1] + Math.cos(a2) * 4.8];
    const hoof = [ank[0] + Math.sin(a3) * 1.9, ank[1] + Math.cos(a3) * 1.9];
    return [hip, knee, ank, hoof];
  };

  // Far-side legs (warm shaded chestnut)
  const [fh0, fh1, fh2, fh3] = solveHind(phase + .42);
  drawTaperedLimb(k, fh0, fh1, fh2, fh3, 1.8, .95, .52, "#6E3F20");
  const [ff0, ff1, ff2, ff3] = solveFront(phase + 3.45);
  drawTaperedLimb(k, ff0, ff1, ff2, ff3, 1.55, .82, .48, "#6E3F20");

  // Graceful golden-tan caribou antlers
  k.strokeStyle = "#E8C692";
  k.lineWidth = 1.15;
  k.lineCap = "round";
  k.beginPath();
  k.moveTo(8.9, -10.4); k.bezierCurveTo(8.0, -13.6, 6.2, -15.6, 3.8, -16.8);
  k.moveTo(8.5, -11.8); k.quadraticCurveTo(10.6, -12.6, 11.6, -13.8);
  k.moveTo(7.2, -14.0); k.quadraticCurveTo(8.8, -15.4, 9.4, -17.0);
  k.moveTo(5.8, -15.6); k.quadraticCurveTo(6.6, -17.0, 6.4, -18.0);
  k.stroke();

  // Warm chestnut reindeer body with subtle top-lit shading gradient
  const furG = k.createLinearGradient(0, -11, 0, 3);
  furG.addColorStop(0, "#B87748");
  furG.addColorStop(.55, "#9C5F34");
  furG.addColorStop(1, "#7B4724");
  k.fillStyle = furG;
  k.beginPath();
  k.moveTo(-7.2, -1.0);
  k.bezierCurveTo(-9.0, -2.4, -9.6, -3.8, -8.0, -3.2);
  k.bezierCurveTo(-7.0, -2.8, -6.2, -2.4, -5.0, -2.3);
  k.bezierCurveTo(-1.8, -1.9,  1.8, -2.1,  4.6, -3.2);
  k.bezierCurveTo( 6.5, -5.4,  7.4, -8.4,  8.4, -9.8);
  k.bezierCurveTo( 7.9, -11.2, 8.8, -12.0, 9.3, -10.8);
  k.bezierCurveTo( 9.8, -10.4, 10.2, -10.0, 10.5, -9.8);
  k.bezierCurveTo(12.0, -9.5, 13.4, -8.7, 13.3, -7.8);
  k.bezierCurveTo(12.9, -7.1, 11.4, -7.0,  9.9, -7.2);
  k.bezierCurveTo( 9.3, -4.8,  8.2, -1.4,  6.5,  1.6);
  k.bezierCurveTo( 3.8,  2.9, -1.4,  2.4, -4.8,  1.9);
  k.bezierCurveTo(-7.2,  1.4, -7.8,  0.0, -7.2, -1.0);
  k.closePath();
  k.fill();

  // Soft cream-tan chest & belly highlight
  k.fillStyle = "rgba(235, 202, 160, .72)";
  k.beginPath();
  k.moveTo(-4.5, 1.5); k.quadraticCurveTo(.8, 2.3, 6.0, 1.2);
  k.lineTo(7.4, -1.6); k.quadraticCurveTo(5.0, .2, -3.2, .4);
  k.closePath(); k.fill();

  // Festive Christmas Crimson & Gold Saddle Blanket!
  k.fillStyle = "#CC242C";
  k.strokeStyle = "#FFD670";
  k.lineWidth = .95;
  k.beginPath();
  k.moveTo(-3.6, -2.1); k.lineTo(2.6, -2.6); k.lineTo(3.2, .8); k.lineTo(-3.2, .9);
  k.closePath();
  k.fill(); k.stroke();

  // Near-side tapered legs (warm chestnut)
  const [nh0, nh1, nh2, nh3] = solveHind(phase);
  drawTaperedLimb(k, nh0, nh1, nh2, nh3, 1.9, 1.0, .55, "#945930");
  const [nf0, nf1, nf2, nf3] = solveFront(phase + 3.0);
  drawTaperedLimb(k, nf0, nf1, nf2, nf3, 1.65, .88, .50, "#945930");

  // Festive Red & Gold Jingle-Bell Collar!
  k.strokeStyle = "#D82830";
  k.lineWidth = 2.4;
  k.lineCap = "round";
  k.beginPath(); k.moveTo(5.2, -3.2); k.lineTo(8.2, -1.0); k.stroke();
  k.fillStyle = "#FFE07A";
  [.22, .52, .82].forEach(f => {
    k.beginPath(); k.arc(lerp(5.2, 8.2, f), lerp(-3.2, -1.0, f), .85, 0, TAU); k.fill();
  });

  // Glowing ruby Rudolph nose on the lead reindeer!
  if (isLead) {
    k.save();
    k.globalCompositeOperation = "lighter";
    k.globalAlpha = clamp(alpha) * .92;
    const ng = k.createRadialGradient(13.4, -8.2, .3, 13.4, -8.2, 5.4);
    ng.addColorStop(0, "rgba(255, 136, 116, 1)");
    ng.addColorStop(.45, "rgba(255, 72, 64, .65)");
    ng.addColorStop(1, "rgba(255, 72, 64, 0)");
    k.fillStyle = ng;
    k.beginPath(); k.arc(13.4, -8.2, 5.4, 0, TAU); k.fill();
    k.restore();
    k.fillStyle = "#FF4E42";
    k.beginPath(); k.arc(13.4, -8.2, 1.35, 0, TAU); k.fill();
  }
  k.restore();
}

// 2-Bone Analytical Inverse Kinematics (IK) Santa Toss Solver (canvas Y-down: -Y is UP!)
// Prescribes a silky wide overhead rainbow hand arc and solves exact elbow position automatically!
function getSantaArmPose(p) {
  const shX = -7.0, shY = -13.4, L1 = 6.2, L2 = 6.0;
  const u = clamp(p);
  let tx, ty, lean;
  if (u <= .34) {
    // Smooth wide lift off reins (2.2, -10.5) -> sweeping back-up behind/above hat (-8.5, -20.2)
    const q = easeIO(u / .34), m = 1 - q;
    const cx = -9.8, cy = -12.8; // curves gracefully outside without crossing face
    tx = m * m * 2.2 + 2 * m * q * cx + q * q * (-8.5);
    ty = m * m * (-10.5) + 2 * m * q * cy + q * q * (-20.2);
    lean = lerp(0, -0.09, q); // subtle back-lean anticipation
  } else if (u <= .68) {
    // Wide overhead rainbow throwing arc (-8.5, -20.2) -> peak (2.5, -24.5) -> follow-through (4.6, -9.5)
    const q = easeIO((u - .34) / .34), m = 1 - q;
    const cx = 2.5, cy = -24.5;
    tx = m * m * (-8.5) + 2 * m * q * cx + q * q * 4.6;
    ty = m * m * (-20.2) + 2 * m * q * cy + q * q * (-9.5);
    lean = lerp(-0.09, 0.11, q); // forward torso follow-through
  } else {
    // Relaxed effortless settle back onto the golden reins
    const q = easeIO((u - .68) / .32);
    tx = lerp(4.6, 2.2, q);
    ty = lerp(-9.5, -10.5, q);
    lean = lerp(0.11, 0, q);
  }

  // Exact 2-bone analytical IK (bendDir = +1 bends elbow naturally downward in canvas Y-down coords!)
  const dx = tx - shX, dy = ty - shY;
  const rawD = Math.hypot(dx, dy) || 1;
  const d = clamp(rawD, Math.abs(L1 - L2) + .08, L1 + L2 - .08);
  const baseA = Math.atan2(dy, dx);
  const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const elAng = baseA + Math.acos(cosA); // +acos bends elbow downward naturally!
  const ex = shX + Math.cos(elAng) * L1;
  const ey = shY + Math.sin(elAng) * L1;
  const hx = shX + (dx / rawD) * d;
  const hy = shY + (dy / rawD) * d;
  const wx = lerp(ex, hx, .80), wy = lerp(ey, hy, .80);
  return { shX, shY, ex, ey, wx, wy, hx, hy, lean };
}

function drawSantaSleighAndReindeer(k, x, y, angle, scale, t, alpha, throwState = null) {
  if (alpha <= .01) return;
  k.save();
  k.translate(x, y);
  k.rotate(angle);
  k.scale(scale, scale);
  k.globalAlpha = clamp(alpha);

  // Soft warm golden magic aura beneath the sleigh
  k.save();
  k.globalCompositeOperation = "lighter";
  k.globalAlpha = clamp(alpha) * .45;
  k.drawImage(gGoldOrb, -40, -28, 80, 56);
  k.restore();

  // 1. Brushed Gold Victorian Sleigh Runners
  k.strokeStyle = "#FFD670";
  k.lineWidth = 1.6;
  k.lineCap = "round";
  k.beginPath();
  k.moveTo(-30, 6.5);
  k.quadraticCurveTo(-24, 9.6, -12, 9.6);
  k.lineTo(10, 9.2);
  k.bezierCurveTo(21, 9.0, 25, 3.0, 21, -.2);
  k.bezierCurveTo(18.5, -2.0, 16.0, .2, 17.8, 1.8);
  k.stroke();
  k.lineWidth = 1.2;
  k.beginPath();
  k.moveTo(-17, 9.5); k.lineTo(-16, 4.0);
  k.moveTo(6, 9.2);   k.lineTo(7, 3.8);
  k.stroke();

  // Warm burlap toy sack + festive green/gold wrapped present peeking out!
  k.fillStyle = "#9A6536";
  k.strokeStyle = "#C99158";
  k.lineWidth = .75;
  k.beginPath();
  k.moveTo(-24, -5.8);
  k.bezierCurveTo(-26, -13.5, -21, -18.0, -16.2, -16.5);
  k.bezierCurveTo(-13.2, -15.5, -12.4, -10.5, -13.8, -5.8);
  k.closePath();
  k.fill(); k.stroke();

  k.fillStyle = "#228B54";
  k.strokeStyle = "#FFD670";
  k.lineWidth = .85;
  k.fillRect(-22.2, -20.0, 5.2, 4.8);
  k.strokeRect(-22.2, -20.0, 5.2, 4.8);

  // Festive Crimson Lacquer Sleigh Hull with Gold Filigree Rim
  const hullG = k.createLinearGradient(0, -13, 0, 5);
  hullG.addColorStop(0, "#D42630");
  hullG.addColorStop(.65, "#AD1822");
  hullG.addColorStop(1, "#7E1018");
  k.fillStyle = hullG;
  k.strokeStyle = "#FFD670";
  k.lineWidth = 1.25;
  k.beginPath();
  k.moveTo(-26, 4.2);
  k.bezierCurveTo(-31, -4.0, -28, -12.5, -20, -13.5);
  k.quadraticCurveTo(-15.5, -13.8, -13.5, -6.5);
  k.lineTo(5.5, -6.2);
  k.bezierCurveTo(12, -11.2, 17.5, -10.5, 18.2, -4.6);
  k.bezierCurveTo(17.0, 2.5, 11.5, 5.2, -26, 4.2);
  k.closePath();
  k.fill(); k.stroke();

  // 2. Festive Red-Suit Santa Claus with Coordinated Lean & 2-Bone IK Throwing Arm!
  const pose = getSantaArmPose(throwState && throwState.active ? throwState.p : 0);
  k.save();
  k.translate(-6.0, -5.0);
  k.rotate(pose.lean);
  k.translate(6.0, 5.0);

  // Plush crimson Santa coat body
  const coatG = k.createLinearGradient(-12, -16, -2, -5);
  coatG.addColorStop(0, "#E22E36");
  coatG.addColorStop(1, "#A81820");
  k.fillStyle = coatG;
  k.beginPath();
  k.moveTo(-12.2, -5.2);
  k.bezierCurveTo(-13.8, -10.5, -12.2, -14.5, -8.8, -15.8);
  k.bezierCurveTo(-5.5, -16.0, -3.5, -14.2, -2.4, -10.5);
  k.bezierCurveTo(-1.8, -7.8, -2.4, -5.6, -3.8, -5.0);
  k.closePath();
  k.fill();

  // Black leather belt + gleaming gold buckle
  k.strokeStyle = "#1A1E28";
  k.lineWidth = 2.0;
  k.beginPath(); k.moveTo(-11.8, -7.4); k.lineTo(-2.6, -7.2); k.stroke();
  k.strokeStyle = "#FFD670";
  k.lineWidth = 1.1;
  k.strokeRect(-6.4, -8.2, 2.3, 1.9);

  // Warm rosy face
  k.fillStyle = "#F6C29E";
  k.beginPath(); k.arc(-5.2, -16.4, 2.6, 0, TAU); k.fill();

  // Fluffy snow-white beard
  k.fillStyle = "#FFF9F0";
  k.beginPath();
  k.moveTo(-6.6, -15.6);
  k.bezierCurveTo(-4.2, -16.0, -1.8, -14.6, -1.8, -11.4);
  k.bezierCurveTo(-3.2, -10.0, -6.2, -10.8, -6.6, -15.6);
  k.closePath();
  k.fill();

  // Festive crimson drooping Santa hat + fluffy white fur brim & pom-pom
  k.fillStyle = "#D9262E";
  k.beginPath();
  k.moveTo(-9.0, -17.2);
  k.bezierCurveTo(-9.8, -21.2, -13.2, -22.8, -16.2, -20.2);
  k.bezierCurveTo(-13.5, -19.8, -10.8, -18.8, -8.4, -17.8);
  k.bezierCurveTo(-7.0, -20.2, -4.4, -19.8, -3.4, -17.6);
  k.closePath();
  k.fill();
  k.strokeStyle = "#FFF9F0";
  k.lineWidth = 2.1;
  k.lineCap = "round";
  k.beginPath(); k.moveTo(-9.2, -17.3); k.lineTo(-3.4, -17.5); k.stroke();
  k.fillStyle = "#FFF9F0";
  k.beginPath(); k.arc(-16.5, -20.0, 1.45, 0, TAU); k.fill();

  // Smooth 2-Bone IK Plush Crimson Sleeve (natural curved arm, white fur cuff & mitten!)
  const { shX, shY, ex, ey, wx, wy, hx, hy } = pose;
  k.lineCap = "round";
  // Soft shaded underside
  k.strokeStyle = "#9C161E";
  k.lineWidth = 3.8;
  k.beginPath(); k.moveTo(shX, shY + .5); k.quadraticCurveTo(ex, ey + .5, wx, wy + .5); k.stroke();
  // Bright festive red coat sleeve
  k.strokeStyle = "#DF2B34";
  k.lineWidth = 3.3;
  k.beginPath(); k.moveTo(shX, shY); k.quadraticCurveTo(ex, ey, wx, wy); k.stroke();
  // Fluffy white fur wrist cuff
  k.fillStyle = "#FFF9F0";
  k.beginPath(); k.arc(wx, wy, 1.75, 0, TAU); k.fill();
  // Warm gloved mitten
  k.fillStyle = "#22283A";
  k.strokeStyle = "#FFD670";
  k.lineWidth = .7;
  k.beginPath(); k.arc(hx, hy, 1.55, 0, TAU); k.fill(); k.stroke();

  // Radiant pulsing wishing star held clearly in Santa's hand during lift & overhead wind-up!
  if (throwState && throwState.holdingStar) {
    const starIn = clamp(throwState.p / .18);
    const pulse = (.88 + .12 * Math.sin(t * 16)) * starIn;
    k.save();
    k.globalCompositeOperation = "lighter";
    k.globalAlpha = starIn;
    k.drawImage(gGoldOrb, hx - 15 * pulse, hy - 15 * pulse, 30 * pulse, 30 * pulse);
    k.drawImage(gWhiteOrb, hx - 7 * pulse, hy - 7 * pulse, 14 * pulse, 14 * pulse);
    k.restore();
    drawFourPointStar(k, hx, hy, 9.0 * pulse, t * 3.8, starIn);
  }
  k.restore();

  // Warm glowing bow lantern
  k.save();
  k.globalCompositeOperation = "lighter";
  k.drawImage(gGoldOrb, 12, -13, 15, 15);
  k.restore();

  // 3. Draped catenary golden reins connecting sleigh front to all 4 reindeer
  k.strokeStyle = "rgba(255, 224, 146, .68)";
  k.lineWidth = .8;
  k.beginPath();
  k.moveTo(2, -9.8);
  k.quadraticCurveTo(18, -2.5, 34, -5.8);
  k.quadraticCurveTo(54, -3.2, 76, -8.2);
  k.quadraticCurveTo(92, -5.8, 108, -10.2);
  k.stroke();

  // 4. Four staggered festive galloping reindeer
  const basePh = t * 12.5;
  drawArticulatedReindeer(k, 32, -2.5, .86, basePh + 0.0, false, alpha);
  drawArticulatedReindeer(k, 54, -4.5, .92, basePh + 1.3, false, alpha);
  drawArticulatedReindeer(k, 78, -6.0, .96, basePh + 2.6, false, alpha);
  drawArticulatedReindeer(k, 102, -7.8, 1.02, basePh + 3.9, true,  alpha);

  k.restore();
}

let cachedTreeCoords = null;
function sizeGiftCanvas() {
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  gW = Math.max(1, innerWidth || document.documentElement.clientWidth || 390);
  gH = Math.max(1, innerHeight || document.documentElement.clientHeight || 720);
  giftCanvas.width = Math.max(1, Math.round(gW * dpr));
  giftCanvas.height = Math.max(1, Math.round(gH * dpr));
  gCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cachedTreeCoords = getTreeScreenCoords();
  layoutHandwriting();
  buildVillageHorizon();
}
sizeGiftCanvas();
let fontsSettled = false;
const onFontsReady = () => {
  fontsSettled = true;
  if (giftState.active) layoutHandwriting();
};
if (document.fonts && document.fonts.load) {
  Promise.all([
    document.fonts.load('700 48px "Dancing Script"'),
    document.fonts.load('400 56px "Alex Brush"')
  ]).then(onFontsReady, onFontsReady);
  document.fonts.ready.then(onFontsReady);
  setTimeout(() => { fontsSettled = true; }, 1100);
} else if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(onFontsReady);
  setTimeout(() => { fontsSettled = true; }, 1100);
} else {
  fontsSettled = true;
}

function draw3DSnowflakes(t, W, H, globalFade) {
  if (globalFade <= .01) return;
  gCtx.save();
  gCtx.globalCompositeOperation = "lighter";
  for (let i = 0; i < giftState.flakes.length; i++) {
    const f = giftState.flakes[i];
    const sy = ((f.y + t * f.vy) % 1.16 - .08) * H;
    const sx = (f.x * W + Math.sin(t * f.driftFreq + f.ph) * f.driftAmp + W) % W;
    const tumble = f.layer === 2 ? 1 : (.52 + .48 * Math.cos(t * f.tumbleSp + f.tumblePh));
    const glint = f.layer === 1 ? (.72 + .28 * Math.pow(Math.max(0, Math.cos(t * f.tumbleSp + f.tumblePh)), 4)) : 1;
    gCtx.save();
    gCtx.globalAlpha = f.alpha * glint * globalFade;
    gCtx.translate(sx, sy);
    gCtx.rotate(f.rot + t * f.rotSp);
    gCtx.scale(1, tumble);
    gCtx.drawImage(f.sprite, -f.sz * .5, -f.sz * .5, f.sz, f.sz);
    gCtx.restore();
  }
  gCtx.restore();
}

function stepGiftIntro(dt) {
  if (!giftState.active) return;
  if (innerWidth > 16 && innerHeight > 16 && (Math.abs(innerWidth - gW) > 2 || Math.abs(innerHeight - gH) > 2)) {
    sizeGiftCanvas();
  }
  if (fontsSettled) giftState.t += dt;
  const t = giftState.t, W = gW, H = gH, cx = W * .5, cy = H * .42;
  const tree = cachedTreeCoords || (cachedTreeCoords = getTreeScreenCoords());

  // FINAL POLISHED OPTION C — Sleigh enters right after "2026", slower majestic glide, clear 2-segment Santa toss,
  // and butter-smooth star-landing -> rising 3D Christmas Tree bridge!
  // 0.08–0.72s: Cursive "2026" written in Dancing Script
  // 0.75–3.05s: Refined 4-reindeer sleigh glides majestically across the moonlit sky (slower 2.30s cruise!)
  // 0.78–1.72s: Cursive "Merry Christmas" written in Alex Brush while sleigh approaches center sky
  // 1.52–2.28s: Santa lifts crimson-sleeved arm holding glowing star (1.52–1.94s) -> throws it at t = 1.94s!
  // 1.94–2.98s: Tossed star arcs smoothly from Santa's exact hand -> exact tree base (tree.cx, tree.botY)
  // 2.90s:      Tree engine gently ignites (xmTime = 0.24) right as star approaches touchdown (0.08s overlap!)
  // 2.98–4.05s: Star softly absorbs into golden ground ripples + rising golden energy whisper lifting the 3D tree!
  const p1 = easeIO(seg(t, .08, .72));
  const p2 = easeIO(seg(t, .78, 1.72));
  const sleighP = seg(t, .75, 3.05);
  const throwAnimP = seg(t, 1.32, 2.56); // C2-smooth 1.24s unhurried gesture, exact release at p=0.50 (t=1.94s)
  const tRelease = 1.94;
  const tLand = 2.98;
  const dropP = seg(t, tRelease, tLand);
  const bgFade = clamp(1 - easeIO(seg(t, 2.15, 3.04)));
  const impactP = seg(t, tLand, 4.02);
  const riseBridgeP = seg(t, tLand, 3.88);
  const endP = seg(t, 3.95, 4.45);

  // Start tree 0.08s before touchdown at xmTime=0.24 so bottom embers begin warming the exact instant the star lands!
  if (t >= tLand - .08 && !treeStarted) { treeStarted = true; xmTreeRising = true; xmTime = 0.24; }
  // 提前柔和淡入底部许愿栏并在 4.45s 释放全屏开场画布，避免树体升起结束时发生重排卡顿
  if (t >= 3.55 && xmModal.classList.contains("pre-xmas-intro")) xmModal.classList.remove("pre-xmas-intro");
  if (endP >= 1) { finishGiftIntro(); return; }

  gCtx.clearRect(0, 0, W, H);

  // 1. Deep Christmas Eve Starry Sky, Glowing Full Moon & Snowy Pine-Village Horizon
  if (bgFade > .008) {
    gCtx.save();
    gCtx.globalAlpha = bgFade;

    const sky = gCtx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#040917");
    sky.addColorStop(.55, "#0A1834");
    sky.addColorStop(1, "#0E2042");
    gCtx.fillStyle = sky;
    gCtx.fillRect(0, 0, W, H);

    gCtx.fillStyle = "#FFF8E8";
    for (let i = 0; i < giftState.stars.length; i++) {
      const st = giftState.stars[i];
      const tw = .22 + .78 * (.5 + .5 * Math.sin(t * st.sp + st.ph));
      gCtx.globalAlpha = tw * .76 * bgFade;
      gCtx.fillRect(st.x * W, st.y * H * .78, st.sz, st.sz);
    }

    const mx = W <= 680 ? W * .78 : W * .76;
    const my = H * .17;
    const mr = Math.min(W, H) * .068;
    const moonHalo = gCtx.createRadialGradient(mx, my, mr * .4, mx, my, mr * 4.4);
    moonHalo.addColorStop(0, "rgba(255, 246, 218, .38)");
    moonHalo.addColorStop(.35, "rgba(186, 218, 255, .14)");
    moonHalo.addColorStop(1, "rgba(120, 170, 235, 0)");
    gCtx.globalAlpha = bgFade;
    gCtx.fillStyle = moonHalo;
    gCtx.beginPath(); gCtx.arc(mx, my, mr * 4.4, 0, TAU); gCtx.fill();

    const moonDisc = gCtx.createRadialGradient(mx - mr * .2, my - mr * .2, 1, mx, my, mr);
    moonDisc.addColorStop(0, "#FFFDF6");
    moonDisc.addColorStop(.82, "#FFEFC8");
    moonDisc.addColorStop(1, "rgba(255, 234, 182, 0)");
    gCtx.fillStyle = moonDisc;
    gCtx.beginPath(); gCtx.arc(mx, my, mr, 0, TAU); gCtx.fill();

    if (villageCanvas) {
      const hH = Math.ceil(H * .32);
      const sinkY = (1 - bgFade) * (hH * .24);
      gCtx.globalAlpha = bgFade;
      gCtx.drawImage(villageCanvas, 0, H - hH + sinkY, W, hH);
    }
    gCtx.restore();
  }

  // 2. Majestic Slower 4-Reindeer Sleigh Arcing Across the Moonlit Sky (enters right after "2026"!)
  const getArcPt = (u) => ({
    x: lerp(-W * .18, W * 1.18, u),
    y: lerp(H * .56, H * .14, u) - Math.sin(u * Math.PI) * (H * .24)
  });

  const uRel = (tRelease - .75) / (3.05 - .75); // ~0.513
  const scSleigh = W <= 680 ? .84 : 1.06;       // slightly larger so Santa's throwing arm reads super clearly!
  const getSantaReleaseHand = () => {
    const pt = getArcPt(uRel), ptN = getArcPt(uRel + .018);
    const ang = Math.atan2(ptN.y - pt.y, ptN.x - pt.x);
    const pose = getSantaArmPose(.50);
    // Apply Santa's torso lean around pivot (-6.5, -5.5), then sleigh rotation & scale
    const dx = pose.hx + 6.0, dy = pose.hy + 5.0;
    const cl = Math.cos(pose.lean), sl = Math.sin(pose.lean);
    const lx = -6.0 + (dx * cl - dy * sl);
    const ly = -5.0 + (dx * sl + dy * cl);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    return {
      x: pt.x + (lx * ca - ly * sa) * scSleigh,
      y: pt.y + (lx * sa + ly * ca) * scSleigh
    };
  };

  if (sleighP > 0) {
    const wakeAlpha = clamp(1 - easeIO(seg(t, 2.55, 3.25)));
    if (wakeAlpha > .01) {
      const steps = 80, maxI = Math.floor(sleighP * steps);
      gCtx.save(); gCtx.globalCompositeOperation = "lighter"; gCtx.lineCap = "round";
      for (let i = 1; i <= maxI; i++) {
        const u0 = (i - 1) / steps, u1 = i / steps;
        const a = getArcPt(u0), b = getArcPt(u1);
        const tail = clamp(1 - (sleighP - u1) * 1.65);
        if (tail <= .02) continue;
        gCtx.strokeStyle = `rgba(255, 214, 118, ${(tail * .40 * wakeAlpha).toFixed(3)})`;
        gCtx.lineWidth = 3.0 * tail;
        gCtx.beginPath(); gCtx.moveTo(a.x, a.y); gCtx.lineTo(b.x, b.y); gCtx.stroke();
      }
      gCtx.restore();
    }
    if (sleighP < 1) {
      const pt = getArcPt(sleighP), ptNext = getArcPt(Math.min(1, sleighP + .018));
      const ang = Math.atan2(ptNext.y - pt.y, ptNext.x - pt.x);
      const throwState = throwAnimP > 0 && throwAnimP < 1
        ? { active: true, p: throwAnimP, holdingStar: t < tRelease }
        : null;
      const exitFade = clamp(1 - seg(sleighP, .86, 1));
      drawSantaSleighAndReindeer(gCtx, pt.x, pt.y, ang, scSleigh, t, exitFade, throwState);
      if (giftState.sparks.length < 150 && Math.random() < .65) {
        giftState.sparks.push({
          x: pt.x - Math.cos(ang) * 22, y: pt.y - Math.sin(ang) * 22,
          vx: (Math.random() - .5) * 20, vy: 10 + Math.random() * 20,
          life: .68 + Math.random() * .35, maxLife: 1.03,
          sz: 1.2 + Math.random() * 1.9, orb: gGoldOrb
        });
      }
    }
  }

  // 3. Cursive Sparkler Handwriting ("2026" & "Merry Christmas", 2 isolated canvases)
  const textFade = clamp(1 - seg(t, 1.88, 2.48));
  const textDrift = easeIO(seg(t, 1.84, 2.48)) * 18;
  if (textFade > .01 && line1Obj && line2Obj) {
    drawHandwritingReveal(line1Obj, cx - line1Obj.w * .5, cy - line1Obj.h * .72 - textDrift, p1, textFade, t < .74, t);
    if (p2 > 0) drawHandwritingReveal(line2Obj, cx - line2Obj.w * .5, cy - line2Obj.h * .12 - textDrift, p2, textFade, t >= .78 && t < 1.74, t);
  }

  // 4. Parabolic Toss of the Glowing Wishing Star from Santa's Exact Hand -> Exact Tree Base!
  if (dropP > 0 && impactP < .22) {
    const hand = getSantaReleaseHand();
    const peakX = lerp(hand.x, tree.cx, .42) + (W <= 680 ? 28 : 44);
    const peakY = hand.y - (W <= 680 ? 36 : 48);
    const starAt = (u) => {
      const q = Math.pow(clamp(u), 1.10), m = 1 - q;
      return {
        x: m * m * hand.x + 2 * m * q * peakX + q * q * tree.cx,
        y: m * m * hand.y + 2 * m * q * peakY + q * q * tree.botY
      };
    };
    const hp = starAt(Math.min(1, dropP));
    // Softly absorb the star into the ground flash over 0.22s instead of vanishing abruptly!
    const absorbFade = clamp(1 - impactP / .22);
    const squashY = impactP > 0 ? lerp(1, .35, impactP / .22) : 1;

    gCtx.save();
    gCtx.globalCompositeOperation = "lighter";
    if (dropP < 1) {
      for (let j = 16; j >= 1; j--) {
        const tu = dropP - j * .015;
        if (tu <= 0) continue;
        const tp = starAt(tu);
        const f = 1 - j / 17;
        const r = 1.8 + f * 6.8;
        gCtx.globalAlpha = f * f * .62 * absorbFade;
        gCtx.drawImage(gGoldOrb, tp.x - r, tp.y - r, r * 2, r * 2);
      }
    }
    gCtx.translate(hp.x, hp.y);
    gCtx.scale(1 + (1 - squashY) * .7, squashY);
    gCtx.globalAlpha = .96 * absorbFade;
    gCtx.drawImage(gGoldOrb, -26, -26, 52, 52);
    gCtx.drawImage(gWhiteOrb, -12, -12, 24, 24);
    gCtx.restore();
    if (dropP < 1) {
      drawFourPointStar(gCtx, hp.x, hp.y, lerp(10, 17, dropP), t * 5.8, .98);
      if (Math.random() < .65 && giftState.sparks.length < 170) {
        giftState.sparks.push({
          x: hp.x + (Math.random() - .5) * 4, y: hp.y + (Math.random() - .5) * 4,
          vx: (Math.random() - .5) * 18, vy: -8 - Math.random() * 16,
          life: .48 + Math.random() * .32, maxLife: .80,
          sz: 1.2 + Math.random() * 1.8, orb: Math.random() < .4 ? gWhiteOrb : gGoldOrb
        });
      }
    }
  }

  // 5. Silky Star-Landing Ripple + Rising Golden Vortex Whisper Bridging Directly into the 3D Tree Spirals!
  if (impactP > 0 && impactP < 1) {
    if (!giftState.topperBurst) {
      giftState.topperBurst = true;
      for (let i = 0; i < 42; i++) {
        const a = -Math.PI * .5 + (Math.random() - .5) * 1.9;
        const sp = 36 + Math.random() * 120;
        giftState.sparks.push({
          x: tree.cx + (Math.random() - .5) * 20,
          y: tree.botY,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 28,
          life: .68 + Math.random() * .44, maxLife: 1.12,
          sz: 1.4 + Math.random() * 2.4,
          orb: i % 3 === 0 ? gWhiteOrb : gGoldOrb
        });
      }
    }
    // Smooth bell-shaped rise & fade so the ground glow swells gently instead of popping!
    const swell = Math.sin(clamp(impactP / .25) * (Math.PI * .5));
    const iFade = swell * Math.pow(1 - impactP, 1.35);
    const ringRx = 14 + easeOut(impactP) * (tree.rad * 1.50);
    const ringRy = ringRx * .28;

    gCtx.save();
    gCtx.globalCompositeOperation = "lighter";
    const flashR = 30 + Math.sin(clamp(impactP * 1.8) * Math.PI) * 58;
    gCtx.globalAlpha = iFade * .88;
    gCtx.drawImage(gGoldOrb, tree.cx - flashR, tree.botY - flashR * .62, flashR * 2, flashR * 1.24);
    gCtx.drawImage(gWhiteOrb, tree.cx - flashR * .42, tree.botY - flashR * .28, flashR * .84, flashR * .56);
    gCtx.strokeStyle = `rgba(255, 224, 138, ${(iFade * .82).toFixed(3)})`;
    gCtx.lineWidth = 2.2 * iFade + .4;
    gCtx.beginPath(); gCtx.ellipse(tree.cx, tree.botY, ringRx, ringRy, 0, 0, TAU); gCtx.stroke();
    const ring2Rx = 8 + easeOut(clamp(impactP * 1.15)) * (tree.rad * .92);
    gCtx.strokeStyle = `rgba(255, 250, 226, ${(iFade * .52).toFixed(3)})`;
    gCtx.lineWidth = 1.1 * iFade + .3;
    gCtx.beginPath(); gCtx.ellipse(tree.cx, tree.botY, ring2Rx, ring2Rx * .28, 0, 0, TAU); gCtx.stroke();

    // Rising golden spiral energy whisper climbing up the tree cone in lockstep with renderGold!
    if (riseBridgeP > 0 && riseBridgeP < 1) {
      const bFade = Math.sin(riseBridgeP * Math.PI) * .72;
      const climbH = easeOut(riseBridgeP) * (tree.botY - tree.topY) * .68;
      for (let i = 0; i < 24; i++) {
        const f = i / 23;
        const y = tree.botY - f * climbH;
        const hNorm = clamp((tree.botY - y) / Math.max(1, tree.botY - tree.topY));
        const rCone = tree.rad * (1 - hNorm) * .92;
        const ang = f * TAU * 1.65 + t * 2.4;
        const px = tree.cx + Math.cos(ang) * rCone;
        const py = y + Math.sin(ang) * rCone * .18;
        const sz = (1.6 + (1 - f) * 2.4) * (1 - riseBridgeP * .35);
        gCtx.globalAlpha = bFade * (1 - f * .35) * (.55 + .45 * Math.sin(ang));
        gCtx.drawImage(i % 3 === 0 ? gWhiteOrb : gGoldOrb, px - sz * 2.2, py - sz * 2.2, sz * 4.4, sz * 4.4);
      }
    }
    gCtx.restore();
  }

  // 6. Preserved 3-Layer Depth-of-Field 3D Tumbling Crystal Snowflakes
  const snowFade = clamp(1 - easeIO(endP));
  draw3DSnowflakes(t, W, H, snowFade);

  // 7. Floating golden sparkler & sleigh-bell embers
  if (giftState.sparks.length) {
    gCtx.save();
    gCtx.globalCompositeOperation = "lighter";
    for (let i = giftState.sparks.length - 1; i >= 0; i--) {
      const sp = giftState.sparks[i];
      sp.x += sp.vx * dt; sp.y += sp.vy * dt;
      sp.vx *= .97; sp.vy += 30 * dt;
      sp.life -= dt;
      if (sp.life <= 0) { giftState.sparks.splice(i, 1); continue; }
      const q = clamp(sp.life / (sp.maxLife || .75));
      const r = sp.sz * (.5 + .6 * q);
      gCtx.globalAlpha = q * .9;
      gCtx.drawImage(sp.orb, sp.x - r * 2.2, sp.y - r * 2.2, r * 4.4, r * 4.4);
    }
    gCtx.restore();
  }
}


  function start() {
    if (reduced) {
      giftDone = true; giftState.active = false; treeStarted = true; xmTreeRising = true;
      xmModal.classList.remove("pre-xmas-intro");
      giftIntro.classList.add("is-gone");
      return;
    }
    giftDone = false;
    treeStarted = false;
    xmTreeRising = false;
    giftState.active = true;
    giftState.t = 0;
    giftState.topperBurst = false;
    giftState.sparks.length = 0;
    giftState.flakes = createSnowflakes();
    xmModal.classList.add("pre-xmas-intro");
    giftIntro.classList.remove("is-gone");
    sizeGiftCanvas();
    if (document.fonts && document.fonts.load && !fontsSettled) {
      Promise.all([
        document.fonts.load('700 48px "Dancing Script"'),
        document.fonts.load('400 56px "Alex Brush"')
      ]).then(onFontsReady, onFontsReady);
    }
  }
  function stop() {
    giftDone = true;
    giftState.active = false;
    giftState.sparks.length = 0;
    xmModal.classList.remove("pre-xmas-intro");
    giftIntro.classList.add("is-gone");
    gCtx.clearRect(0, 0, gW, gH);
  }
  function resize() { if (giftState.active) sizeGiftCanvas(); }
  return { start, stop, step: stepGiftIntro, resize, isActive: () => giftState.active };
})();

function xmLoop(now) {
  if (!xmasOpen) { xmRaf = 0; return; }
  try {
    const dt = clamp((now - xmLast) / 1000, 0, .05);
    xmLast = now;
    if (xmasIntroCtrl.isActive()) xmasIntroCtrl.step(dt);
    if (xmTreeRising) xmTime += dt;

    if (activeWish) {
      activeWish.elapsed += dt;
      if (activeWish.phase === "typing") {
        if (activeWish.elapsed >= activeWish.chars.length * .075) {
          activeWish.phase = "pause"; activeWish.elapsed = 0;
        }
      } else if (activeWish.phase === "pause") {
        if (activeWish.elapsed >= .34) {
          activeWish.phase = "flying"; activeWish.elapsed = 0;
        }
      } else if (activeWish.phase === "flying" && activeWish.elapsed >= 2.85) {
        activeWish = null; syncWishUI();
      }
    }

  let chg = 0;
  const doneT = STORM_SIM.done || 3.23;
  if (stormState === "holding") {
    stormU += dt * 1.22;
    stormAlpha = Math.min(1, stormAlpha + dt * 5.2);
    const fi = clamp(stormU / STORM_HS, 0, STORM_SIM.N - 1), curP = STORM_SIM.A.p[fi | 0];
    if (curP > .8) chg = clamp((curP - .8) / .2);
    if (stormU >= doneT) {
      stormState = "exploding";
      nebula = { t: 0, theme: treeMode };
      activeWish = null;
      syncWishUI();
    }
  } else if (stormState === "canceling") {
    stormAlpha = Math.max(0, stormAlpha - dt / .25);
    if (stormAlpha <= 0) { stormState = "idle"; stormU = 0; syncWishUI(); }
  } else if (stormState === "exploding") {
    stormU += dt;
    const post = stormU - doneT;
    stormAlpha = clamp(1 - ease(seg(post, .42, .90)));
    if (post >= .90) { stormState = "idle"; stormAlpha = 0; stormU = 0; }
  }

  if (nebula) {
    nebula.t += dt;
    if (nebula.t >= NEB_TOTAL) { nebula = null; syncWishUI(); }
  }

  // Zero-Pause 3-Phase Nebula Choreography: glides smoothly from TREE_TX(392) to true center X=270 and back!
  let tA = 1, tSc = 1, capA = 1, nA = 0, nebCX = TREE_TX, ef = 0;
  if (nebula) {
    const nt = nebula.t;
    if (nt < 1.15) {
      const pA = seg(nt, 0, 1.15);
      ef = easeOut(pA);
      nebCX = lerp(TREE_TX, 270, smoother(pA));
    } else if (nt < 2.15) {
      ef = 1; nebCX = 270;
    } else {
      const pC = seg(nt, 2.15, 3.75);
      ef = 1 - smoother(pC);
      nebCX = lerp(270, TREE_TX, smoother(pC));
    }
    if (nt < .28) {
      const d = seg(nt, 0, .28);
      tA = 1 - smoother(d); tSc = 1 + .05 * smoother(d); nA = smoother(seg(nt, 0, .18));
    } else if (nt < 2.95) {
      tA = 0; nA = 1;
    } else {
      tA = smoother(seg(nt, 2.95, 3.85));
      tSc = lerp(.965, 1, smoother(seg(nt, 2.95, 3.95)));
      nA = 1 - smoother(seg(nt, 3.35, 4.25));
    }
    capA = (1 - smoother(seg(nt, 0, .28))) + smoother(seg(nt, 3.45, 4.20));
  }

  xctx.setTransform(1, 0, 0, 1, 0, 0);
  xctx.fillStyle = treeMode === "frost" ? "#02040a" : "#050B18";
  xctx.fillRect(0, 0, xmCanvas.width, xmCanvas.height);
  xctx.setTransform(xmScale, 0, 0, xmScale, xmOffX, xmOffY);

  if (!xmTreeRising) {
    if (goldSkyImg) { xctx.drawImage(goldSkyImg, 0, 0); renderTreeBackdrop(xctx, 0, false, .55); }
  } else if (pxSwap) {
    renderPixelSwapComposite(xctx, dt, tA, tSc, chg, capA);
  } else {
    renderSceneByMode(xctx, treeMode, xmTime, activeWish, dt, tA, tSc, chg, capA);
  }

  if (nebula && nA > .004) renderNebula(xctx, nebula.t, nebula.theme, nebCX, ef, nA);
  if (stormAlpha > .008) renderStorm(xctx, stormU, stormAlpha, treeMode);
  if (xmBottomDecor) xmBottomDecor.classList.toggle("is-dimmed", Boolean(nebula || stormAlpha > .04));

  // Unified HUD Text for BOTH Gold & Frost Modes
  let hud = "";
  if (stormState === "holding") {
    const fi = clamp(stormU / STORM_HS, 0, STORM_SIM.N - 1);
    hud = `STORM CHARGING · ${Math.round(STORM_SIM.A.p[fi | 0] * 100)}%`;
  } else if (nebula) {
    hud = nebula.t < 2.15 ? "NEBULA BURST · 星云绽放" : "NEBULA REFORM · 重组中";
  } else if (pxSwap) {
    hud = pxSwap.toMode === "frost" ? "PIXEL SWAP → 冰霜松针" : "PIXEL SWAP → 金色许愿";
  } else if (activeWish) {
    if (activeWish.phase === "typing" || activeWish.phase === "pause") hud = "TYPING WISH · 书写心愿";
    else if (activeWish.elapsed < 1.25) hud = `WISH FLIGHT · ${activeWish.elapsed.toFixed(2)}s`;
    else hud = "HEART FIREWORKS · 绽放";
  } else if (xmTime < 3.0) {
    hud = `TREE RISING · ${xmTime.toFixed(2)}s`;
  } else {
    hud = "TREE READY · 等待输入心愿";
  }
  if (hud !== lastHudStr) { lastHudStr = hud; xmHud.textContent = hud; }
  } catch (err) {
    console.error("[Xmas Render Error]", err);
  }

  xmRaf = requestAnimationFrame(xmLoop);
}

function openXmas() {
  if (xmasOpen) return;
  xmasOpen = true;
  
  prewarmXmas();
  treeMode = "gold";
  xmModal.dataset.theme = "gold";
  xmStar.textContent = "✦";
  xmBadge.textContent = "2026 圣诞限定 · 金色许愿树";
  xmLbl.textContent = "✦ 写下心愿";
  body.classList.add("xmas-active");
  xmModal.classList.add("is-open");
  xmTime = 0; activeWish = null; typeSparks = []; nebula = null;
  stormState = "idle"; stormU = 0; stormAlpha = 0; pxSwap = null; pressInfo = null; clearTimeout(holdTimer); lastHudStr = "";
  sizeXmCanvas();
  xmasIntroCtrl.start();
  syncWishUI();
  xmLast = performance.now();
  xmRaf = requestAnimationFrame(xmLoop);
}

function closeXmas() {
  if (!xmasOpen) return;
  xmasOpen = false;
  xmasIntroCtrl.stop();
  clearTimeout(holdTimer); pressInfo = null; pxSwap = null;
  if (xmRaf) { cancelAnimationFrame(xmRaf); xmRaf = 0; }
  xmModal.classList.remove("is-open");
  body.classList.remove("xmas-active");
  body.style.overflow = "";
  
}

xmReplay.addEventListener("click", () => {
  xmTime = 0; activeWish = null; typeSparks = []; nebula = null;
  stormState = "idle"; stormU = 0; stormAlpha = 0; pxSwap = null; clearTimeout(holdTimer); pressInfo = null; syncWishUI();
});
xmClose.addEventListener("click", () => { closeXmas(); if (opts.onClose) opts.onClose(); });
xmInput.addEventListener("input", syncWishUI);
xmInput.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); launchWish(xmInput.value); }
});
xmSend.addEventListener("click", () => launchWish(xmInput.value));
xmChips.forEach(c => c.addEventListener("click", () => launchWish(c.dataset.wish)));

// Gesture split: Click (<210ms) = Pixel Swap from click point; Long-press (>=210ms) = Storm Bar -> Nebula Burst
xmStage.addEventListener("pointerdown", e => {
  if (nebula || activeWish || xmasIntroCtrl.isActive()) return;
  const rect = xmStage.getBoundingClientRect();
  const dprX = xmCanvas.width / Math.max(1, rect.width), dprY = xmCanvas.height / Math.max(1, rect.height);
  const lx = ((e.clientX - rect.left) * dprX - xmOffX) / Math.max(.01, xmScale);
  const ly = ((e.clientY - rect.top) * dprY - xmOffY) / Math.max(.01, xmScale);
  if (lx >= CAP_X - 4 && lx <= CAP_X + CAP_W + 4 && ly >= CAP_Y - 4 && ly <= CAP_Y + CAP_H + 4) {
    xmInput.focus();
    return;
  }
  e.preventDefault();
  clearTimeout(holdTimer);
  const cx = clamp(lx, 0, CW), cy = clamp(ly, 0, CH);
  pressInfo = { id: e.pointerId, lx: cx, ly: cy, triggeredHold: false };
  try { xmStage.setPointerCapture(e.pointerId); } catch {}
  holdTimer = setTimeout(() => {
    if (!pressInfo || nebula || activeWish) return;
    pressInfo.triggeredHold = true;
    stormState = "holding";
    stormU = .60;
    stormAlpha = .14;
    syncWishUI();
  }, HOLD_MS);
});

const releaseStage = () => {
  clearTimeout(holdTimer);
  if (pressInfo) {
    const info = pressInfo;
    pressInfo = null;
    if (!info.triggeredHold && !nebula && !activeWish) {
      triggerPixelSwap(info.lx, info.ly);
    } else if (stormState === "holding") {
      stormState = "canceling";
    }
  } else if (stormState === "holding") {
    stormState = "canceling";
  }
};
xmStage.addEventListener("pointerup", releaseStage);
xmStage.addEventListener("pointercancel", releaseStage);
addEventListener("resize", () => { if (xmasOpen) { sizeXmCanvas(); xmasIntroCtrl.resize(); } });

  const onKeyDown = (e) => {
    if (e.key === 'Escape' && xmasOpen) {
      closeXmas();
      if (opts.onClose) opts.onClose();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  return {
    open: openXmas,
    close: closeXmas,
    destroy() {
      closeXmas();
      window.removeEventListener('keydown', onKeyDown);
    }
  };
}
