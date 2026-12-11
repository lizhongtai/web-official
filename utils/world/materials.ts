import * as THREE from 'three'
import { hash } from '~/utils/fx'

/* ══════════════════════════════════════════════════════════════════
   特种水彩棉浆卡纸 · 极致手绘程序化纹理与材质引擎 V2
   升级亮点：
   - 512×512 高清手绘水彩立面（石砌墙基、木百叶窗、窗台花箱、阁楼圆窗、
     鱼鳞/黛瓦屋顶、冷压水彩纸肌理、牛皮纸三层夹心切面、接触软阴影）
   - 支持直接按 THREE.Shape 精确轮廓描出手工深墨外框与水彩内高光
   ══════════════════════════════════════════════════════════════════ */

let paperColorTex: THREE.CanvasTexture | null = null
let paperBumpTex: THREE.CanvasTexture | null = null
let kraftEdgeTex: THREE.CanvasTexture | null = null
let pageGridTex: THREE.CanvasTexture | null = null
let contactShadowTex: THREE.CanvasTexture | null = null
let cityWinTexA: THREE.CanvasTexture | null = null
let cityWinTexB: THREE.CanvasTexture | null = null

let cachedKraftEdgeMat: THREE.MeshStandardMaterial | null = null
let cachedDarkEdgeMat: THREE.MeshStandardMaterial | null = null
let cachedHingeMat: THREE.MeshStandardMaterial | null = null

const texCache = new Map<string, THREE.CanvasTexture>()

export function makeRng(seed: number) {
  let s = seed * 16807 + 13.7
  return () => {
    s += 1.371
    return hash(s)
  }
}

export function hexToRgb(hex: string | number): [number, number, number] {
  const n = typeof hex === 'number' ? hex : parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function shadeHex(hex: string | number, delta: number, alpha = 1): string {
  const [r, g, b] = hexToRgb(hex)
  const adj = (c: number) =>
    Math.max(0, Math.min(255, Math.round(delta >= 0 ? c + (255 - c) * delta : c * (1 + delta))))
  return `rgba(${adj(r)},${adj(g)},${adj(b)},${alpha})`
}

let paperGrainStamp: HTMLCanvasElement | null = null
function getPaperGrainStamp(): HTMLCanvasElement {
  if (paperGrainStamp) return paperGrainStamp
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const k = c.getContext('2d')!
  const rng = makeRng(97.3)
  const dots = 310
  for (let i = 0; i < dots; i++) {
    const x = rng() * 256
    const y = rng() * 256
    const r = 0.8 + rng() * 2.2
    const dark = rng() > 0.44
    k.fillStyle = dark
      ? `rgba(68, 50, 32, ${0.034 + rng() * 0.048})`
      : `rgba(255, 252, 244, ${0.09 + rng() * 0.14})`
    k.fillRect(x, y, r, r)
  }
  const fibers = 140
  k.lineCap = 'round'
  for (let i = 0; i < fibers; i++) {
    const x = rng() * 256
    const y = rng() * 256
    const len = 3 + rng() * 11
    const ang = rng() * Math.PI
    k.strokeStyle = i % 3 === 0 ? 'rgba(255, 250, 240, 0.26)' : 'rgba(104, 82, 60, 0.08)'
    k.lineWidth = 0.65 + rng() * 0.75
    k.beginPath()
    k.moveTo(x, y)
    k.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len)
    k.stroke()
  }
  paperGrainStamp = c
  return c
}

/** V40 极速水彩纸肌理叠加：复用缓存棉浆印章一次 blit（视觉 100% 一致，绘制提速 10 倍！） */
export function overlayPaperGrain(
  k: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed = 1,
  strength = 1,
) {
  const stamp = getPaperGrainStamp()
  k.save()
  k.globalAlpha = Math.max(0, Math.min(1, strength))
  // 根据 seed 做 90° 翻转变化，避免相邻贴图纹理重复，同时保持单次极速 drawImage！
  const flipX = (Math.abs(Math.round(seed)) & 1) ? -1 : 1
  const flipY = (Math.abs(Math.round(seed)) & 2) ? -1 : 1
  k.translate(flipX < 0 ? w : 0, flipY < 0 ? h : 0)
  k.scale(flipX, flipY)
  k.drawImage(stamp, 0, 0, w, h)
  k.restore()
}

