import * as THREE from 'three'
import {
  getContactShadowTexture,
  getCottageFrontMat,
  getDarkEdgeMaterial,
  getHingeMaterial,
  getKraftEdgeMaterial,
  getWatercolorRoofMat,
  glowMat,
  makeRng,
  makeWatercolorTexture,
  overlayPaperGrain,
  paintWatercolorBase,
  paperMat,
  shadeHex,
  strokeShapeContour,
  watercolorMat,
} from './materials'

/* ══════════════════════════════════════════════════════════════════
   3D 仿真厚卡纸剪影与折纸建筑构件库 V2（近景极致细节版）
   - 每张剪影立牌按精确 THREE.Shape 路径自动手绘深墨勾边 + 内高光留白
   - 双坡小屋新增封檐板、山墙阁楼圆窗、可选马头墙与烟囱炊烟
   - 新增五城专属微缩叙事道具（花簇、海浪剪纸、阳伞、乌篷船、雪人、路灯）
   ══════════════════════════════════════════════════════════════════ */

let sharedShadowMat: THREE.MeshBasicMaterial | null = null

function getShadowMat(opacity = 0.65) {
  if (opacity === 0.65 && sharedShadowMat) return sharedShadowMat
  const m = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  })
  if (opacity === 0.65) sharedShadowMat = m
  return m
}

export function getShapeBounds(shape: THREE.Shape) {
  const pts = shape.getPoints(32)
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
  for (const p of pts) {
    if (p.x < minX) minX = p.x
    if (p.x > maxX) maxX = p.x
    if (p.y < minY) minY = p.y
    if (p.y > maxY) maxY = p.y
  }
  return { minX, maxX, minY, maxY }
}

export function normalizeExtrudeUVs(
  geo: THREE.BufferGeometry,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
) {
  const pos = geo.attributes.position
  const uv = geo.attributes.uv
  const spanX = Math.max(0.0001, maxX - minX)
  const spanY = Math.max(0.0001, maxY - minY)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    uv.setXY(i, (x - minX) / spanX, (y - minY) / spanY)
  }
  uv.needsUpdate = true
}

export function addContactShadow(
  parent: THREE.Object3D,
  width: number,
  depth: number,
  y = 0.012,
  opacity = 0.65,
) {
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), getShadowMat(opacity))
  sh.rotation.x = -Math.PI / 2
  sh.position.y = y
  parent.add(sh)
  return sh
}

export function addPaperHinge(parent: THREE.Object3D, width: number, height: number, zBack = -0.04) {
  const hingeW = Math.min(width * 0.42, 0.34)
  const hingeH = Math.min(height * 0.24, 0.28)
  const mat = getHingeMaterial()

  const vTab = new THREE.Mesh(new THREE.PlaneGeometry(hingeW, hingeH), mat)
  vTab.position.set(0, hingeH * 0.5, zBack - 0.004)
  const hTab = new THREE.Mesh(new THREE.PlaneGeometry(hingeW, hingeH * 0.9), mat)
  hTab.rotation.x = -Math.PI / 2
  hTab.position.set(0, 0.015, zBack - hingeH * 0.45)

  parent.add(vTab, hTab)
}

export function makeDieCutStandee(
  shape: THREE.Shape,
  frontMat: THREE.Material,
  opts: {
    thickness?: number
    bevel?: number
    darkEdge?: boolean
    hinge?: boolean
    shadowScale?: [number, number]
    curveSegments?: number
  } = {},
) {
  const {
    thickness = 0.072,
    bevel = 0.01,
    darkEdge = false,
    hinge = true,
    shadowScale,
    curveSegments = 18,
  } = opts

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments,
  })
  geo.computeBoundingBox()
  const bb = geo.boundingBox!
  geo.translate(0, -bb.min.y, -thickness * 0.5)
  geo.computeBoundingBox()
  const bb2 = geo.boundingBox!
  normalizeExtrudeUVs(geo, bb2.min.x, bb2.max.x, bb2.min.y, bb2.max.y)

  const sideMat = darkEdge ? getDarkEdgeMaterial() : getKraftEdgeMaterial()
  const mesh = new THREE.Mesh(geo, [frontMat, sideMat])
  mesh.castShadow = true
  mesh.receiveShadow = true

  const g = new THREE.Group()
  g.add(mesh)

  const w = bb2.max.x - bb2.min.x
  const h = bb2.max.y - bb2.min.y
  if (hinge) {
    addPaperHinge(g, w, h, -thickness * 0.5 - bevel)
  }
  const [sw, sd] = shadowScale ?? [w * 1.15, Math.max(0.32, w * 0.45)]
  addContactShadow(g, sw, sd, 0.012, 0.58)
  return g
}

export function makePaperTerrainLayer(
  points: Array<[number, number]>,
  thickness: number,
  topMat: THREE.Material,
  darkEdge = false,
) {
  // 注意：ExtrudeGeometry 绕 X 轴旋转 -90° 时 +Y 会映射到 -Z，因此此处取反第 2 维，保证 [x, z] 与世界坐标完全一致！
  const mapped: Array<[number, number]> = points.map(([x, z]) => [x, -z])
  const shape = new THREE.Shape()
  const n = mapped.length
  const mid = (a: [number, number], b: [number, number]): [number, number] => [
    (a[0] + b[0]) * 0.5,
    (a[1] + b[1]) * 0.5,
  ]
  const start = mid(mapped[n - 1], mapped[0])
  shape.moveTo(start[0], start[1])
  for (let i = 0; i < n; i++) {
    const cur = mapped[i]
    const next = mapped[(i + 1) % n]
    const m = mid(cur, next)
    shape.quadraticCurveTo(cur[0], cur[1], m[0], m[1])
  }
  shape.closePath()

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 16,
  })
  geo.computeBoundingBox()
  const bb = geo.boundingBox!
  normalizeExtrudeUVs(geo, bb.min.x, bb.max.x, bb.min.y, bb.max.y)
  geo.rotateX(-Math.PI / 2)

  const sideMat = darkEdge ? getDarkEdgeMaterial() : getKraftEdgeMaterial()
  const mesh = new THREE.Mesh(geo, [topMat, sideMat])
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

/** 波浪形厚卡纸山脊（带精准手工轮廓描边与层叠等高笔触） */
export function makePaperMountainRidge(
  width: number,
  height: number,
  colorHex: string | number,
  seed = 1,
  opts: { snowy?: boolean; darkEdge?: boolean; thickness?: number } = {},
) {
  const { snowy = false, darkEdge = false, thickness = 0.095 } = opts
  const rng = makeRng(seed * 27.3)
  const shape = new THREE.Shape()
  const hw = width * 0.5
  shape.moveTo(-hw, 0)

  const peaks = 3 + Math.floor(rng() * 2)
  for (let i = 0; i < peaks; i++) {
    const x0 = -hw + (i / peaks) * width
    const x1 = -hw + ((i + 1) / peaks) * width
    const xm = (x0 + x1) * 0.5
    const pkH = height * (0.58 + rng() * 0.42)
    const endH = i === peaks - 1 ? 0 : height * (0.28 + rng() * 0.28)
    shape.quadraticCurveTo(xm, pkH, x1, endH)
  }
  shape.lineTo(hw, 0)
  shape.closePath()

  const bounds = getShapeBounds(shape)
  const texKey = `ridge2_${colorHex}_${seed}_${snowy ? 1 : 0}`
  const tex = makeWatercolorTexture(texKey, 512, 256, (k, w, h) => {
    paintWatercolorBase(k, w, h, colorHex, seed, snowy ? '#ffffff' : shadeHex(colorHex, -0.22))
    const g = k.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, snowy ? 'rgba(255,255,255,0.92)' : 'rgba(255,252,240,0.3)')
    g.addColorStop(0.55, 'rgba(0,0,0,0)')
    g.addColorStop(1, 'rgba(42,32,20,0.36)')
    k.fillStyle = g
    k.fillRect(0, 0, w, h)
    k.strokeStyle = shadeHex(colorHex, -0.34, 0.26)
    k.lineWidth = 3
    for (let i = 0; i < 6; i++) {
      const y = h * (0.28 + i * 0.12)
      k.beginPath()
      k.moveTo(0, y)
      k.bezierCurveTo(w * 0.3, y - 16, w * 0.7, y + 16, w, y - 4)
      k.stroke()
    }
    strokeShapeContour(k, shape, w, h, bounds, {
      inkColor: darkEdge ? 'rgba(28, 24, 32, 0.85)' : 'rgba(48, 38, 26, 0.76)',
      lineWidth: 6,
    })
  })

  return makeDieCutStandee(shape, watercolorMat(tex, { roughness: 0.95, bumpScale: 0.055 }), {
    thickness,
    bevel: 0.014,
    darkEdge,
    hinge: true,
    shadowScale: [width * 1.04, 0.52],
  })
}