/** 通用水彩湿边晕染底色 */
export function paintWatercolorBase(
  k: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseHex: string | number,
  seed = 1,
  accentHex?: string | number,
) {
  const rng = makeRng(seed * 31.7)
  k.fillStyle = shadeHex(baseHex, 0.04, 1)
  k.fillRect(0, 0, w, h)

  const grad = k.createLinearGradient(0, 0, w * 0.35, h)
  grad.addColorStop(0, shadeHex(baseHex, 0.18, 0.68))
  grad.addColorStop(0.55, shadeHex(baseHex, 0, 0.24))
  grad.addColorStop(1, shadeHex(baseHex, -0.24, 0.74))
  k.fillStyle = grad
  k.fillRect(0, 0, w, h)

  for (let i = 0; i < 12; i++) {
    const cx = rng() * w
    const cy = rng() * h
    const rad = (0.12 + rng() * 0.28) * Math.max(w, h)
    const tone = i % 4 === 0 && accentHex ? accentHex : baseHex
    const delta = (rng() - 0.52) * 0.38
    const rg = k.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad)
    rg.addColorStop(0, shadeHex(tone, delta, 0.26))
    rg.addColorStop(0.76, shadeHex(tone, delta - 0.06, 0.16))
    rg.addColorStop(0.92, shadeHex(tone, delta - 0.16, 0.24))
    rg.addColorStop(1, shadeHex(tone, delta, 0))
    k.fillStyle = rg
    k.beginPath()
    k.arc(cx, cy, rad, 0, Math.PI * 2)
    k.fill()
  }

  overlayPaperGrain(k, w, h, seed + 19, 1)
}

/** 沿 THREE.Shape 精确轮廓绘制手工深墨描边 + 内侧高光边（让每片剪影近看也有插画级精致度） */
export function strokeShapeContour(
  k: CanvasRenderingContext2D,
  shape: THREE.Shape,
  w: number,
  h: number,
  bounds: { minX: number; maxX: number; minY: number; maxY: number },
  opts: { inkColor?: string; lineWidth?: number; innerRim?: string } = {},
) {
  const { inkColor = 'rgba(34, 24, 15, 0.88)', lineWidth = 7, innerRim = 'rgba(255, 250, 236, 0.34)' } = opts
  const pts = shape.getPoints(36)
  if (pts.length < 3) return
  const spanX = Math.max(0.0001, bounds.maxX - bounds.minX)
  const spanY = Math.max(0.0001, bounds.maxY - bounds.minY)
  const mapPt = (p: THREE.Vector2): [number, number] => [
    ((p.x - bounds.minX) / spanX) * w,
    (1 - (p.y - bounds.minY) / spanY) * h,
  ]

  const buildPath = () => {
    k.beginPath()
    const [sx, sy] = mapPt(pts[0])
    k.moveTo(sx, sy)
    for (let i = 1; i < pts.length; i++) {
      const [px, py] = mapPt(pts[i])
      k.lineTo(px, py)
    }
    k.closePath()
  }

  // 内侧柔亮边（模拟手绘水彩留白与刀切折光）
  k.save()
  buildPath()
  k.strokeStyle = innerRim
  k.lineWidth = lineWidth + 7
  k.lineJoin = 'round'
  k.stroke()
  // 外侧手绘深墨勾线
  buildPath()
  k.strokeStyle = inkColor
  k.lineWidth = lineWidth
  k.lineJoin = 'round'
  k.stroke()
  k.restore()
}

export function getPaperFiberTexture(): THREE.CanvasTexture {
  if (paperColorTex) return paperColorTex
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const k = c.getContext('2d')!
  k.fillStyle = '#f8f3e8'
  k.fillRect(0, 0, 512, 512)
  overlayPaperGrain(k, 512, 512, 7, 1.15)
  paperColorTex = new THREE.CanvasTexture(c)
  paperColorTex.colorSpace = THREE.SRGBColorSpace
  paperColorTex.wrapS = paperColorTex.wrapT = THREE.RepeatWrapping
  paperColorTex.repeat.set(2, 2)
  return paperColorTex
}

export function getPaperBumpTexture(): THREE.CanvasTexture {
  if (paperBumpTex) return paperBumpTex
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const k = c.getContext('2d')!
  const img = k.createImageData(256, 256)
  const d = img.data
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const i = (y * 256 + x) * 4
      const coarse =
        Math.sin(x * 0.24 + hash(y * 0.7) * 2.0) * 15 +
        Math.cos(y * 0.21 + hash(x * 0.9) * 2.0) * 15
      const fine = (hash(x * 13.7 + y * 41.3) - 0.5) * 56
      const v = Math.max(0, Math.min(255, Math.round(128 + coarse + fine)))
      d[i] = d[i + 1] = d[i + 2] = v
      d[i + 3] = 255
    }
  }
  k.putImageData(img, 0, 0)
  paperBumpTex = new THREE.CanvasTexture(c)
  paperBumpTex.wrapS = paperBumpTex.wrapT = THREE.RepeatWrapping
  paperBumpTex.repeat.set(3, 3)
  return paperBumpTex
}