/**
 * 极致细节 3D 折叠双坡卡纸小屋：
 * - 512×512 手绘石基/百叶窗/花箱墙面 + 鱼鳞瓦屋顶
 * - 立体木封檐板 + 山墙阁楼小圆窗 + 可选徽派马头墙（canal） + 烟囱
 */
export function makeFoldedGableHouse(opts: {
  w: number
  h: number
  d: number
  roofHex: string | number
  wallHex?: string | number
  doorHex?: string | number
  seed?: number
  winGlow?: boolean
  snowy?: boolean
  chimney?: boolean
  horseHeadGable?: boolean
  style?: 'village' | 'villa' | 'canal' | 'chalet'
}) {
  const {
    w,
    h,
    d,
    roofHex,
    wallHex = '#f5ecd9',
    doorHex = '#8d532c',
    seed = 1,
    winGlow = false,
    snowy = false,
    chimney = true,
    horseHeadGable = false,
    style = 'village',
  } = opts

  const g = new THREE.Group()
  const frontMat = getCottageFrontMat({ wallHex, doorHex, winGlow, seed, style })
  const sideWallTex = makeWatercolorTexture(`swall2_${wallHex}_${seed}_${winGlow ? 1 : 0}`, 192, 192, (k, cw, ch) => {
    paintWatercolorBase(k, cw, ch, wallHex, seed + 5)
    // 侧面石基
    k.fillStyle = 'rgba(128, 112, 92, 0.36)'
    k.fillRect(0, ch * 0.84, cw, ch * 0.16)
    // 侧面小窗
    k.fillStyle = winGlow ? '#ffcf68' : '#587894'
    k.fillRect(cw * 0.34, ch * 0.38, cw * 0.32, ch * 0.28)
    k.strokeStyle = '#2d2016'
    k.lineWidth = 4
    k.strokeRect(cw * 0.34, ch * 0.38, cw * 0.32, ch * 0.28)
    k.lineWidth = 2.5
    k.beginPath()
    k.moveTo(cw * 0.5, ch * 0.38); k.lineTo(cw * 0.5, ch * 0.66)
    k.moveTo(cw * 0.34, ch * 0.52); k.lineTo(cw * 0.66, ch * 0.52)
    k.stroke()
    k.strokeStyle = 'rgba(42, 30, 18, 0.56)'
    k.lineWidth = 6
    k.strokeRect(3, 3, cw - 6, ch - 6)
  })
  const sideMat = watercolorMat(sideWallTex, {
    roughness: 0.94,
    emissive: winGlow ? 0xffb84d : 0x000000,
    emissiveIntensity: winGlow ? 0.18 : 0,
  })
  const plainWallMat = paperMat(wallHex)

  // 1. 墙体方盒
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
    sideMat,
    sideMat,
    plainWallMat,
    plainWallMat,
    frontMat,
    sideMat,
  ])
  body.position.y = h * 0.5
  body.castShadow = true
  body.receiveShadow = true
  g.add(body)

  // 2. 山墙三角形 + 阁楼小圆窗
  const roofH = h * 0.72
  const gableShape = new THREE.Shape()
  gableShape.moveTo(-d * 0.5, 0)
  gableShape.lineTo(d * 0.5, 0)
  gableShape.lineTo(0, roofH)
  gableShape.closePath()
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: w, bevelEnabled: false })
  gableGeo.rotateY(Math.PI / 2)
  gableGeo.translate(-w * 0.5, h, 0)
  const gable = new THREE.Mesh(gableGeo, [plainWallMat, plainWallMat])
  gable.castShadow = true
  gable.receiveShadow = true
  g.add(gable)

  // 山墙两侧小圆阁楼窗
  for (const sx of [-1, 1]) {
    const atticWin = new THREE.Mesh(
      new THREE.CircleGeometry(Math.min(w, d) * 0.12, 12),
      winGlow ? glowMat(0xffd066, 1.8) : paperMat(0x4c6880),
    )
    atticWin.rotation.y = sx * (Math.PI / 2)
    atticWin.position.set(sx * (w * 0.5 + 0.008), h + roofH * 0.42, 0)
    g.add(atticWin)
  }

  // 3. 双坡厚卡纸出檐屋顶 + 屋脊压条
  const roofMat = getWatercolorRoofMat(roofHex, seed, snowy)
  const edgeMat = getKraftEdgeMaterial()
  const overhangX = 0.16
  const overhangSlope = 0.17
  const slopeLen = Math.hypot(d * 0.5, roofH) + overhangSlope
  const slopeAng = Math.atan2(roofH, d * 0.5)
  const roofThick = 0.072

  const panelGeo = new THREE.BoxGeometry(w + overhangX * 2, roofThick, slopeLen)
  const panelMats = [edgeMat, edgeMat, roofMat, edgeMat, edgeMat, edgeMat]

  const frontSlope = new THREE.Mesh(panelGeo, panelMats)
  frontSlope.position.set(0, h + roofH * 0.5 - 0.01, d * 0.25 + 0.02)
  frontSlope.rotation.x = slopeAng
  frontSlope.castShadow = true
  frontSlope.receiveShadow = true

  const backSlope = new THREE.Mesh(panelGeo, panelMats)
  backSlope.position.set(0, h + roofH * 0.5 - 0.01, -d * 0.25 - 0.02)
  backSlope.rotation.x = -slopeAng
  backSlope.castShadow = true
  backSlope.receiveShadow = true

  const ridgeCap = new THREE.Mesh(
    new THREE.BoxGeometry(w + overhangX * 2 + 0.03, 0.068, 0.09),
    snowy ? paperMat(0xf7fbff) : roofMat,
  )
  ridgeCap.position.set(0, h + roofH + 0.025, 0)
  g.add(frontSlope, backSlope, ridgeCap)

  // 4. 可选徽派阶梯马头墙（秋暮水乡民居专属高辨识度细节）
  if (horseHeadGable) {
    const hhShape = new THREE.Shape()
    const hd = d * 0.56
    hhShape.moveTo(-hd, 0)
    hhShape.lineTo(-hd, h + 0.22)
    hhShape.lineTo(-hd * 0.55, h + 0.22)
    hhShape.lineTo(-hd * 0.55, h + roofH * 0.68)
    hhShape.lineTo(-hd * 0.18, h + roofH * 0.68)
    hhShape.lineTo(-hd * 0.18, h + roofH + 0.16)
    hhShape.lineTo(hd * 0.18, h + roofH + 0.16)
    hhShape.lineTo(hd * 0.18, h + roofH * 0.68)
    hhShape.lineTo(hd * 0.55, h + roofH * 0.68)
    hhShape.lineTo(hd * 0.55, h + 0.22)
    hhShape.lineTo(hd, h + 0.22)
    hhShape.lineTo(hd, 0)
    hhShape.closePath()
    const hhGeo = new THREE.ExtrudeGeometry(hhShape, { depth: 0.07, bevelEnabled: false })
    hhGeo.rotateY(Math.PI / 2)
    for (const sx of [-1, 1]) {
      const m = new THREE.Mesh(hhGeo, [plainWallMat, getDarkEdgeMaterial()])
      m.position.set(sx * (w * 0.5 + 0.02) - (sx < 0 ? 0.07 : 0), 0, 0)
      m.castShadow = true
      g.add(m)
    }
  }

  // 5. 可选小烟囱 + 砖顶帽
  if (chimney) {
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.16), paperMat(0xa66a52))
    ch.position.set(w * 0.26, h + roofH * 0.72, -d * 0.14)
    ch.castShadow = true
    const chCap = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.05, 0.21), paperMat(0x5a3e30))
    chCap.position.set(w * 0.26, h + roofH * 0.72 + 0.23, -d * 0.14)
    g.add(ch, chCap)
  }

  addContactShadow(g, w * 1.52, d * 1.56, 0.012, 0.66)
  return g
}

export type PaperTreeKind = 'leafy' | 'sakura' | 'cypress' | 'maple' | 'pine' | 'olive'

/** 厚卡纸剪影树（带精准轮廓深墨描边 + 水彩明暗渐变 + 彩叶点缀 + 背面铰链） */
export function makePaperTree(kind: PaperTreeKind, scale = 1, seed = 1) {
  const rng = makeRng(seed * 61.3)
  const shape = new THREE.Shape()

  if (kind === 'cypress' || kind === 'pine') {
    const h = 1.65 * scale
    const w = (kind === 'pine' ? 0.56 : 0.34) * scale
    shape.moveTo(-0.07 * scale, 0)
    shape.lineTo(-0.07 * scale, 0.22 * scale)
    shape.quadraticCurveTo(-w * 1.05, 0.32 * scale, -w * 0.78, 0.72 * scale)
    shape.quadraticCurveTo(-w * 0.88, 1.05 * scale, -w * 0.35, 1.34 * scale)
    shape.quadraticCurveTo(-w * 0.14, h * 0.96, 0, h)
    shape.quadraticCurveTo(w * 0.14, h * 0.96, w * 0.35, 1.34 * scale)
    shape.quadraticCurveTo(w * 0.88, 1.05 * scale, w * 0.78, 0.72 * scale)
    shape.quadraticCurveTo(w * 1.05, 0.32 * scale, 0.07 * scale, 0.22 * scale)
    shape.lineTo(0.07 * scale, 0)
    shape.closePath()
  } else {
    const trunkH = 0.42 * scale
    const r = (0.56 + rng() * 0.1) * scale
    const cy = trunkH + r * 0.82
    shape.moveTo(-0.075 * scale, 0)
    shape.lineTo(-0.065 * scale, trunkH)
    const lobes = 7
    for (let i = 0; i <= lobes; i++) {
      const t = i / lobes
      const ang = Math.PI * 1.28 - t * Math.PI * 1.56
      const rad = r * (0.88 + 0.18 * Math.sin(i * 2.1 + seed))
      const px = Math.cos(ang) * rad
      const py = cy + Math.sin(ang) * rad * 1.06
      if (i === 0) {
        shape.lineTo(px, py)
      } else {
        const prevAng = Math.PI * 1.28 - ((i - 1) / lobes) * Math.PI * 1.56
        const midAng = (ang + prevAng) * 0.5
        const midR = r * (1.08 + 0.12 * Math.cos(i * 1.7 + seed))
        shape.quadraticCurveTo(
          Math.cos(midAng) * midR,
          cy + Math.sin(midAng) * midR * 1.08,
          px,
          py,
        )
      }
    }
    shape.lineTo(0.065 * scale, trunkH)
    shape.lineTo(0.075 * scale, 0)
    shape.closePath()
  }

  const bounds = getShapeBounds(shape)
  const paletteMap: Record<PaperTreeKind, { base: string; accent: string[]; trunk: string; snow?: boolean }> = {
    leafy: { base: '#789c48', accent: ['#db5628', '#eab034', '#9ec05a', '#4c6d2a'], trunk: '#5c3f28' },
    sakura: { base: '#f3aac0', accent: ['#ffe0ea', '#e27694', '#fff6f9', '#d46384'], trunk: '#634332' },
    cypress: { base: '#214737', accent: ['#36684f', '#152e22', '#52805e'], trunk: '#473020' },
    maple: { base: '#d84526', accent: ['#f4a032', '#a82414', '#f8c84a', '#e26228'], trunk: '#4e3322' },
    pine: { base: '#295248', accent: ['#3f7062', '#eef6ff', '#d6eaf8'], trunk: '#4a3324', snow: true },
    olive: { base: '#7a9670', accent: ['#a0b890', '#587050', '#c8d8b0'], trunk: '#6b533b' },
  }
  const pal = paletteMap[kind]
  const variant = Math.floor(seed) % 4
  const texKey = `tree2_${kind}_${variant}`

  const tex = makeWatercolorTexture(texKey, 256, 320, (k, w, h) => {
    paintWatercolorBase(k, w, h, pal.base, seed + variant * 11, pal.accent[0])
    const trng = makeRng((seed + variant * 17) * 43.1)

    // 树干与主枝
    k.fillStyle = pal.trunk
    k.fillRect(w * 0.36, h * 0.76, w * 0.28, h * 0.24)
    k.strokeStyle = pal.trunk
    k.lineWidth = 7
    k.lineCap = 'round'
    k.beginPath()
    k.moveTo(w * 0.5, h * 0.85); k.lineTo(w * 0.5, h * 0.5)
    k.moveTo(w * 0.5, h * 0.68); k.lineTo(w * 0.33, h * 0.54)
    k.moveTo(w * 0.5, h * 0.62); k.lineTo(w * 0.67, h * 0.5)
    k.stroke()

    if (kind === 'cypress' || kind === 'pine') {
      for (let row = 0; row < 15; row++) {
        const y = h * (0.1 + row * 0.052)
        k.strokeStyle = pal.accent[row % pal.accent.length]
        k.lineWidth = 5.5 + trng() * 4
        k.beginPath()
        k.moveTo(w * 0.18, y + 10)
        k.quadraticCurveTo(w * 0.5, y - 9, w * 0.82, y + 10)
        k.stroke()
      }
      if (pal.snow) {
        for (let row = 0; row < 5; row++) {
          const y = h * (0.08 + row * 0.14)
          k.fillStyle = 'rgba(248, 253, 255, 0.9)'
          k.beginPath()
          k.ellipse(w * 0.5, y, w * (0.16 + row * 0.06), 11, 0, 0, Math.PI * 2)
          k.fill()
        }
      }
    } else {
      // 树冠明暗团块 + 细叶脉 + 参考图标志性红橙金小叶片
      for (let i = 0; i < 40; i++) {
        const lx = w * (0.15 + trng() * 0.7)
        const ly = h * (0.11 + trng() * 0.58)
        const col = pal.accent[i % pal.accent.length]
        k.save()
        k.translate(lx, ly)
        k.rotate((trng() - 0.5) * Math.PI)
        k.fillStyle = col
        k.beginPath()
        k.ellipse(0, 0, 7 + trng() * 8, 3.2 + trng() * 2.8, 0, 0, Math.PI * 2)
        k.fill()
        k.strokeStyle = 'rgba(38, 26, 16, 0.35)'
        k.lineWidth = 1.2
        k.stroke()
        k.restore()
      }
    }

    const lg = k.createLinearGradient(0, 0, w * 0.4, h)
    lg.addColorStop(0, 'rgba(255,252,238,0.24)')
    lg.addColorStop(0.58, 'rgba(0,0,0,0)')
    lg.addColorStop(1, 'rgba(34,22,12,0.34)')
    k.fillStyle = lg
    k.fillRect(0, 0, w, h)
    overlayPaperGrain(k, w, h, seed + 5, 0.95)
    // 沿精确轮廓描出手工深墨外框！
    strokeShapeContour(k, shape, w, h, bounds, { lineWidth: 7 })
  })

  return makeDieCutStandee(shape, watercolorMat(tex, { roughness: 0.94, bumpScale: 0.052 }), {
    thickness: 0.068 * Math.max(0.75, scale * 0.85),
    bevel: 0.01,
    darkEdge: kind === 'cypress' || kind === 'pine',
    hinge: true,
    shadowScale: [0.85 * scale, 0.42 * scale],
  })
}