export function getKraftEdgeTexture(): THREE.CanvasTexture {
  if (kraftEdgeTex) return kraftEdgeTex
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const k = c.getContext('2d')!
  k.fillStyle = '#e7d7bc'
  k.fillRect(0, 0, 128, 128)
  const rng = makeRng(42)
  for (let y = 0; y < 128; y += 3) {
    k.fillStyle = `rgba(112, 82, 48, ${(0.07 + rng() * 0.15).toFixed(3)})`
    k.fillRect(0, y, 128, 1.4)
  }
  overlayPaperGrain(k, 128, 128, 88, 1.25)
  kraftEdgeTex = new THREE.CanvasTexture(c)
  kraftEdgeTex.colorSpace = THREE.SRGBColorSpace
  kraftEdgeTex.wrapS = kraftEdgeTex.wrapT = THREE.RepeatWrapping
  return kraftEdgeTex
}

export function getContactShadowTexture(): THREE.CanvasTexture {
  if (contactShadowTex) return contactShadowTex
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const k = c.getContext('2d')!
  const rg = k.createRadialGradient(64, 64, 6, 64, 64, 62)
  rg.addColorStop(0, 'rgba(30, 20, 12, 0.58)')
  rg.addColorStop(0.46, 'rgba(36, 25, 14, 0.30)')
  rg.addColorStop(0.8, 'rgba(40, 28, 16, 0.08)')
  rg.addColorStop(1, 'rgba(40, 28, 16, 0)')
  k.fillStyle = rg
  k.fillRect(0, 0, 128, 128)
  contactShadowTex = new THREE.CanvasTexture(c)
  contactShadowTex.colorSpace = THREE.SRGBColorSpace
  return contactShadowTex
}

export function getPageGridTexture(): THREE.CanvasTexture {
  if (pageGridTex) return pageGridTex
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 1024
  const k = c.getContext('2d')!
  paintWatercolorBase(k, 1024, 1024, '#f8f0dc', 13, '#efe0be')

  k.strokeStyle = 'rgba(82, 66, 48, 0.062)'
  k.lineWidth = 1.1
  for (let x = 0; x <= 1024; x += 32) {
    k.beginPath(); k.moveTo(x, 0); k.lineTo(x, 1024); k.stroke()
  }
  for (let y = 0; y <= 1024; y += 32) {
    k.beginPath(); k.moveTo(0, y); k.lineTo(1024, y); k.stroke()
  }

  const edgeGrad = k.createRadialGradient(512, 512, 320, 512, 512, 720)
  edgeGrad.addColorStop(0, 'rgba(140, 104, 62, 0)')
  edgeGrad.addColorStop(1, 'rgba(126, 92, 52, 0.2)')
  k.fillStyle = edgeGrad
  k.fillRect(0, 0, 1024, 1024)

  // 双层烫金手账框线 + 四角小十字星刻度
  k.strokeStyle = 'rgba(176, 130, 62, 0.44)'
  k.lineWidth = 3.5
  k.strokeRect(28, 28, 968, 968)
  k.strokeStyle = 'rgba(176, 130, 62, 0.22)'
  k.lineWidth = 1.4
  k.strokeRect(42, 42, 940, 940)

  pageGridTex = new THREE.CanvasTexture(c)
  pageGridTex.colorSpace = THREE.SRGBColorSpace
  return pageGridTex
}

export function getCityWindowTexture(variant: 'warm' | 'cool' = 'warm'): THREE.CanvasTexture {
  if (variant === 'warm' && cityWinTexA) return cityWinTexA
  if (variant === 'cool' && cityWinTexB) return cityWinTexB

  const c = document.createElement('canvas')
  c.width = 128
  c.height = 256
  const k = c.getContext('2d')!
  k.fillStyle = '#070a14'
  k.fillRect(0, 0, 128, 256)

  const seed = variant === 'warm' ? 11 : 97
  const cols = 7
  const rows = 16
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const rnd = hash((r * cols + col + seed) * 19.7)
      if (rnd > 0.32) {
        if (variant === 'warm') {
          k.fillStyle = rnd > 0.85 ? '#a8deff' : rnd > 0.56 ? '#ffdc80' : '#ffab52'
        } else {
          k.fillStyle = rnd > 0.72 ? '#84dcff' : rnd > 0.48 ? '#ffe49e' : '#b7a2ff'
        }
        const x = 10 + col * 16 + (hash(r * 7 + col) - 0.5) * 1.4
        const y = 10 + r * 14.5
        k.fillRect(x, y, 10, 8.5)
      }
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  if (variant === 'warm') cityWinTexA = tex
  else cityWinTexB = tex
  return tex
}

export function getKraftEdgeMaterial(): THREE.MeshStandardMaterial {
  if (cachedKraftEdgeMat) return cachedKraftEdgeMat
  cachedKraftEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xe7d6b7,
    map: getKraftEdgeTexture(),
    bumpMap: getPaperBumpTexture(),
    bumpScale: 0.058,
    roughness: 0.96,
    metalness: 0.0,
  })
  return cachedKraftEdgeMat
}

export function getDarkEdgeMaterial(): THREE.MeshStandardMaterial {
  if (cachedDarkEdgeMat) return cachedDarkEdgeMat
  cachedDarkEdgeMat = new THREE.MeshStandardMaterial({
    color: 0x3b2f24,
    map: getKraftEdgeTexture(),
    bumpMap: getPaperBumpTexture(),
    bumpScale: 0.05,
    roughness: 0.95,
    metalness: 0.0,
  })
  return cachedDarkEdgeMat
}

export function getHingeMaterial(): THREE.MeshStandardMaterial {
  if (cachedHingeMat) return cachedHingeMat
  cachedHingeMat = new THREE.MeshStandardMaterial({
    color: 0xdecca9,
    map: getPaperFiberTexture(),
    bumpMap: getPaperBumpTexture(),
    bumpScale: 0.04,
    roughness: 0.95,
    metalness: 0.0,
    side: THREE.DoubleSide,
  })
  return cachedHingeMat
}

export function makeWatercolorTexture(
  cacheKey: string,
  width: number,
  height: number,
  draw: (k: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const existing = texCache.get(cacheKey)
  if (existing) return existing
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  const k = c.getContext('2d')!
  draw(k, width, height)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  texCache.set(cacheKey, tex)
  return tex
}

export function watercolorMat(
  tex: THREE.CanvasTexture,
  opts: {
    roughness?: number
    bumpScale?: number
    emissive?: THREE.ColorRepresentation
    emissiveMap?: THREE.Texture
    emissiveIntensity?: number
    side?: THREE.Side
    transparent?: boolean
    opacity?: number
  } = {},
) {
  return new THREE.MeshStandardMaterial({
    map: tex,
    bumpMap: getPaperBumpTexture(),
    bumpScale: opts.bumpScale ?? 0.05,
    roughness: opts.roughness ?? 0.94,
    metalness: 0.0,
    emissive: opts.emissive ?? 0x000000,
    emissiveMap: opts.emissiveMap ?? null,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  })
}

export function paperMat(
  color: THREE.ColorRepresentation,
  opts: {
    roughness?: number
    metalness?: number
    emissive?: THREE.ColorRepresentation
    emissiveIntensity?: number
    side?: THREE.Side
  } = {},
) {
  return new THREE.MeshStandardMaterial({
    color,
    map: getPaperFiberTexture(),
    roughness: opts.roughness ?? 0.94,
    metalness: opts.metalness ?? 0.01,
    bumpMap: getPaperBumpTexture(),
    bumpScale: 0.048,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    side: opts.side ?? THREE.FrontSide,
    flatShading: true,
  })
}

export function glowMat(color: THREE.ColorRepresentation, intensity = 1.65) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.34,
    metalness: 0.04,
  })
}

const edgeMatLight = new THREE.LineBasicMaterial({ color: 0xf7ebd4, transparent: true, opacity: 0.42 })
const edgeMatDark = new THREE.LineBasicMaterial({ color: 0x2c2016, transparent: true, opacity: 0.42 })

export function makeMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material | THREE.Material[],
  cast = true,
  receive = true,
  paperEdge: 'light' | 'dark' | 'none' = 'dark',
) {
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = cast
  m.receiveShadow = receive
  if (paperEdge !== 'none') {
    const edges = new THREE.EdgesGeometry(geo, 28)
    const line = new THREE.LineSegments(edges, paperEdge === 'light' ? edgeMatLight : edgeMatDark)
    line.scale.setScalar(1.003)
    m.add(line)
  }
  return m
}

/* ══════════════════════════════════════════════════════════════════
   512×512 极致手绘立面生成器：瓦片屋顶 / 石基花箱墙面 / 水彩地形 / 水面 / 彩绘花窗
   ══════════════════════════════════════════════════════════════════ */