/** 厚卡纸灌木丛剪影（带精确深墨轮廓描边与花果点缀） */
export function makePaperBush(scale = 1, seed = 1, baseHex = '#6c8f42', dotHex = '#ecc862') {
  const shape = new THREE.Shape()
  const w = 0.68 * scale
  const h = 0.36 * scale
  shape.moveTo(-w * 0.5, 0)
  shape.quadraticCurveTo(-w * 0.55, h * 0.65, -w * 0.28, h * 0.72)
  shape.quadraticCurveTo(-w * 0.14, h * 1.15, 0.02 * scale, h * 0.95)
  shape.quadraticCurveTo(w * 0.22, h * 1.12, w * 0.34, h * 0.68)
  shape.quadraticCurveTo(w * 0.55, h * 0.58, w * 0.5, 0)
  shape.closePath()

  const bounds = getShapeBounds(shape)
  const texKey = `bush2_${baseHex}_${dotHex}_${seed % 3}`
  const tex = makeWatercolorTexture(texKey, 192, 128, (k, cw, ch) => {
    paintWatercolorBase(k, cw, ch, baseHex, seed)
    const rng = makeRng(seed * 33.7)
    for (let i = 0; i < 18; i++) {
      k.fillStyle = i % 3 === 0 ? dotHex : shadeHex(baseHex, 0.25, 0.88)
      k.beginPath()
      k.arc(cw * (0.14 + rng() * 0.72), ch * (0.18 + rng() * 0.6), 3.2 + rng() * 4, 0, Math.PI * 2)
      k.fill()
    }
    strokeShapeContour(k, shape, cw, ch, bounds, { lineWidth: 6 })
  })

  return makeDieCutStandee(shape, watercolorMat(tex, { roughness: 0.95 }), {
    thickness: 0.054,
    bevel: 0.008,
    hinge: true,
    shadowScale: [w * 1.18, 0.28 * scale],
  })
}