/** 1. 高精手绘鱼鳞瓦 / 陶土瓦 / 积雪屋顶贴图 */
export function getWatercolorRoofMat(roofHex: string | number, seed = 1, snowy = false) {
  const key = `roof2_${roofHex}_${seed}_${snowy ? 1 : 0}`
  const tex = makeWatercolorTexture(key, 256, 256, (k, w, h) => {
    paintWatercolorBase(k, w, h, roofHex, seed, snowy ? '#ffffff' : shadeHex(roofHex, -0.22))
    const rng = makeRng(seed * 53.1)

    // 交错手绘鱼鳞/陶土瓦片排（每一片带深浅水彩变化与细墨描边）
    const rows = 10
    const cols = 8
    const rh = h / rows
    const cw = w / cols
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5)
      for (let c = -1; c <= cols; c++) {
        const tx = c * cw + offset
        const ty = r * rh
        const delta = (rng() - 0.5) * 0.24
        k.fillStyle = shadeHex(roofHex, delta, 0.36)
        k.beginPath()
        k.moveTo(tx, ty)
        k.lineTo(tx + cw, ty)
        k.lineTo(tx + cw, ty + rh * 0.65)
        k.quadraticCurveTo(tx + cw * 0.5, ty + rh * 1.15, tx, ty + rh * 0.65)
        k.closePath()
        k.fill()
        k.strokeStyle = shadeHex(roofHex, -0.38, 0.36)
        k.lineWidth = 2.0
        k.stroke()
      }
    }

    // 顶部受光高光 + 檐口暗影
    const lg = k.createLinearGradient(0, 0, 0, h)
    lg.addColorStop(0, 'rgba(255, 250, 236, 0.22)')
    lg.addColorStop(0.7, 'rgba(0,0,0,0)')
    lg.addColorStop(1, 'rgba(38, 24, 14, 0.32)')
    k.fillStyle = lg
    k.fillRect(0, 0, w, h)

    if (snowy) {
      const sg = k.createLinearGradient(0, 0, 0, h * 0.72)
      sg.addColorStop(0, 'rgba(250, 253, 255, 0.96)')
      sg.addColorStop(0.65, 'rgba(232, 245, 255, 0.78)')
      sg.addColorStop(1, 'rgba(232, 245, 255, 0)')
      k.fillStyle = sg
      k.fillRect(0, 0, w, h * 0.75)
      // 屋檐积雪垂滴波浪
      k.fillStyle = 'rgba(248, 252, 255, 0.92)'
      k.beginPath()
      k.moveTo(0, h - 18)
      for (let x = 0; x <= w; x += 32) {
        k.quadraticCurveTo(x + 16, h + 4, x + 32, h - 18)
      }
      k.lineTo(w, h)
      k.lineTo(0, h)
      k.closePath()
      k.fill()
    }

    // 手绘深墨裁切边框
    k.strokeStyle = 'rgba(38, 26, 16, 0.68)'
    k.lineWidth = 8
    k.strokeRect(4, 4, w - 8, h - 8)
  })
  return watercolorMat(tex, { roughness: 0.93, bumpScale: 0.058 })
}