/** 厚卡纸木栅栏剪影（带木纹与精准墨线） */
export function makePaperFence(width = 1.35, height = 0.34, seed = 1, woodHex = '#c29258') {
  const shape = new THREE.Shape()
  const posts = Math.max(4, Math.round(width / 0.24))
  const hw = width * 0.5
  const postW = 0.075
  const railH = height * 0.22
  const railY = height * 0.48

  shape.moveTo(-hw, 0)
  for (let i = 0; i < posts; i++) {
    const px = -hw + (i / (posts - 1)) * (width - postW)
    shape.lineTo(px, 0)
    shape.lineTo(px, height)
    shape.lineTo(px + postW, height)
    if (i < posts - 1) {
      const nextPx = -hw + ((i + 1) / (posts - 1)) * (width - postW)
      shape.lineTo(px + postW, railY + railH)
      shape.lineTo(nextPx, railY + railH)
    } else {
      shape.lineTo(px + postW, 0)
    }
  }
  shape.closePath()

  const bounds = getShapeBounds(shape)
  const tex = makeWatercolorTexture(`fence2_${woodHex}_${seed % 2}`, 256, 96, (k, cw, ch) => {
    paintWatercolorBase(k, cw, ch, woodHex, seed)
    k.strokeStyle = shadeHex(woodHex, -0.38, 0.45)
    k.lineWidth = 2
    for (let y = 10; y < ch; y += 14) {
      k.beginPath(); k.moveTo(0, y); k.lineTo(cw, y); k.stroke()
    }
    strokeShapeContour(k, shape, cw, ch, bounds, { lineWidth: 5 })
  })

  return makeDieCutStandee(shape, watercolorMat(tex, { roughness: 0.95 }), {
    thickness: 0.046,
    bevel: 0.006,
    hinge: false,
    shadowScale: [width * 1.06, 0.22],
  })
}

/** 路边草垛 / 木牌 / 野花丛小道具 */
export function makePaperProp(kind: 'hay' | 'sign' | 'flowers', scale = 1, seed = 1) {
  const shape = new THREE.Shape()
  if (kind === 'hay') {
    const w = 0.54 * scale
    const h = 0.36 * scale
    shape.moveTo(-w * 0.5, 0)
    shape.quadraticCurveTo(-w * 0.42, h * 1.08, 0, h)
    shape.quadraticCurveTo(w * 0.42, h * 1.05, w * 0.5, 0)
    shape.closePath()
  } else if (kind === 'flowers') {
    const w = 0.58 * scale
    const h = 0.28 * scale
    shape.moveTo(-w * 0.5, 0)
    shape.quadraticCurveTo(-w * 0.45, h * 0.9, -w * 0.16, h * 0.85)
    shape.quadraticCurveTo(0, h * 1.2, w * 0.18, h * 0.86)
    shape.quadraticCurveTo(w * 0.48, h * 0.92, w * 0.5, 0)
    shape.closePath()
  } else {
    const h = 0.58 * scale
    shape.moveTo(-0.04 * scale, 0)
    shape.lineTo(-0.04 * scale, h * 0.64)
    shape.lineTo(-0.2 * scale, h * 0.64)
    shape.lineTo(-0.2 * scale, h)
    shape.lineTo(0.2 * scale, h)
    shape.lineTo(0.2 * scale, h * 0.64)
    shape.lineTo(0.04 * scale, h * 0.64)
    shape.lineTo(0.04 * scale, 0)
    shape.closePath()
  }

  const bounds = getShapeBounds(shape)
  const hex = kind === 'hay' ? '#ddb45c' : kind === 'flowers' ? '#6d9444' : '#b8864b'
  const tex = makeWatercolorTexture(`prop2_${kind}_${seed % 3}`, 144, 144, (k, cw, ch) => {
    paintWatercolorBase(k, cw, ch, hex, seed + 9)
    if (kind === 'flowers') {
      const rng = makeRng(seed * 29.1)
      const cols = ['#e8583c', '#f5c842', '#ff94b8', '#fff8e8']
      for (let i = 0; i < 16; i++) {
        k.fillStyle = cols[i % cols.length]
        k.beginPath()
        k.arc(cw * (0.14 + rng() * 0.72), ch * (0.2 + rng() * 0.55), 5 + rng() * 4, 0, Math.PI * 2)
        k.fill()
      }
    }
    strokeShapeContour(k, shape, cw, ch, bounds, { lineWidth: 6 })
  })
  return makeDieCutStandee(shape, watercolorMat(tex, { roughness: 0.95 }), {
    thickness: 0.048,
    bevel: 0.007,
    hinge: false,
    shadowScale: [0.58 * scale, 0.24 * scale],
  })
}

/** 夏午海港专属：层叠浪花剪纸条 */
export function makePaperWaveStrip(width = 3.2, height = 0.26, seed = 1) {
  const shape = new THREE.Shape()
  const hw = width * 0.5
  shape.moveTo(-hw, 0)
  const crests = 5
  for (let i = 0; i < crests; i++) {
    const x0 = -hw + (i / crests) * width
    const x1 = -hw + ((i + 1) / crests) * width
    shape.quadraticCurveTo((x0 + x1) * 0.5, height * (i % 2 === 0 ? 1.1 : 0.85), x1, height * 0.22)
  }
  shape.lineTo(hw, 0)
  shape.closePath()
  const bounds = getShapeBounds(shape)
  const tex = makeWatercolorTexture(`wave_${seed % 3}`, 256, 64, (k, w, h) => {
    paintWatercolorBase(k, w, h, '#69bce0', seed, '#ffffff')
    k.fillStyle = 'rgba(255,253,248,0.75)'
    k.fillRect(0, 0, w, 14)
    strokeShapeContour(k, shape, w, h, bounds, { inkColor: 'rgba(36, 78, 112, 0.55)', lineWidth: 4 })
  })
  return makeDieCutStandee(shape, watercolorMat(tex, { roughness: 0.7 }), {
    thickness: 0.04,
    bevel: 0.006,
    hinge: false,
    shadowScale: [width * 1.02, 0.16],
  })
}