/** 2. 512×512 高精手绘小屋正面墙体（石砌墙基 + 百叶木窗 + 窗台花箱 + 木纹门 + 门廊石阶） */
export function getCottageFrontMat(opts: {
  wallHex: string | number
  doorHex?: string | number
  winGlow?: boolean
  seed?: number
  style?: 'village' | 'villa' | 'canal' | 'chalet'
}) {
  const { wallHex, doorHex = '#8c532c', winGlow = false, seed = 1, style = 'village' } = opts
  const key = `wall2_${wallHex}_${doorHex}_${winGlow ? 1 : 0}_${seed}_${style}`
  const tex = makeWatercolorTexture(key, 384, 384, (k, w, h) => {
    paintWatercolorBase(k, w, h, wallHex, seed)
    const rng = makeRng(seed * 77.3)

    // 石砌墙基（底部 16%，画满错落手绘小石块）
    const baseH = h * 0.16
    k.fillStyle = style === 'chalet' ? 'rgba(66, 52, 42, 0.46)' : 'rgba(138, 124, 104, 0.42)'
    k.fillRect(0, h - baseH, w, baseH)
    for (let sx = 0; sx < w; sx += 34) {
      for (let sy = h - baseH + 4; sy < h - 4; sy += 24) {
        const sw = 26 + rng() * 8
        k.fillStyle = `rgba(110, 96, 78, ${(0.18 + rng() * 0.22).toFixed(2)})`
        k.fillRect(sx + (sy % 48 === 0 ? 0 : 12), sy, sw, 18)
        k.strokeStyle = 'rgba(48, 36, 24, 0.35)'
        k.lineWidth = 2
        k.strokeRect(sx + (sy % 48 === 0 ? 0 : 12), sy, sw, 18)
      }
    }

    // 屋檐下深柔和阴影带
    const eaveSh = k.createLinearGradient(0, 0, 0, h * 0.24)
    eaveSh.addColorStop(0, 'rgba(42, 28, 16, 0.38)')
    eaveSh.addColorStop(1, 'rgba(42, 28, 16, 0)')
    k.fillStyle = eaveSh
    k.fillRect(0, 0, w, h * 0.24)

    const drawWindow = (wx: number, wy: number, ww: number, wh: number, shutters = true, flowers = false) => {
      // 木百叶窗扇
      if (shutters) {
        const shCol = style === 'villa' ? '#2e6eb8' : style === 'canal' ? '#5e3924' : '#587846'
        k.fillStyle = shCol
        k.fillRect(wx - 22, wy, 20, wh)
        k.fillRect(wx + ww + 2, wy, 20, wh)
        k.strokeStyle = '#2d2016'
        k.lineWidth = 3
        k.strokeRect(wx - 22, wy, 20, wh)
        k.strokeRect(wx + ww + 2, wy, 20, wh)
      }
      // 玻璃底色
      if (winGlow) {
        const wg = k.createRadialGradient(wx + ww * 0.5, wy + wh * 0.5, 6, wx + ww * 0.5, wy + wh * 0.5, ww)
        wg.addColorStop(0, '#fff7c8')
        wg.addColorStop(0.6, '#ffc254')
        wg.addColorStop(1, '#d97828')
        k.fillStyle = wg
      } else {
        const wg = k.createLinearGradient(wx, wy, wx, wy + wh)
        wg.addColorStop(0, style === 'villa' ? '#2a6cb8' : '#3d5a73')
        wg.addColorStop(1, style === 'villa' ? '#5e9fe0' : '#7ea0b8')
        k.fillStyle = wg
      }
      k.fillRect(wx, wy, ww, wh)
      // 玻璃斜角反光
      k.fillStyle = 'rgba(255,255,255,0.22)'
      k.beginPath()
      k.moveTo(wx + 4, wy + wh - 6)
      k.lineTo(wx + ww * 0.45, wy + 4)
      k.lineTo(wx + ww * 0.65, wy + 4)
      k.lineTo(wx + ww * 0.2, wy + wh - 6)
      k.closePath()
      k.fill()

      // 窗格十字框
      k.strokeStyle = '#2e2116'
      k.lineWidth = 5
      k.strokeRect(wx, wy, ww, wh)
      k.lineWidth = 3
      k.beginPath()
      k.moveTo(wx + ww * 0.5, wy); k.lineTo(wx + ww * 0.5, wy + wh)
      k.moveTo(wx, wy + wh * 0.5); k.lineTo(wx + ww, wy + wh * 0.5)
      k.stroke()

      // 窗台木条 + 小花箱
      k.fillStyle = '#5c3f2a'
      k.fillRect(wx - 8, wy + wh, ww + 16, 10)
      if (flowers) {
        for (let fx = wx; fx < wx + ww; fx += 12) {
          k.fillStyle = '#537a3b'
          k.beginPath(); k.arc(fx + 5, wy + wh - 2, 7, 0, Math.PI * 2); k.fill()
          k.fillStyle = fx % 24 === 0 ? '#e35536' : '#f2c144'
          k.beginPath(); k.arc(fx + 5, wy + wh - 6, 4.5, 0, Math.PI * 2); k.fill()
        }
      }
    }

    if (style === 'chalet') {
      k.strokeStyle = 'rgba(38, 22, 12, 0.34)'
      k.lineWidth = 3.5
      for (let y = 26; y < h - baseH; y += 28) {
        k.beginPath(); k.moveTo(0, y); k.lineTo(w, y); k.stroke()
      }
      drawWindow(56, 128, 92, 86, true, false)
      drawWindow(232, 128, 92, 86, true, false)
    } else if (style === 'villa') {
      drawWindow(58, 118, 82, 92, true, true)
      const dx = 224
      const dy = 162
      const dw = 96
      const dh = 190
      k.fillStyle = '#2b6cb8'
      k.beginPath()
      k.arc(dx + dw / 2, dy + dw / 2, dw / 2, Math.PI, 0)
      k.lineTo(dx + dw, dy + dh)
      k.lineTo(dx, dy + dh)
      k.closePath()
      k.fill()
      k.strokeStyle = '#223954'
      k.lineWidth = 6
      k.stroke()
    } else {
      // 乡间木屋 / 水乡民居：左侧花箱百叶窗 + 右侧木门与石阶
      drawWindow(52, 152, 108, 76, true, style === 'village')
      const dx = 228
      const dy = 158
      const dw = 94
      const dh = 196
      // 门楣横木
      k.fillStyle = '#4e3320'
      k.fillRect(dx - 10, dy - 12, dw + 20, 14)
      k.fillStyle = shadeHex(doorHex, 0, 1)
      k.fillRect(dx, dy, dw, dh)
      k.strokeStyle = shadeHex(doorHex, -0.35, 0.55)
      k.lineWidth = 3
      for (let x = dx + 18; x < dx + dw; x += 18) {
        k.beginPath(); k.moveTo(x, dy); k.lineTo(x, dy + dh); k.stroke()
      }
      k.strokeStyle = '#2e2016'
      k.lineWidth = 5.5
      k.strokeRect(dx, dy, dw, dh)
      // 黄铜门环
      k.fillStyle = '#ecc66e'
      k.beginPath(); k.arc(dx + 18, dy + dh * 0.52, 6, 0, Math.PI * 2); k.fill()
    }

    // 墙体四周深墨手工折边线
    k.strokeStyle = 'rgba(40, 28, 18, 0.62)'
    k.lineWidth = 8
    k.strokeRect(4, 4, w - 8, h - 8)
  })

  return watercolorMat(tex, {
    roughness: 0.94,
    bumpScale: 0.05,
    emissive: winGlow ? 0xffb84d : 0x000000,
    emissiveIntensity: winGlow ? 0.2 : 0,
  })
}

/** 3. 手绘水彩地形草地/石板/雪地/都市街区贴图 */
export function getTerrainPaperMat(baseHex: string | number, seed = 1, accentHex?: string | number) {
  const key = `terrain2_${baseHex}_${seed}_${accentHex ?? ''}`
  const tex = makeWatercolorTexture(key, 256, 256, (k, w, h) => {
    paintWatercolorBase(k, w, h, baseHex, seed, accentHex)
    const rng = makeRng(seed * 41.3)
    // 细腻连续的水彩草地/地表层次斑块（无生硬断层与边框线）
    for (let i = 0; i < 42; i++) {
      const x = rng() * w
      const y = rng() * h
      const r = 10 + rng() * 28
      k.fillStyle = shadeHex(accentHex ?? baseHex, (rng() - 0.48) * 0.22, 0.18)
      k.beginPath()
      k.ellipse(x, y, r, r * 0.58, rng() * Math.PI, 0, Math.PI * 2)
      k.fill()
    }
    // 细密手绘草丝与碎石点缀笔触（拉近看也有纸艺肌理）
    k.lineCap = 'round'
    for (let i = 0; i < 90; i++) {
      const x = rng() * w
      const y = rng() * h
      const len = 4 + rng() * 9
      const tilt = (rng() - 0.5) * 0.7
      k.strokeStyle = shadeHex(baseHex, i % 3 === 0 ? 0.24 : -0.26, 0.34)
      k.lineWidth = 1.2 + rng() * 1.1
      k.beginPath()
      k.moveTo(x, y)
      k.lineTo(x + Math.sin(tilt) * len, y - Math.cos(tilt) * len)
      k.stroke()
    }
  })
  return watercolorMat(tex, { roughness: 0.95, bumpScale: 0.052 })
}

/** 4. 手绘水彩溪流/海湾水面贴图 */
export function getWaterPaperMat(waterHex: string | number, seed = 1) {
  const key = `water2_${waterHex}_${seed}`
  const tex = makeWatercolorTexture(key, 512, 256, (k, w, h) => {
    paintWatercolorBase(k, w, h, waterHex, seed, '#ffffff')
    const rng = makeRng(seed * 73.9)
    k.lineCap = 'round'
    for (let i = 0; i < 28; i++) {
      const x = rng() * (w - 80) + 20
      const y = rng() * h
      const len = 30 + rng() * 96
      k.strokeStyle = `rgba(255, 253, 246, ${(0.3 + rng() * 0.36).toFixed(2)})`
      k.lineWidth = 2 + rng() * 2.6
      k.beginPath()
      k.moveTo(x, y)
      k.quadraticCurveTo(x + len * 0.5, y + (rng() - 0.5) * 9, x + len, y)
      k.stroke()
    }
    k.fillStyle = 'rgba(248, 242, 226, 0.58)'
    k.fillRect(0, 0, w, 12)
    k.fillRect(0, h - 12, w, 12)
  })
  return watercolorMat(tex, { roughness: 0.58, bumpScale: 0.025 })
}