/** 夏午海港专属：条纹遮阳伞 */
export function makePaperUmbrella(colorHex = '#e0583a', scale = 1) {
  const g = new THREE.Group()
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.52 * scale, 6), paperMat(0xf5ecdc))
  pole.position.y = 0.26 * scale
  const top = new THREE.Mesh(
    new THREE.ConeGeometry(0.32 * scale, 0.18 * scale, 8),
    getWatercolorRoofMat(colorHex, 12),
  )
  top.position.y = 0.52 * scale
  top.castShadow = true
  addContactShadow(g, 0.56 * scale, 0.56 * scale, 0.012, 0.45)
  g.add(pole, top)
  return g
}

/** 秋暮水乡专属：带船头暖灯的乌篷船 */
export function makePaperAwningBoat(seed = 1) {
  const g = new THREE.Group()
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.36), paperMat(0x5c3c28))
  hull.position.y = 0.07
  hull.castShadow = true
  const awning = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.54, 10, 1, false, 0, Math.PI),
    getWatercolorRoofMat('#332c30', 30 + seed),
  )
  awning.rotation.z = Math.PI / 2
  awning.rotation.y = Math.PI / 2
  awning.position.set(0, 0.14, 0)
  const bowLamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), glowMat(0xffae42, 2.2))
  bowLamp.position.set(0.56, 0.2, 0)
  addContactShadow(g, 1.35, 0.5, 0.01, 0.48)
  g.add(hull, awning, bowLamp)
  return g
}

/** 冬夜雪国专属：厚卡纸小雪人剪影 */
export function makePaperSnowman(scale = 1) {
  const shape = new THREE.Shape()
  shape.moveTo(-0.18 * scale, 0)
  shape.quadraticCurveTo(-0.24 * scale, 0.16 * scale, -0.14 * scale, 0.28 * scale)
  shape.quadraticCurveTo(-0.18 * scale, 0.42 * scale, -0.09 * scale, 0.5 * scale)
  shape.lineTo(-0.12 * scale, 0.58 * scale)
  shape.lineTo(0.12 * scale, 0.58 * scale)
  shape.lineTo(0.09 * scale, 0.5 * scale)
  shape.quadraticCurveTo(0.18 * scale, 0.42 * scale, 0.14 * scale, 0.28 * scale)
  shape.quadraticCurveTo(0.24 * scale, 0.16 * scale, 0.18 * scale, 0)
  shape.closePath()
  const bounds = getShapeBounds(shape)
  const tex = makeWatercolorTexture('snowman_paper', 128, 192, (k, w, h) => {
    paintWatercolorBase(k, w, h, '#f5faff', 99)
    // 红色围巾与帽子
    k.fillStyle = '#d6452e'
    k.fillRect(w * 0.22, h * 0.46, w * 0.56, h * 0.08)
    k.fillStyle = '#2d3748'
    k.fillRect(w * 0.24, h * 0.02, w * 0.52, h * 0.14)
    // 纽扣与胡萝卜鼻
    k.fillStyle = '#e87a2c'
    k.fillRect(w * 0.48, h * 0.3, 14, 6)
    strokeShapeContour(k, shape, w, h, bounds, { lineWidth: 6 })
  })
  return makeDieCutStandee(shape, watercolorMat(tex), {
    thickness: 0.045,
    bevel: 0.006,
    hinge: false,
    shadowScale: [0.46 * scale, 0.24 * scale],
  })
}

/** 通用微缩暖光路灯 */
export function makePaperLampPost(height = 0.85, glowHex = 0xffcf66) {
  const g = new THREE.Group()
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, height, 6), paperMat(0x3a322d))
  pole.position.y = height * 0.5
  const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), glowMat(glowHex, 2.4))
  head.position.y = height + 0.04
  addContactShadow(g, 0.26, 0.26, 0.012, 0.45)
  g.add(pole, head)
  return g
}