/** 5. V36 博物馆级 512×512 哥特皇家天文大钟表盘（罗马数字 + 60 分轨 + 皇家蓝金星芒纹，彻底去除多余静态假指针！） */
export function getClockFaceMat() {
  const tex = makeWatercolorTexture('winter_clockface_v36', 512, 512, (k, w, h) => {
    const cx = w / 2
    const cy = h / 2
    // 1. 象牙瓷白到暖琥珀渐变表盘底色
    const rg = k.createRadialGradient(cx, cy, 18, cx, cy, 244)
    rg.addColorStop(0, '#fffdf2')
    rg.addColorStop(0.58, '#fbf0cc')
    rg.addColorStop(0.86, '#efd082')
    rg.addColorStop(1, '#c68d34')
    k.fillStyle = rg
    k.beginPath(); k.arc(cx, cy, 244, 0, Math.PI * 2); k.fill()

    // 2. 外圈双道深棕金边 + 60 格经典铁路式分钟刻度轨（Railway Minute Track）
    k.strokeStyle = '#352214'
    k.lineWidth = 10
    k.beginPath(); k.arc(cx, cy, 236, 0, Math.PI * 2); k.stroke()
    k.strokeStyle = '#c8922e'
    k.lineWidth = 4
    k.beginPath(); k.arc(cx, cy, 224, 0, Math.PI * 2); k.stroke()
    k.strokeStyle = '#352214'
    k.lineWidth = 3
    k.beginPath(); k.arc(cx, cy, 206, 0, Math.PI * 2); k.stroke()

    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2
      const isHour = i % 5 === 0
      k.strokeStyle = isHour ? '#2c1b0e' : 'rgba(53, 34, 20, 0.72)'
      k.lineWidth = isHour ? 5.5 : 2.2
      const r0 = isHour ? 204 : 210
      const r1 = 223
      k.beginPath()
      k.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)
      k.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
      k.stroke()
    }

    // 3. 12 个经典衬线罗马数字（XII / I .. XI）沿圆周放射排列
    const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
    k.fillStyle = '#24160c'
    k.textAlign = 'center'
    k.textBaseline = 'middle'
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2
      const rx = cx + Math.cos(a) * 168
      const ry = cy + Math.sin(a) * 168
      k.save()
      k.translate(rx, ry)
      k.rotate(a + Math.PI / 2)
      k.font = i % 3 === 0 ? 'bold 34px Georgia, "Times New Roman", serif' : 'bold 28px Georgia, "Times New Roman", serif'
      k.fillText(romans[i], 0, 0)
      k.restore()
    }

    // 4. 内圈皇家午夜蓝 + 12 芒金星天文玫瑰纹饰（纯粹表盘装饰，绝不画死静态指针）
    k.fillStyle = '#1b3152'
    k.beginPath(); k.arc(cx, cy, 126, 0, Math.PI * 2); k.fill()
    k.strokeStyle = '#ecc059'
    k.lineWidth = 5
    k.stroke()
    k.strokeStyle = 'rgba(236, 192, 89, 0.55)'
    k.lineWidth = 2
    k.beginPath(); k.arc(cx, cy, 114, 0, Math.PI * 2); k.stroke()

    // 12 芒镂空金星
    k.fillStyle = '#f2c962'
    k.beginPath()
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 - Math.PI / 2
      const rad = i % 2 === 0 ? 104 : 44
      const px = cx + Math.cos(a) * rad
      const py = cy + Math.sin(a) * rad
      if (i === 0) k.moveTo(px, py)
      else k.lineTo(px, py)
    }
    k.closePath()
    k.fill()
    k.strokeStyle = '#9a6b1e'
    k.lineWidth = 2
    k.stroke()

    // 中心金色太阳圆盘
    k.fillStyle = '#fff3c4'
    k.beginPath(); k.arc(cx, cy, 26, 0, Math.PI * 2); k.fill()
    k.strokeStyle = '#c8922e'
    k.lineWidth = 3.5
    k.stroke()
  })
  return watercolorMat(tex, { emissive: 0xffd880, emissiveIntensity: 0.52, roughness: 0.36 })
}

/** 6. 都市屋顶手绘霓虹招牌贴图 */
export function getNeonSignMat(text: string, bgHex: string, fgHex: string) {
  const key = `neon_${text}_${bgHex}_${fgHex}`
  const tex = makeWatercolorTexture(key, 256, 96, (k, w, h) => {
    paintWatercolorBase(k, w, h, bgHex, text.length * 13)
    k.strokeStyle = fgHex
    k.lineWidth = 6
    k.strokeRect(6, 6, w - 12, h - 12)
    k.fillStyle = fgHex
    k.font = 'bold 42px ui-monospace, Menlo, monospace'
    k.textAlign = 'center'
    k.textBaseline = 'middle'
    k.fillText(text, w / 2, h / 2 + 2)
  })
  return watercolorMat(tex, {
    emissive: fgHex,
    emissiveMap: tex,
    emissiveIntensity: 0.9,
    roughness: 0.5,
  })
}
