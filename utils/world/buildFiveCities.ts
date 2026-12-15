import * as THREE from 'three'
import { clamp, outBack, smoother, smoothstep, TAU } from '~/utils/fx'
import {
  getCityWindowTexture,
  getClockFaceMat,
  getNeonSignMat,
  getPaperBumpTexture,
  getPaperFiberTexture,
  getTerrainPaperMat,
  getWaterPaperMat,
  getWatercolorRoofMat,
  glowMat,
  makeMesh,
  makeWatercolorTexture,
  paintWatercolorBase,
  paperMat,
  watercolorMat,
} from './materials'
import {
  addContactShadow,
  makeDieCutStandee,
  makeFoldedGableHouse,
  makePaperAwningBoat,
  makePaperBush,
  makePaperFence,
  makePaperLampPost,
  makePaperMountainRidge,
  makePaperProp,
  makePaperSnowman,
  makePaperTerrainLayer,
  makePaperTree,
  makePaperUmbrella,
  makePaperWaveStrip,
} from './paperCraft'

export interface PopItem {
  obj: THREE.Object3D
  delay: number
  baseY: number
  baseRotX: number
  mode?: 'hinge' | 'flat'
}

export interface CityWorld {
  id: string
  group: THREE.Group
  setReveal(p: number): void
  update(t: number, dt: number): void
}

/**
 * 丝滑零割裂 Pop-up Book 折纸铰链控制器 V2：
 * - 彻底取消突兀缩放（全程保持 1:1 真实卡纸物理尺寸）
 * - 地形底层贴合书页平滑浮现；所有立体卡纸与折纸建筑严格绕底边折痕 (-89° → 0°) 优雅翻起，
 *   折叠收平瞬间微沉入书页折缝 (-0.045)，绝不闪烁、绝不与翻页穿模！
 */
function createPopController(group: THREE.Group, items: PopItem[]) {
  return (p: number) => {
    const clamped = clamp(p, 0, 1)
    group.visible = clamped > 0.002
    if (!group.visible) return

    for (let i = 0; i < items.length; i++) {
      const it = items[i]
      const lp = clamp((clamped - it.delay) / Math.max(0.28, 1 - it.delay), 0, 1)
      const sm = smoother(lp)

      if (it.mode === 'flat') {
        it.obj.visible = lp > 0.004
        if (!it.obj.visible) continue
        it.obj.scale.set(1, Math.max(0.02, sm), 1)
        it.obj.position.y = it.baseY - (1 - sm) * 0.05
        it.obj.rotation.x = it.baseRotX
      } else {
        it.obj.visible = lp > 0.004
        if (!it.obj.visible) continue
        const settle = lp >= 0.995 ? 1 : Math.min(1.032, outBack(lp))
        const foldRad = (1 - settle) * -1.55
        it.obj.rotation.x = it.baseRotX + foldRad
        // 保持真实物理比例，仅在贴平书页最后 22% 柔和沉入折缝避免穿模
        const tuck = (1 - smoothstep(0, 0.22, lp)) * 0.055
        it.obj.scale.set(1, 1, 1)
        it.obj.position.y = it.baseY - tuck
      }
    }
  }
}

/* ══════════════════════════════════════════════════════════════════
   CITY 01 · 春晨 · 樱谷纸艺村 (Spring Blossom Village)
   水彩草丘 + 溪流石桥 + 转动木水车 + 旋转木风车 + 6 栋石基花箱双坡小屋
   + 野花丛/石井/草垛/木牌/栅栏 + 14 棵精绘描边树林 + 折纸飞鸟
   ══════════════════════════════════════════════════════════════════ */
/**
 * V34 高性能预采样轨道查找表（O(1) 线性插值，零每帧堆分配、零弧长二分搜索）
 */
function createCurveLUT(curve: THREE.CatmullRomCurve3, samples = 192, closed = true) {
  const pts: THREE.Vector3[] = new Array(samples)
  const tans: THREE.Vector3[] = new Array(samples)
  const denom = closed ? samples : samples - 1
  for (let i = 0; i < samples; i++) {
    const u = i / denom
    pts[i] = curve.getPointAt(u)
    tans[i] = curve.getTangentAt(u).normalize()
  }
  return {
    sample(uRaw: number, outPos: THREE.Vector3, outTan: THREE.Vector3) {
      const u = closed ? ((uRaw % 1) + 1) % 1 : clamp(uRaw, 0, 1)
      const f = u * denom
      const i0 = Math.min(samples - 1, Math.floor(f))
      const i1 = closed ? (i0 + 1) % samples : Math.min(samples - 1, i0 + 1)
      const alpha = f - i0
      outPos.lerpVectors(pts[i0], pts[i1], alpha)
      outTan.lerpVectors(tans[i0], tans[i1], alpha).normalize()
    },
  }
}

export function buildSpringVillage(): CityWorld {
  const group = new THREE.Group()
  const items: PopItem[] = []
  const reg = (obj: THREE.Object3D, delay: number, mode: 'hinge' | 'flat' = 'hinge') => {
    group.add(obj)
    items.push({ obj, delay, baseY: obj.position.y, baseRotX: obj.rotation.x, mode })
  }

  // 1. 叠层水彩草地等高卡纸（完整饱满铺展在摊开书页上，无裸露断块）
  const meadowBase = makePaperTerrainLayer(
    [
      [-6.9, -3.9], [-2.4, -4.35], [3.6, -4.2], [6.9, -3.1],
      [6.85, 2.9], [2.6, 4.15], [-3.3, 4.1], [-6.85, 2.85],
    ],
    0.11,
    getTerrainPaperMat('#9cb867', 11, '#b8cc7c'),
  )
  meadowBase.position.set(0, 0.13, 0)
  reg(meadowBase, 0.0, 'flat')

  const hillLeft = makePaperTerrainLayer(
    [[-5.4, -2.8], [-1.5, -3.2], [-0.8, -0.4], [-3.6, 0.4], [-5.6, -0.9]],
    0.12,
    getTerrainPaperMat('#8fae5c', 17, '#a7c270'),
  )
  hillLeft.position.set(0, 0.24, 0)
  reg(hillLeft, 0.02, 'flat')

  const hillRight = makePaperTerrainLayer(
    [[1.0, -3.1], [2.62, -2.85], [2.42, -0.75], [1.90, 0.15], [0.95, -1.2]],
    0.12,
    getTerrainPaperMat('#95b262', 23, '#b2c778'),
  )
  hillRight.position.set(0, 0.24, 0)
  reg(hillRight, 0.03, 'flat')

  // 2. 乡间米白小路 + 有机曲线水彩溪流（100% 严丝合缝收束在草地画布内部）+ 石拱桥 + 3/4 正视精雕木水车
  const pathStrip = makeMesh(
    new THREE.BoxGeometry(5.4, 0.032, 0.50),
    getTerrainPaperMat('#efe4c8', 31, '#dfd0aa'),
    false,
    true,
    'none',
  )
  pathStrip.position.set(-0.55, 0.258, 1.50)
  pathStrip.rotation.y = -0.06
  reg(pathStrip, 0.04, 'flat')

  // 用与草地同源的有机折纸多边形裁切小溪，前后河口精准贴合 meadowBase 的贝塞尔弧线边缘（仅内缩 0.015，齐平无缝收口且绝不溢出）
  const stream = makePaperTerrainLayer(
    [
      [3.16, -4.081],
      [3.48, -4.037],
      [3.84, -3.979],
      [4.16, -3.919],
      [4.12, -3.55],
      [4.04, -2.1],
      [3.76, -0.55],
      [3.56, 1.25],
      [3.36, 2.75],
      [3.25, 3.52],
      [3.22, 3.855],
      [2.88, 3.909],
      [2.5, 3.961],
      [2.14, 4.002],
      [2.19, 3.62],
      [2.28, 2.75],
      [2.44, 1.25],
      [2.64, -0.55],
      [2.94, -2.1],
      [3.12, -3.65],
    ],
    0.036,
    getWaterPaperMat('#8ec5d9', 15),
  )
  stream.position.set(0, 0.244, 0)
  reg(stream, 0.04, 'flat')

  const bridgeShape = new THREE.Shape()
  bridgeShape.moveTo(-1.05, 0)
  bridgeShape.lineTo(-1.05, 0.46)
  bridgeShape.quadraticCurveTo(0, 0.96, 1.05, 0.46)
  bridgeShape.lineTo(1.05, 0)
  bridgeShape.lineTo(0.62, 0)
  bridgeShape.quadraticCurveTo(0, 0.62, -0.62, 0)
  bridgeShape.closePath()
  const bridgeTex = makeWatercolorTexture('spring_bridge2', 256, 128, (k, w, h) => {
    paintWatercolorBase(k, w, h, '#e2d2b5', 44, '#c2ad88')
    k.strokeStyle = 'rgba(54,40,26,0.52)'
    k.lineWidth = 3.5
    for (let x = 20; x < w; x += 28) {
      k.beginPath(); k.moveTo(x, 0); k.lineTo(x, h); k.stroke()
    }
  })
  const bridgeGroup = new THREE.Group()
  const bridge = makeDieCutStandee(bridgeShape, watercolorMat(bridgeTex), {
    thickness: 0.48,
    bevel: 0.012,
    hinge: false,
    shadowScale: [2.2, 0.72],
  })
  bridgeGroup.add(bridge)
  // 石拱桥两侧木质桥栏立柱与扶手
  for (const bz of [-0.22, 0.22]) {
    for (const [px, py] of [[-0.82, 0.56], [0, 0.84], [0.82, 0.56]]) {
      const bPost = makeMesh(new THREE.BoxGeometry(0.05, 0.28, 0.05), paperMat(0x7c5334))
      bPost.position.set(px, py, bz)
      bridgeGroup.add(bPost)
    }
  }
  bridgeGroup.position.set(3.0, 0.25, 1.25)
  bridgeGroup.rotation.y = -0.22
  reg(bridgeGroup, 0.14)

  // 前景村道旁精雕田园木推车（带辐条大木轮、木栏板、牵引车辕、金黄草垛与鲜花木箱）
  const cart = new THREE.Group()
  const woodMain = getTerrainPaperMat('#b97a42', 83, '#9a602e')
  const woodDark = paperMat(0x5e3b20)
  const woodLight = getTerrainPaperMat('#d49a5d', 86, '#ba7e42')
  // 车厢底板与四面木栅栏
  const cartFloor = makeMesh(new THREE.BoxGeometry(0.96, 0.08, 0.58), woodDark, true, true, 'dark')
  cartFloor.position.y = 0.29
  cart.add(cartFloor)
  for (const sz of [-0.27, 0.27]) {
    const sideRailBot = makeMesh(new THREE.BoxGeometry(0.96, 0.11, 0.05), woodMain, true, false, 'dark')
    sideRailBot.position.set(0, 0.39, sz)
    const sideRailTop = makeMesh(new THREE.BoxGeometry(0.96, 0.08, 0.05), woodLight, true, false, 'dark')
    sideRailTop.position.set(0, 0.54, sz)
    cart.add(sideRailBot, sideRailTop)
    for (const sx of [-0.43, -0.14, 0.14, 0.43]) {
      const post = makeMesh(new THREE.BoxGeometry(0.055, 0.29, 0.055), woodDark, true, false, 'dark')
      post.position.set(sx, 0.45, sz)
      cart.add(post)
    }
  }
  for (const sx of [-0.46, 0.46]) {
    const endBoard = makeMesh(new THREE.BoxGeometry(0.055, 0.25, 0.56), woodMain, true, false, 'dark')
    endBoard.position.set(sx, 0.43, 0)
    cart.add(endBoard)
  }
  // 两根牵引木车辕 + 车头支脚
  for (const hz of [-0.18, 0.18]) {
    const shaft = makeMesh(new THREE.BoxGeometry(0.62, 0.055, 0.055), woodDark, true, false, 'dark')
    shaft.position.set(0.74, 0.28, hz)
    shaft.rotation.z = -0.14
    cart.add(shaft)
  }
  const restLeg = makeMesh(new THREE.BoxGeometry(0.05, 0.24, 0.36), woodDark)
  restLeg.position.set(0.42, 0.14, 0)
  cart.add(restLeg)
  // 双侧带 6 根辐条与黄铜轮毂的大木轮
  const axle = makeMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.72, 8), woodDark)
  axle.rotation.x = Math.PI / 2
  axle.position.set(-0.04, 0.24, 0)
  cart.add(axle)
  const hubMat = paperMat(0xdca846)
  for (const cz of [-0.34, 0.34]) {
    const wGrp = new THREE.Group()
    wGrp.position.set(-0.04, 0.24, cz)
    const rim = makeMesh(new THREE.TorusGeometry(0.22, 0.038, 7, 16), woodDark, true, false, 'dark')
    const hub = makeMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 10), hubMat)
    hub.rotation.x = Math.PI / 2
    wGrp.add(rim, hub)
    for (let sp = 0; sp < 3; sp++) {
      const spoke = makeMesh(new THREE.BoxGeometry(0.034, 0.42, 0.028), woodMain)
      spoke.rotation.z = (sp * Math.PI) / 3
      wGrp.add(spoke)
    }
    cart.add(wGrp)
  }
  // 车厢满载：金黄麦草捆 + 樱花果蔬花篮
  const hayLoad = makeMesh(new THREE.BoxGeometry(0.46, 0.24, 0.44), getTerrainPaperMat('#e5be60', 91, '#cfa042'), true, false, 'dark')
  hayLoad.position.set(-0.18, 0.48, 0)
  hayLoad.rotation.z = 0.06
  const crate = makeMesh(new THREE.BoxGeometry(0.32, 0.2, 0.38), woodLight, true, false, 'dark')
  crate.position.set(0.22, 0.46, 0)
  cart.add(hayLoad, crate)
  const bloomColors = [0xe86b58, 0xf2b949, 0xf4a4b4, 0x6ea85c]
  for (let fi = 0; fi < 4; fi++) {
    const fl = makeMesh(new THREE.DodecahedronGeometry(0.095, 0), paperMat(bloomColors[fi]), true, false, 'dark')
    fl.position.set(0.15 + (fi % 2) * 0.14, 0.61 + (fi === 0 ? 0.03 : 0), -0.09 + Math.floor(fi / 2) * 0.18)
    cart.add(fl)
  }
  addContactShadow(cart, 1.42, 0.92, 0.015, 0.58)
  cart.position.set(-1.72, 0.27, 1.24)
  cart.rotation.y = 0.26
  reg(cart, 0.21)

  // 两座农舍屋顶实体红砖石烟囱 + 立体层次清晰的袅袅白纸炊烟
  const smokePuffs: Array<{ m: THREE.Mesh; baseX: number; baseY: number; baseZ: number; ph: number }> = []
  const chimneySpecs = [
    { x: -0.06, y: 1.05, z: -1.32 }, // 中央大屋屋顶烟囱
    { x: -0.28, y: 0.96, z: 0.88 },  // 前排小屋屋顶烟囱（近景清晰可见）
  ]
  const brickMat = getTerrainPaperMat('#a85b44', 52, '#8b4532')
  const capMat = paperMat(0x6b4735)
  const puffMat = paperMat(0xfffaf2)
  chimneySpecs.forEach((ch, ci) => {
    const chGrp = new THREE.Group()
    const stack = makeMesh(new THREE.BoxGeometry(0.26, 0.62, 0.26), brickMat, true, false, 'dark')
    stack.position.y = 0.31
    const collar = makeMesh(new THREE.BoxGeometry(0.34, 0.09, 0.34), capMat, true, false, 'dark')
    collar.position.y = 0.63
    const flue = makeMesh(new THREE.CylinderGeometry(0.075, 0.09, 0.16, 8), paperMat(0xc46b4c), true, false, 'dark')
    flue.position.y = 0.74
    chGrp.add(stack, collar, flue)
    chGrp.position.set(ch.x, ch.y, ch.z)
    reg(chGrp, 0.16 + ci * 0.02)

    for (let si = 0; si < 4; si++) {
      const puff = makeMesh(new THREE.DodecahedronGeometry(0.11 + si * 0.032, 1), puffMat, false, false, 'none')
      const py = ch.y + 0.88 + si * 0.24
      puff.position.set(ch.x + si * 0.06, py, ch.z - si * 0.03)
      reg(puff, 0.22 + si * 0.02, 'flat')
      smokePuffs.push({ m: puff, baseX: ch.x, baseY: ch.y + 0.86, baseZ: ch.z, ph: si * 0.25 + ci * 0.5 })
    }
  })

  // 溪畔精雕转动木水车（双轮辋 + 8 辐条 + 8 宽木水斗 + 黄铜轮轴 + A 字木支架 + 石砌岸墩 + 水花涟漪）
  const waterwheelGroup = new THREE.Group()
  const wwWoodDark = paperMat(0x5e3b22)
  const wwWoodMid = getTerrainPaperMat('#8f5d38', 74, '#734828')
  const wwWoodLight = getTerrainPaperMat('#b9824f', 75, '#9c6a3c')
  const wwBrass = paperMat(0xdca846)

  const wwWheel = new THREE.Group()
  wwWheel.position.set(0, 0.48, 0.06)
  // 前后双层木轮辋（立体厚度一目了然）
  for (const rz of [-0.11, 0.11]) {
    const rim = makeMesh(new THREE.TorusGeometry(0.46, 0.036, 7, 20), wwWoodDark, true, false, 'dark')
    rim.position.z = rz
    wwWheel.add(rim)
  }
  // 8 根径向辐条 + 8 片横向宽木水斗（戽水叶片）
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    if (i < 4) {
      for (const rz of [-0.09, 0.09]) {
        const spoke = makeMesh(new THREE.BoxGeometry(0.044, 0.88, 0.028), wwWoodMid, true, false, 'dark')
        spoke.rotation.z = a
        spoke.position.z = rz
        wwWheel.add(spoke)
      }
    }
    const bucket = makeMesh(new THREE.BoxGeometry(0.042, 0.16, 0.26), wwWoodLight, true, false, 'dark')
    bucket.position.set(Math.cos(a) * 0.44, Math.sin(a) * 0.44, 0)
    bucket.rotation.z = a
    wwWheel.add(bucket)
  }
  // 中心木轴与黄铜轴帽
  const wwAxle = makeMesh(new THREE.CylinderGeometry(0.065, 0.065, 0.44, 10), wwWoodDark, true, false, 'dark')
  wwAxle.rotation.x = Math.PI / 2
  wwAxle.position.z = -0.06
  const wwHubCap = makeMesh(new THREE.CylinderGeometry(0.088, 0.088, 0.06, 10), wwBrass, true, false, 'dark')
  wwHubCap.rotation.x = Math.PI / 2
  wwHubCap.position.z = 0.14
  wwWheel.add(wwAxle, wwHubCap)

  // 后侧 A 字双斜撑木支架 + 石砌水车基座（紧贴溪岸，正面完全不遮挡轮盘）
  const wwBase = makeMesh(new THREE.BoxGeometry(0.56, 0.18, 0.28), getTerrainPaperMat('#b8ae9c', 73, '#9c927f'), true, true, 'dark')
  wwBase.position.set(0, 0.09, -0.22)
  const wwLegL = makeMesh(new THREE.BoxGeometry(0.07, 0.56, 0.08), wwWoodDark, true, false, 'dark')
  wwLegL.position.set(-0.14, 0.34, -0.22)
  wwLegL.rotation.z = -0.24
  const wwLegR = makeMesh(new THREE.BoxGeometry(0.07, 0.56, 0.08), wwWoodDark, true, false, 'dark')
  wwLegR.position.set(0.14, 0.34, -0.22)
  wwLegR.rotation.z = 0.24
  const wwBeam = makeMesh(new THREE.BoxGeometry(0.26, 0.08, 0.24), wwWoodMid, true, false, 'dark')
  wwBeam.position.set(0, 0.49, -0.15)
  // 轮底白色水花涟漪（紧贴蓝色水面，表现叶片拨水效果）
  const wwFoam1 = makeMesh(new THREE.BoxGeometry(0.54, 0.022, 0.28), paperMat(0xf4fbff), false, false, 'none')
  wwFoam1.position.set(0, 0.056, 0.08)
  const wwFoam2 = makeMesh(new THREE.BoxGeometry(0.32, 0.018, 0.18), paperMat(0xe2f5ff), false, false, 'none')
  wwFoam2.position.set(0.18, 0.052, 0.22)
  waterwheelGroup.add(wwWheel, wwBase, wwLegL, wwLegR, wwBeam, wwFoam1, wwFoam2)

  // 3/4 正侧向黄金视角摆放：完整展现圆形轮盘、辐条与水斗，同时下缘浸入蓝色溪流中转动
  waterwheelGroup.position.set(2.96, 0.25, -0.52)
  waterwheelGroup.rotation.y = -0.52
  reg(waterwheelGroup, 0.16)

  // 3. 后景两层波浪灰绿厚卡纸山脊
  const ridgeBack = makePaperMountainRidge(11.6, 2.25, '#8f9c82', 5, { thickness: 0.11 })
  ridgeBack.position.set(-0.2, 0.24, -3.55)
  reg(ridgeBack, 0.05)

  const ridgeMid = makePaperMountainRidge(9.2, 1.55, '#9eab8c', 9, { thickness: 0.095 })
  ridgeMid.position.set(0.35, 0.26, -2.85)
  reg(ridgeMid, 0.08)

  // 4. 6 栋石基花箱双坡折纸木屋
  const cottages = [
    { x: -0.35, y: 0.25, z: -1.35, w: 1.32, h: 0.88, d: 1.05, roof: '#dc582c', rot: 0.08, seed: 1 },
    { x: -2.45, y: 0.36, z: -0.95, w: 1.18, h: 0.82, d: 0.96, roof: '#d65128', rot: 0.24, seed: 2 },
    { x: 1.75, y: 0.36, z: -1.15, w: 1.15, h: 0.8, d: 0.94, roof: '#dfa032', rot: -0.22, seed: 3 },
    { x: -0.55, y: 0.25, z: 0.85, w: 1.12, h: 0.78, d: 0.92, roof: '#dd5c30', rot: -0.06, seed: 4 },
    { x: -3.55, y: 0.25, z: 1.25, w: 1.02, h: 0.74, d: 0.86, roof: '#c8543a', rot: 0.32, seed: 5 },
    { x: 4.35, y: 0.25, z: -0.65, w: 1.0, h: 0.72, d: 0.84, roof: '#6f9664', rot: -0.36, seed: 6 },
  ]
  cottages.forEach((c, idx) => {
    const house = makeFoldedGableHouse({
      w: c.w,
      h: c.h,
      d: c.d,
      roofHex: c.roof,
      wallHex: '#f5ecd9',
      seed: c.seed * 7,
      style: 'village',
    })
    house.position.set(c.x, c.y, c.z)
    house.rotation.y = c.rot
    reg(house, 0.1 + idx * 0.025)
  })

  // 村庄广场小石井
  const well = new THREE.Group()
  const wellBase = makeMesh(new THREE.CylinderGeometry(0.24, 0.28, 0.32, 8), getTerrainPaperMat('#b8ae9c', 77))
  wellBase.position.y = 0.16
  const wellRoof = makeMesh(new THREE.ConeGeometry(0.36, 0.28, 4), getWatercolorRoofMat('#c95632', 79))
  wellRoof.rotation.y = Math.PI / 4
  wellRoof.position.y = 0.72
  for (const sx of [-0.18, 0.18]) {
    const p = makeMesh(new THREE.BoxGeometry(0.04, 0.42, 0.04), paperMat(0x6b472e))
    p.position.set(sx, 0.44, 0)
    well.add(p)
  }
  addContactShadow(well, 0.75, 0.75, 0.014, 0.5)
  well.add(wellBase, wellRoof)
  well.position.set(0.85, 0.25, 0.25)
  reg(well, 0.18)

  // 5. 核心动态地标：手绘卡纸木风车
  const windmill = new THREE.Group()
  const wmTower = makeMesh(new THREE.CylinderGeometry(0.36, 0.68, 2.25, 8), getTerrainPaperMat('#f5ecd9', 71, '#e8d8ba'))
  wmTower.position.y = 1.12
  const wmCap = makeMesh(new THREE.ConeGeometry(0.52, 0.68, 8), getWatercolorRoofMat('#d4522c', 18))
  wmCap.position.y = 2.55
  const wmDoor = makeMesh(new THREE.BoxGeometry(0.28, 0.52, 0.08), paperMat(0x7c4c2e))
  wmDoor.position.set(0, 0.26, 0.64)

  const blades = new THREE.Group()
  blades.position.set(0, 2.08, 0.48)
  const hub = makeMesh(new THREE.CylinderGeometry(0.12, 0.12, 0.18, 10), paperMat(0xc7452a))
  hub.rotation.x = Math.PI / 2
  blades.add(hub)
  const sailMat = getTerrainPaperMat('#fbf4e2', 88, '#eadcb9')
  for (let b = 0; b < 4; b++) {
    const arm = new THREE.Group()
    arm.rotation.z = (b * Math.PI) / 2
    const spar = makeMesh(new THREE.BoxGeometry(0.07, 1.48, 0.05), paperMat(0x744d32))
    spar.position.y = 0.74
    const sail = makeMesh(new THREE.BoxGeometry(0.36, 1.12, 0.035), sailMat)
    sail.position.set(0.18, 0.82, 0.02)
    arm.add(spar, sail)
    blades.add(arm)
  }
  addContactShadow(windmill, 1.65, 1.65, 0.014, 0.62)
  windmill.add(wmTower, wmCap, wmDoor, blades)
  windmill.position.set(-4.25, 0.36, -1.65)
  windmill.rotation.y = 0.42
  reg(windmill, 0.13)

  // 6. 14 棵精绘深墨描边树林
  const treeSpecs: Array<['leafy' | 'sakura' | 'cypress', number, number, number, number, number]> = [
    ['leafy', -3.6, 0.36, -0.35, 1.15, 0.12],
    ['cypress', -3.05, 0.36, 0.25, 0.95, 0.05],
    ['leafy', -1.45, 0.25, -0.2, 1.2, -0.1],
    ['leafy', 0.65, 0.25, -0.45, 1.32, 0.18],
    ['leafy', 4.15, 0.25, 0.98, 1.08, -0.15],
    ['cypress', 4.38, 0.25, -0.15, 0.92, -0.08],
    ['sakura', -1.85, 0.25, -2.05, 1.1, 0.06],
    ['sakura', 1.25, 0.36, -2.1, 1.05, -0.12],
    ['sakura', 4.65, 0.25, 0.95, 1.08, -0.2],
    ['sakura', -4.75, 0.25, 0.65, 1.02, 0.16],
    ['cypress', -2.75, 0.36, -2.15, 0.88, 0.04],
    ['leafy', -0.95, 0.25, 2.05, 0.96, 0.1],
    ['leafy', 1.85, 0.25, 2.25, 1.02, -0.14],
    ['cypress', 4.95, 0.25, -1.6, 0.95, -0.1],
  ]
  treeSpecs.forEach(([kind, x, y, z, sc, rot], idx) => {
    const tr = makePaperTree(kind, sc, idx + 3)
    tr.position.set(x, y, z)
    tr.rotation.y = rot
    reg(tr, 0.16 + (idx % 6) * 0.025)
  })

  // 7. 灌木、野花丛、木栅栏、草垛、木牌
  const bushes: Array<[number, number, number, number]> = [
    [-2.15, 0.25, 1.05, 1.0], [-1.4, 0.25, 1.45, 0.85], [1.05, 0.25, 1.2, 1.05],
    [2.15, 0.25, 1.05, 0.9], [3.85, 0.25, 2.35, 0.95], [-4.35, 0.25, 2.1, 0.9],
  ]
  bushes.forEach(([x, y, z, s], i) => {
    const b = makePaperBush(s, i + 1)
    b.position.set(x, y, z)
    b.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.14
    reg(b, 0.22 + (i % 4) * 0.02)
  })

  const flowerSpots: Array<[number, number, number]> = [
    [-1.1, 0.25, 0.25], [1.45, 0.25, 1.65], [-2.7, 0.25, 2.35], [4.1, 0.25, 0.45],
  ]
  flowerSpots.forEach(([x, y, z], i) => {
    const fl = makePaperProp('flowers', 0.95, i + 3)
    fl.position.set(x, y, z)
    reg(fl, 0.24 + i * 0.015)
  })

  const fences: Array<[number, number, number, number, number]> = [
    [-1.95, 0.25, 1.95, 1.35, 0.08], [0.65, 0.25, 1.9, 1.4, -0.18], [1.72, 0.25, 2.65, 1.15, 0.06],
  ]
  fences.forEach(([x, y, z, w, rot], i) => {
    const f = makePaperFence(w, 0.34, i + 2)
    f.position.set(x, y, z)
    f.rotation.y = rot
    reg(f, 0.24 + i * 0.02)
  })

  const hay = makePaperProp('hay', 1.05, 1)
  hay.position.set(-3.15, 0.25, 1.75)
  hay.rotation.y = 0.2
  reg(hay, 0.25)

  const sign = makePaperProp('sign', 1.0, 2)
  sign.position.set(0.32, 0.25, 1.15)
  sign.rotation.y = -0.15
  reg(sign, 0.26)

  // 8. 折纸飞鸟
  const birds: Array<{ g: THREE.Group; r: number; h: number; sp: number; ph: number }> = []
  for (let i = 0; i < 3; i++) {
    const bg = new THREE.Group()
    const wingL = makeMesh(new THREE.ConeGeometry(0.16, 0.48, 3), paperMat(0xfffdf8), true, false, 'dark')
    wingL.rotation.z = Math.PI / 2
    wingL.position.x = -0.2
    const wingR = makeMesh(new THREE.ConeGeometry(0.16, 0.48, 3), paperMat(0xf0e4ce), true, false, 'dark')
    wingR.rotation.z = -Math.PI / 2
    wingR.position.x = 0.2
    bg.add(wingL, wingR)
    bg.position.set(0, 3.4 + i * 0.42, 0)
    reg(bg, 0.26 + i * 0.03)
    birds.push({ g: bg, r: 2.3 + i * 1.05, h: 3.3 + i * 0.48, sp: 0.55 + i * 0.14, ph: i * 2.1 })
  }

  return {
    id: 'spring',
    group,
    setReveal: createPopController(group, items),
    update(t) {
      blades.rotation.z = -t * 1.15
      wwWheel.rotation.z = -t * 1.45
      for (const sp of smokePuffs) {
        const cyc = (t * 0.32 + sp.ph) % 1
        sp.m.position.y = sp.baseY + cyc * 0.92
        sp.m.position.x = sp.baseX + cyc * 0.32 + Math.sin(t * 1.8 + sp.ph * 6) * 0.05
        sp.m.position.z = sp.baseZ - cyc * 0.14
        const sc = cyc < 0.15 ? (cyc / 0.15) * 0.78 : cyc > 0.78 ? ((1 - cyc) / 0.22) * 1.25 : 0.78 + ((cyc - 0.15) / 0.63) * 0.52
        sp.m.scale.setScalar(Math.max(0.05, sc))
      }
      for (const b of birds) {
        const a = t * b.sp + b.ph
        b.g.position.set(Math.cos(a) * b.r, b.h + Math.sin(t * 2.4 + b.ph) * 0.22, Math.sin(a) * b.r * 0.7)
        b.g.rotation.y = -a
      }
    },
  }
}

/* ══════════════════════════════════════════════════════════════════
   CITY 02 · 夏午 · 蔚蓝海港浮城 (Summer Harbor Citadel · V28 宏观史诗精修版)
   圣托里尼白墙蓝顶海港大风车（旋转六翼风帆） + 三拱蓝白钟楼牌坊（摆动金钟）
   + 码头停泊双帆木游艇 + 宏观红白港口吊机（大幅摆动金货箱） + 放大版条纹热气球
   + 高对比折纸海鸥群 + 蓝顶穹顶别墅与大号遮阳伞露台
   ══════════════════════════════════════════════════════════════════ */
export function buildSummerHarbor(): CityWorld {
  const group = new THREE.Group()
  const items: PopItem[] = []
  const reg = (obj: THREE.Object3D, delay: number, mode: 'hinge' | 'flat' = 'hinge') => {
    group.add(obj)
    items.push({ obj, delay, baseY: obj.position.y, baseRotX: obj.rotation.x, mode })
  }

  // 1. 多层水彩地中海海域 + 暖沙浅滩 + 三级石灰岩叠层悬崖
  const sea = makePaperTerrainLayer(
    [[-6.7, -3.9], [0, -4.1], [6.7, -3.9], [6.7, 3.7], [0, 3.9], [-6.7, 3.7]],
    0.09,
    getWaterPaperMat('#42a3d6', 21),
  )
  sea.position.set(0, 0.14, 0)
  reg(sea, 0.0, 'flat')

  const beachCove = makePaperTerrainLayer(
    [[-6.1, 0.3], [-2.1, 0.9], [-1.3, 1.95], [-3.8, 2.25], [-6.2, 1.55]],
    0.12,
    getTerrainPaperMat('#f6e7c6', 29, '#ebd5aa'),
  )
  beachCove.position.set(0, 0.22, 0)
  reg(beachCove, 0.015, 'flat')

  const cliffL1 = makePaperTerrainLayer(
    [[-6.1, -3.3], [-1.3, -3.2], [-0.9, 0.8], [-3.2, 1.5], [-6.0, 0.6]],
    0.38,
    getTerrainPaperMat('#f0e3c9', 32, '#e0ceb2'),
  )
  cliffL1.position.set(0, 0.22, 0)
  reg(cliffL1, 0.02, 'flat')

  const cliffL2 = makePaperTerrainLayer(
    [[-5.5, -2.9], [-2.0, -2.8], [-1.8, -0.5], [-4.8, -0.2]],
    0.42,
    getTerrainPaperMat('#e7d8ba', 35, '#d4c19e'),
  )
  cliffL2.position.set(0, 0.58, 0)
  reg(cliffL2, 0.04, 'flat')

  const cliffR = makePaperTerrainLayer(
    [[1.6, -2.7], [5.8, -2.5], [5.9, 1.1], [2.2, 1.2]],
    0.34,
    getTerrainPaperMat('#f1e4c9', 38, '#dfcba9'),
  )
  cliffR.position.set(0, 0.22, 0)
  reg(cliffR, 0.03, 'flat')

  // 两层后景水彩海湾远山剪影
  const seaRidgeFar = makePaperMountainRidge(12.2, 1.95, '#86b0c7', 24, { thickness: 0.095 })
  seaRidgeFar.position.set(0.1, 0.22, -3.62)
  reg(seaRidgeFar, 0.055)

  const seaRidgeNear = makePaperMountainRidge(8.4, 1.2, '#6997b0', 28, { thickness: 0.085 })
  seaRidgeNear.position.set(-1.35, 0.22, -3.18)
  reg(seaRidgeNear, 0.068)

  // 2. 层叠浪花剪纸条 + 海岸礁石
  const waves: Array<{ g: THREE.Group; bx: number; ph: number }> = []
  const waveSpecs: Array<[number, number, number]> = [
    [-1.4, 2.05, 3.0], [2.2, 3.1, 3.3], [-4.2, 3.2, 2.6], [0.2, 3.55, 2.8],
  ]
  waveSpecs.forEach(([x, z, w], i) => {
    const wv = makePaperWaveStrip(w, 0.3, i + 1)
    wv.position.set(x, 0.23, z)
    reg(wv, 0.2 + i * 0.02)
    waves.push({ g: wv, bx: x, ph: i * 1.9 })
  })

  for (const [rx, rz, rw, rh] of [[-5.2, 2.15, 0.62, 0.3], [4.9, 1.65, 0.68, 0.34], [-0.85, 1.35, 0.48, 0.25]] as Array<[number, number, number, number]>) {
    const rock = makeMesh(new THREE.DodecahedronGeometry(rw * 0.5, 0), getTerrainPaperMat('#cfc2ad', 39), false, true, 'none')
    rock.scale.set(1.2, rh / (rw * 0.5), 0.9)
    rock.position.set(rx, 0.24, rz)
    reg(rock, 0.1, 'flat')
  }

  // 3. 带入水木桩、系船缆绳、货箱与宏观红白港口大吊机的海港木码头
  const pierGroup = new THREE.Group()
  const pierDeck = makeMesh(new THREE.BoxGeometry(3.45, 0.1, 0.78), getTerrainPaperMat('#b88550', 41, '#9c6c3b'))
  pierDeck.position.set(0.95, 0.34, 1.35)
  pierGroup.add(pierDeck)
  for (const px of [-0.55, 0.2, 0.96, 1.72, 2.46]) {
    for (const pz of [1.04, 1.66]) {
      const stilt = makeMesh(new THREE.CylinderGeometry(0.055, 0.062, 0.28, 6), paperMat(0x5b422d))
      stilt.position.set(px, 0.22, pz)
      pierGroup.add(stilt)
    }
  }
  const bollardXs = [-0.35, 0.45, 1.25, 2.05]
  bollardXs.forEach((px, bi) => {
    const bollard = makeMesh(new THREE.CylinderGeometry(0.068, 0.078, 0.26, 6), paperMat(0x4b3828))
    bollard.position.set(px, 0.48, 1.64)
    pierGroup.add(bollard)
    if (bi < bollardXs.length - 1) {
      const ropeCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(px, 0.55, 1.64),
        new THREE.Vector3((px + bollardXs[bi + 1]) * 0.5, 0.44, 1.66),
        new THREE.Vector3(bollardXs[bi + 1], 0.55, 1.64),
      )
      pierGroup.add(new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 10, 0.018, 5, false), paperMat(0xdec69c)))
    }
  })
  const crate1 = makeMesh(new THREE.BoxGeometry(0.36, 0.3, 0.36), getWatercolorRoofMat('#d98d3c', 42))
  crate1.position.set(-0.08, 0.54, 1.25)
  const crate2 = makeMesh(new THREE.BoxGeometry(0.28, 0.26, 0.28), getWatercolorRoofMat('#c46834', 43))
  crate2.position.set(0.28, 0.52, 1.22); crate2.rotation.y = 0.32
  const barrel = makeMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.32, 8), paperMat(0x8e5932))
  barrel.position.set(0.02, 0.85, 1.24)
  pierGroup.add(crate1, crate2, barrel)
  addContactShadow(pierGroup, 3.7, 1.08, 0.235, 0.44)
  reg(pierGroup, 0.08, 'flat')

  // 宏观红白港口大吊机（高 2.15 单位，远景清晰可见大吊臂与摇摆黄金货箱！）
  const crane = new THREE.Group()
  const cBase = makeMesh(new THREE.BoxGeometry(0.46, 0.26, 0.46), getTerrainPaperMat('#4a3c32', 71))
  cBase.position.y = 0.13
  const cPost = makeMesh(new THREE.BoxGeometry(0.18, 1.72, 0.18), getWatercolorRoofMat('#cf4630', 72))
  cPost.position.y = 1.05
  const cCabin = makeMesh(new THREE.BoxGeometry(0.42, 0.36, 0.38), getTerrainPaperMat('#faf2e1', 73))
  cCabin.position.set(0.06, 1.48, 0)
  const cWin = makeMesh(new THREE.BoxGeometry(0.24, 0.18, 0.4), glowMat(0xffe7a0, 1.4), false, false, 'none')
  cWin.position.set(0.02, 1.5, 0)
  const cBoom = makeMesh(new THREE.BoxGeometry(0.14, 1.72, 0.14), getWatercolorRoofMat('#cf4630', 74))
  cBoom.position.set(-0.56, 2.02, 0); cBoom.rotation.z = 0.78
  const cStay = makeMesh(new THREE.CylinderGeometry(0.018, 0.018, 1.15, 5), paperMat(0x3a322a), false, false, 'none')
  cStay.position.set(-0.46, 2.15, 0); cStay.rotation.z = 1.25
  const craneSway = new THREE.Group()
  craneSway.position.set(-1.12, 2.52, 0)
  const cRope = makeMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.85, 5), paperMat(0x3a342c), false, false, 'none')
  cRope.position.y = -0.42
  const cCrate = makeMesh(new THREE.BoxGeometry(0.42, 0.36, 0.42), getWatercolorRoofMat('#ebb23a', 75))
  cCrate.position.y = -0.96
  const cBand = makeMesh(new THREE.BoxGeometry(0.45, 0.07, 0.45), paperMat(0x7c4824), false, false, 'none')
  cBand.position.y = -0.96
  craneSway.add(cRope, cCrate, cBand)
  crane.add(cBase, cPost, cCabin, cWin, cBoom, cStay, craneSway)
  crane.position.set(2.22, 0.39, 1.32)
  reg(crane, 0.14)

  // 4. 宏观视觉主角一：圣托里尼白墙蓝顶海港大风车（六翼白帆持续旋转，稳镇左崖顶！）
  const harborWindmill = new THREE.Group()
  const wmBase = makeMesh(new THREE.CylinderGeometry(0.56, 0.64, 0.24, 10), getTerrainPaperMat('#dfd1b8', 81))
  wmBase.position.y = 0.12
  const wmTower = makeMesh(new THREE.CylinderGeometry(0.44, 0.56, 1.72, 10), getTerrainPaperMat('#fcf8ef', 82, '#efe5d2'))
  wmTower.position.y = 1.08
  const wmRoof = makeMesh(new THREE.ConeGeometry(0.56, 0.78, 10), getWatercolorRoofMat('#2568b8', 83))
  wmRoof.position.y = 2.32
  const wmDoor = makeMesh(new THREE.BoxGeometry(0.24, 0.46, 0.08), getWatercolorRoofMat('#2a6ec0', 84))
  wmDoor.position.set(0, 0.44, 0.53)
  const wmWin = makeMesh(new THREE.BoxGeometry(0.18, 0.24, 0.08), glowMat(0xffe49c, 1.45), false, false, 'none')
  wmWin.position.set(0, 1.32, 0.47)
  const wmHubGroup = new THREE.Group()
  wmHubGroup.position.set(0, 1.76, 0.54)
  const wmHub = makeMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 8), paperMat(0x6e472b))
  wmHub.rotation.x = Math.PI / 2
  wmHubGroup.add(wmHub)
  const sailClothMat = getTerrainPaperMat('#fffbf0', 85, '#f2e6cf')
  for (let si = 0; si < 6; si++) {
    const ang = (si / 6) * TAU
    const arm = new THREE.Group()
    arm.rotation.z = ang
    const spar = makeMesh(new THREE.BoxGeometry(0.055, 1.36, 0.04), paperMat(0x7c4e2e))
    spar.position.y = 0.68
    const sail = makeMesh(new THREE.BoxGeometry(0.28, 1.02, 0.025), sailClothMat)
    sail.position.set(0.15, 0.76, 0.015)
    sail.rotation.y = 0.16
    arm.add(spar, sail)
    wmHubGroup.add(arm)
  }
  addContactShadow(harborWindmill, 1.65, 1.65, 0.016, 0.65)
  harborWindmill.add(wmBase, wmTower, wmRoof, wmDoor, wmWin, wmHubGroup)
  harborWindmill.position.set(-4.35, 0.99, -1.65)
  harborWindmill.rotation.y = 0.38
  reg(harborWindmill, 0.11)

  // 5. 宏观视觉主角二：圣托里尼三拱蓝白钟楼牌坊（3 只摆动黄金钟！）
  const belfry = new THREE.Group()
  const bfWall = makeMesh(new THREE.BoxGeometry(1.58, 1.15, 0.28), getTerrainPaperMat('#fcf8ef', 86, '#efe5d2'))
  bfWall.position.y = 0.575
  const bfCrown = makeMesh(new THREE.BoxGeometry(1.66, 0.14, 0.34), getWatercolorRoofMat('#2d72bf', 87))
  bfCrown.position.y = 1.2
  const bfTop = makeMesh(new THREE.BoxGeometry(0.76, 0.52, 0.28), getTerrainPaperMat('#fcf8ef', 88))
  bfTop.position.y = 1.52
  const bfTopCap = makeMesh(new THREE.ConeGeometry(0.54, 0.42, 4), getWatercolorRoofMat('#2568b8', 89))
  bfTopCap.rotation.y = Math.PI / 4
  bfTopCap.position.y = 1.98
  belfry.add(bfWall, bfCrown, bfTop, bfTopCap)
  const belfryBells: Array<{ g: THREE.Group; ph: number }> = []
  for (const [bx, by, bi] of [[-0.46, 0.88, 0], [0, 1.56, 1], [0.46, 0.88, 2]] as Array<[number, number, number]>) {
    const niche = makeMesh(new THREE.BoxGeometry(0.32, 0.46, 0.32), paperMat(0x285182), false, false, 'none')
    niche.position.set(bx, by - 0.14, 0)
    const bellPivot = new THREE.Group()
    bellPivot.position.set(bx, by + 0.04, 0.02)
    const bellBody = makeMesh(new THREE.ConeGeometry(0.11, 0.22, 8), glowMat(0xffd269, 1.45), false, false, 'none')
    bellBody.position.y = -0.14
    bellPivot.add(bellBody)
    belfry.add(niche, bellPivot)
    belfryBells.push({ g: bellPivot, ph: bi * 1.4 })
  }
  addContactShadow(belfry, 1.95, 0.72, 0.015, 0.58)
  belfry.position.set(-2.35, 0.6, -1.12)
  belfry.rotation.y = 0.22
  reg(belfry, 0.12)

  // 6. 红白海港灯塔（八角石基 + 铁艺灯笼栏杆 + 旋转光束）
  const lighthouse = new THREE.Group()
  const rings: Array<[number, number, number, string]> = [
    [0.5, 0.6, 0.8, '#faf4e6'], [0.43, 0.5, 0.78, '#d64c32'],
    [0.37, 0.43, 0.76, '#faf4e6'], [0.31, 0.37, 0.68, '#d64c32'],
  ]
  let curY = 0
  for (let i = 0; i < rings.length; i++) {
    const [rt, rb, rh, col] = rings[i]
    const seg = makeMesh(new THREE.CylinderGeometry(rt, rb, rh, 10), getWatercolorRoofMat(col, 60 + i))
    seg.position.y = curY + rh * 0.5
    lighthouse.add(seg)
    curY += rh
  }
  const balcony = makeMesh(new THREE.TorusGeometry(0.4, 0.035, 6, 14), paperMat(0x2d3748))
  balcony.rotation.x = Math.PI / 2; balcony.position.y = curY + 0.02
  const lanternRoom = makeMesh(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 10), glowMat(0xfff0a8, 2.2), false, false, 'dark')
  lanternRoom.position.y = curY + 0.25
  const lhCap = makeMesh(new THREE.ConeGeometry(0.45, 0.55, 10), getWatercolorRoofMat('#c7452a', 68))
  lhCap.position.y = curY + 0.75
  const beamGroup = new THREE.Group()
  beamGroup.position.y = curY + 0.25
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff4c2, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false,
  })
  const beam1 = new THREE.Mesh(new THREE.ConeGeometry(0.92, 4.6, 12, 1, true), beamMat)
  beam1.rotation.z = Math.PI / 2; beam1.position.x = 2.3
  beamGroup.add(beam1)
  const lhBase = makeMesh(new THREE.CylinderGeometry(0.72, 0.82, 0.3, 8), getTerrainPaperMat('#d9ccb4', 65, '#c4b396'))
  lhBase.position.y = 0.15
  lighthouse.add(lhBase)
  for (let m = 0; m < 6; m++) {
    const ang = (m / 6) * TAU
    const mullion = makeMesh(new THREE.BoxGeometry(0.032, 0.5, 0.032), paperMat(0x263142), false, false, 'none')
    mullion.position.set(Math.cos(ang) * 0.33, curY + 0.25, Math.sin(ang) * 0.33)
    lighthouse.add(mullion)
  }
  const lhSpire = makeMesh(new THREE.CylinderGeometry(0.016, 0.045, 0.38, 6), glowMat(0xffd269, 1.3), false, false, 'none')
  lhSpire.position.y = curY + 1.18
  const lhWin1 = makeMesh(new THREE.BoxGeometry(0.16, 0.22, 0.06), glowMat(0xffe7a0, 1.45), false, false, 'none')
  lhWin1.position.set(0, 1.2, 0.46)
  const lhWin2 = makeMesh(new THREE.BoxGeometry(0.14, 0.2, 0.06), glowMat(0xffe7a0, 1.45), false, false, 'none')
  lhWin2.position.set(0, 2.08, 0.39)
  lighthouse.add(lhSpire, lhWin1, lhWin2, balcony, lanternRoom, lhCap, beamGroup)
  addContactShadow(lighthouse, 1.85, 1.85, 0.015, 0.66)
  lighthouse.position.set(3.85, 0.56, -0.75)
  reg(lighthouse, 0.11)

  // 崖畔白色石阶连接上下两层海港露台
  for (let st = 0; st < 5; st++) {
    const stepM = makeMesh(new THREE.BoxGeometry(0.62, 0.1, 0.24), getTerrainPaperMat('#f5ecdc', 78), false, true, 'none')
    stepM.position.set(-2.05 + st * 0.14, 0.62 + st * 0.075, -0.35 - st * 0.16)
    reg(stepM, 0.14 + st * 0.01, 'flat')
  }

  // 7. 宏观视觉主角三：码头旁停泊大型双帆木游艇（真实 3D 折纸船体 + 红白双帆 + 船首斜桅）
  const heroYacht = new THREE.Group()
  const yHullMid = makeMesh(new THREE.BoxGeometry(1.48, 0.28, 0.64), getTerrainPaperMat('#fcf8ef', 91))
  yHullMid.position.y = 0.18
  const yStripe = makeMesh(new THREE.BoxGeometry(1.52, 0.08, 0.66), getWatercolorRoofMat('#2568b8', 92))
  yStripe.position.y = 0.14
  const yBow = makeMesh(new THREE.ConeGeometry(0.36, 0.66, 4), getTerrainPaperMat('#fcf8ef', 93))
  yBow.rotation.z = -Math.PI / 2; yBow.rotation.x = Math.PI / 4
  yBow.position.set(1.02, 0.2, 0)
  const yCabin = makeMesh(new THREE.BoxGeometry(0.62, 0.22, 0.44), getTerrainPaperMat('#f2e6cf', 94))
  yCabin.position.set(-0.22, 0.42, 0)
  const yMast = makeMesh(new THREE.CylinderGeometry(0.032, 0.045, 1.92, 6), paperMat(0x7c4e2e))
  yMast.position.set(0.12, 1.24, 0)
  const sailShapeMain = new THREE.Shape()
  sailShapeMain.moveTo(0, 0); sailShapeMain.lineTo(-0.88, 0.06); sailShapeMain.lineTo(0, 1.52); sailShapeMain.closePath()
  const ySailMain = makeMesh(new THREE.ExtrudeGeometry(sailShapeMain, { depth: 0.035, bevelEnabled: false }), getWatercolorRoofMat('#faf5ea', 95))
  ySailMain.position.set(0.08, 0.56, -0.018)
  const sailShapeJib = new THREE.Shape()
  sailShapeJib.moveTo(0, 0); sailShapeJib.lineTo(0.84, 0.04); sailShapeJib.lineTo(0, 1.28); sailShapeJib.closePath()
  const ySailJib = makeMesh(new THREE.ExtrudeGeometry(sailShapeJib, { depth: 0.035, bevelEnabled: false }), getWatercolorRoofMat('#e05438', 96))
  ySailJib.position.set(0.16, 0.58, -0.018)
  const yFlag = makeMesh(new THREE.BoxGeometry(0.28, 0.12, 0.02), getWatercolorRoofMat('#ebb23a', 97), false, false, 'none')
  yFlag.position.set(-0.02, 2.16, 0)
  addContactShadow(heroYacht, 2.25, 0.9, 0.012, 0.45)
  heroYacht.add(yHullMid, yStripe, yBow, yCabin, yMast, ySailMain, ySailJib, yFlag)
  heroYacht.position.set(0.25, 0.22, 2.38)
  heroYacht.rotation.y = 0.24
  reg(heroYacht, 0.16)

  // 8. 地中海圣托里尼白墙蓝顶建筑群（避开左崖大风车，层次错落有致）
  const villas: Array<[number, number, number, number, number, boolean]> = [
    [-3.1, 0.99, -2.05, 1.2, 0.98, true], [-4.85, 0.6, 0.08, 1.0, 0.86, false],
    [-2.0, 0.6, 0.25, 1.06, 0.88, true], [-3.45, 0.6, 0.78, 0.98, 0.8, false],
    [2.55, 0.56, -1.48, 1.12, 0.92, true], [4.7, 0.56, 0.35, 0.98, 0.8, false],
  ]
  villas.forEach(([x, y, z, w, h, hasDome], idx) => {
    const v = hasDome
      ? (() => {
          const g = new THREE.Group()
          const d = w * 0.88
          const wall = makeMesh(new THREE.BoxGeometry(w, h, d), getTerrainPaperMat('#fcf8ef', 40 + (idx % 2), '#efe6d5'))
          wall.position.y = h * 0.5
          const parapet = makeMesh(new THREE.BoxGeometry(w + 0.08, 0.11, d + 0.08), getTerrainPaperMat('#f4ead8', 46))
          parapet.position.y = h + 0.045
          const drum = makeMesh(new THREE.CylinderGeometry(w * 0.34, w * 0.38, 0.24, 8), getTerrainPaperMat('#faf5ea', 50))
          drum.position.y = h + 0.19
          const domeBody = makeMesh(new THREE.CylinderGeometry(w * 0.17, w * 0.35, 0.3, 8), getWatercolorRoofMat('#296ec0', 70 + (idx % 2)))
          domeBody.position.y = h + 0.44
          const domeCap = makeMesh(new THREE.ConeGeometry(w * 0.19, 0.2, 8), getWatercolorRoofMat('#1f5aa3', 75))
          domeCap.position.y = h + 0.68
          const finial = makeMesh(new THREE.OctahedronGeometry(0.055, 0), glowMat(0xffd269, 1.3), false, false, 'none')
          finial.position.y = h + 0.82
          const door = makeMesh(new THREE.BoxGeometry(w * 0.26, h * 0.44, 0.05), getWatercolorRoofMat('#2d72bf', 80), false, false, 'none')
          door.position.set(0, h * 0.22, d * 0.5 + 0.012)
          for (const wx of [-w * 0.28, w * 0.28]) {
            const win = makeMesh(new THREE.BoxGeometry(w * 0.18, h * 0.26, 0.05), paperMat(0x234c7d), false, false, 'none')
            win.position.set(wx, h * 0.62, d * 0.5 + 0.012)
            g.add(win)
          }
          addContactShadow(g, w * 1.3, d * 1.3, 0.014, 0.64)
          g.add(wall, parapet, drum, domeBody, domeCap, finial, door)
          return g
        })()
      : makeFoldedGableHouse({
          w, h, d: w * 0.88, roofHex: '#3c84d4', wallHex: '#faf5ea',
          seed: 50 + idx, chimney: false, style: 'villa',
        })
    v.position.set(x, y, z)
    v.rotation.y = (idx - 2.5) * 0.18
    reg(v, 0.11 + idx * 0.025)
  })

  // 9. 放大版海滨条纹遮阳伞（1.38× 宏观清晰可读）+ 饱满橄榄柏树与三角梅花丛
  const umbrellas: Array<[number, number, number, string]> = [
    [-1.65, 0.6, 0.98, '#e0583a'], [-4.35, 0.6, 0.88, '#ebb23a'], [2.85, 0.56, 0.68, '#2d7cd6'], [-3.15, 0.34, 1.65, '#e0583a'],
  ]
  umbrellas.forEach(([x, y, z, col], i) => {
    const ug = new THREE.Group()
    ug.add(makePaperUmbrella(col, 1.36))
    const tblTop = makeMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 8), paperMat(0xfaf3e3))
    tblTop.position.set(0.24, 0.28, 0.16)
    const tblLeg = makeMesh(new THREE.CylinderGeometry(0.032, 0.042, 0.28, 6), paperMat(0x7c5a3c))
    tblLeg.position.set(0.24, 0.14, 0.16)
    ug.add(tblTop, tblLeg)
    ug.position.set(x, y, z)
    reg(ug, 0.22 + i * 0.02)
  })

  const harborTrees: Array<['olive' | 'cypress', number, number, number, number]> = [
    ['cypress', -5.05, 0.99, -2.35, 1.15], ['olive', -2.2, 0.99, -2.35, 1.15],
    ['cypress', -3.75, 0.99, -2.55, 1.05], ['olive', -5.35, 0.6, -1.1, 1.08],
    ['olive', -1.4, 0.6, -0.75, 1.06], ['cypress', -1.25, 0.6, -2.15, 1.08],
    ['olive', -5.15, 0.6, 0.55, 0.98], ['cypress', 2.0, 0.56, -0.35, 1.08],
    ['olive', 4.95, 0.56, -1.55, 1.18], ['cypress', 3.45, 0.56, -2.05, 1.1],
    ['olive', 5.25, 0.56, -0.25, 1.02],
  ]
  harborTrees.forEach(([k, x, y, z, s], i) => {
    const tr = makePaperTree(k, s, i + 21)
    tr.position.set(x, y, z)
    reg(tr, 0.16 + (i % 5) * 0.022)
  })

  const harborBushes: Array<[number, number, number, number, string]> = [
    [-2.85, 0.99, -0.95, 1.22, '#e84c70'], [-4.35, 0.99, -0.75, 1.15, '#f2b84b'],
    [-2.55, 0.6, 0.85, 1.18, '#e84c70'], [-4.85, 0.6, 0.25, 1.1, '#fff0b8'],
    [2.15, 0.56, -0.92, 1.18, '#e84c70'], [4.25, 0.56, -0.15, 1.15, '#f2b84b'],
    [3.1, 0.56, -1.9, 1.2, '#e84c70'],
  ]
  harborBushes.forEach(([x, y, z, s, dot], i) => {
    const b = makePaperBush(s, 30 + i, '#588542', dot)
    b.position.set(x, y, z)
    reg(b, 0.21 + i * 0.014)
  })

  const harborFence1 = makePaperFence(1.6, 0.34, 12, '#e3d5bc')
  harborFence1.position.set(-2.6, 0.6, 1.15); harborFence1.rotation.y = 0.2
  reg(harborFence1, 0.22)
  const harborFence2 = makePaperFence(1.45, 0.32, 15, '#e3d5bc')
  harborFence2.position.set(3.55, 0.56, 0.92); harborFence2.rotation.y = -0.12
  reg(harborFence2, 0.23)

  // 10. 3 艘远景水彩剪影帆船 + 3 只大号航标浮筒
  const boats: Array<{ g: THREE.Group; baseY: number; ph: number }> = []
  const boatPos: Array<[number, number, number, string]> = [
    [2.85, 0.24, 2.75, '#2f6cb0'], [-3.05, 0.24, 2.85, '#e39d34'], [0.45, 0.24, -2.05, '#df5c3a'],
  ]
  boatPos.forEach(([x, y, z, col], i) => {
    const sh = new THREE.Shape()
    sh.moveTo(-0.62, 0.2); sh.lineTo(-0.44, 0); sh.lineTo(0.46, 0); sh.lineTo(0.64, 0.22)
    sh.lineTo(0.07, 0.22); sh.lineTo(0.07, 1.28); sh.lineTo(0.54, 0.36); sh.lineTo(0.02, 0.36)
    sh.lineTo(0.02, 1.15); sh.lineTo(-0.48, 0.36); sh.lineTo(-0.04, 0.36); sh.lineTo(-0.04, 0.2)
    sh.closePath()
    const bTex = makeWatercolorTexture(`boat2_${col}_${i % 2}`, 192, 192, (k, w, h) => {
      paintWatercolorBase(k, w, h, '#fbf6ea', 30 + i)
      k.fillStyle = col
      k.fillRect(0, h * 0.78, w, h * 0.22)
      k.strokeStyle = 'rgba(38,26,16,0.62)'
      k.lineWidth = 5
      k.strokeRect(2.5, 2.5, w - 5, h - 5)
    })
    const b = makeDieCutStandee(sh, watercolorMat(bTex), {
      thickness: 0.065, bevel: 0.008, hinge: false, shadowScale: [1.2, 0.42],
    })
    b.position.set(x, y, z)
    b.rotation.y = 0.35 + i * 0.6
    reg(b, 0.2 + i * 0.025)
    boats.push({ g: b, baseY: y, ph: i * 1.7 })
  })

  const buoys: Array<{ g: THREE.Group; baseY: number; ph: number }> = []
  for (const [bx, bz, bi] of [[-1.65, 2.95, 0], [1.65, 2.55, 1], [4.25, 2.45, 2]] as Array<[number, number, number]>) {
    const bg = new THREE.Group()
    const bBody = makeMesh(new THREE.CylinderGeometry(0.12, 0.17, 0.28, 8), getWatercolorRoofMat(bi % 2 === 0 ? '#d94d34' : '#faf4e6', 82 + bi))
    bBody.position.y = 0.14
    const bLamp = makeMesh(new THREE.OctahedronGeometry(0.075, 0), glowMat(0xffe699, 2.1), false, false, 'none')
    bLamp.position.y = 0.38
    bg.add(bBody, bLamp)
    bg.position.set(bx, 0.22, bz)
    reg(bg, 0.22 + bi * 0.02)
    buoys.push({ g: bg, baseY: 0.22, ph: bi * 2.1 })
  }

  // 11. 5 只放大版多棱折纸条纹热气球（含粗吊索 + 温暖明火）
  const balloons: Array<{ g: THREE.Group; baseY: number; ph: number }> = []
  const bConfigs: Array<[number, number, number, number, string]> = [
    [-0.55, 3.35, -1.45, 0.82, '#e25438'], [1.95, 3.85, -2.05, 0.68, '#ebb23a'],
    [-4.15, 3.65, 1.05, 0.62, '#2d82d6'], [4.55, 3.45, 1.45, 0.56, '#4cb882'], [1.05, 3.05, 1.85, 0.52, '#e6729a'],
  ]
  bConfigs.forEach(([x, y, z, s, col], i) => {
    const bg = new THREE.Group()
    const envTop = makeMesh(new THREE.CylinderGeometry(s * 0.72, s * 0.96, s * 0.72, 10), getWatercolorRoofMat(col, 90 + i))
    envTop.position.y = s * 0.36
    const envCrown = makeMesh(new THREE.ConeGeometry(s * 0.72, s * 0.38, 10), getWatercolorRoofMat('#faf2df', 96 + i))
    envCrown.position.y = s * 0.91
    const envLow = makeMesh(new THREE.CylinderGeometry(s * 0.96, s * 0.32, s * 0.85, 10), getWatercolorRoofMat(col, 102 + i))
    envLow.position.y = -s * 0.42
    const stripe = makeMesh(new THREE.CylinderGeometry(s * 0.99, s * 0.99, s * 0.22, 10), paperMat(0xfff6e2))
    const burner = makeMesh(new THREE.OctahedronGeometry(0.11 * s, 0), glowMat(0xffd269, 2.2), false, false, 'none')
    burner.position.y = -s * 0.96
    const basket = makeMesh(new THREE.BoxGeometry(0.36 * s, 0.28 * s, 0.36 * s), paperMat(0x9e6a3e))
    basket.position.y = -s * 1.4
    for (const [rx, rz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const cord = makeMesh(new THREE.CylinderGeometry(0.018 * s, 0.018 * s, s * 0.54, 4), paperMat(0x4a3624), false, false, 'none')
      cord.position.set(rx * 0.14 * s, -s * 1.08, rz * 0.14 * s)
      bg.add(cord)
    }
    bg.add(envTop, envCrown, envLow, stripe, burner, basket)
    bg.position.set(x, y, z)
    reg(bg, 0.24 + i * 0.03)
    balloons.push({ g: bg, baseY: y, ph: i * 1.4 })
  })

  // 12. 6 只放大高对比折纸海鸥（翼展 0.74，墨蓝翼尖在晴空中清晰可见！）
  const gulls: Array<{ g: THREE.Group; lw: THREE.Group; rw: THREE.Group; rad: number; cy: number; cz: number; sp: number; ph: number }> = []
  const gullWhite = paperMat(0xfffdf7, { side: THREE.DoubleSide })
  const gullTip = paperMat(0x283a52, { side: THREE.DoubleSide })
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group()
    const lw = new THREE.Group()
    const lwInner = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 0.14), gullWhite)
    lwInner.position.x = -0.12
    const lwOuter = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.022, 0.1), gullTip)
    lwOuter.position.x = -0.3
    lw.add(lwInner, lwOuter)
    const rw = new THREE.Group()
    const rwInner = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 0.14), gullWhite)
    rwInner.position.x = 0.12
    const rwOuter = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.022, 0.1), gullTip)
    rwOuter.position.x = 0.3
    rw.add(rwInner, rwOuter)
    g.add(lw, rw)
    reg(g, 0.26, 'flat')
    gulls.push({ g, lw, rw, rad: 2.1 + i * 0.62, cy: 3.7 + (i % 3) * 0.5, cz: -0.4 + (i % 2) * 0.9, sp: 0.45 + i * 0.06, ph: i * 1.1 })
  }

  return {
    id: 'summer',
    group,
    setReveal: createPopController(group, items),
    update(t) {
      beamGroup.rotation.y = t * 0.9
      wmHubGroup.rotation.z = -t * 1.15
      craneSway.rotation.z = Math.sin(t * 1.55) * 0.12
      heroYacht.rotation.z = Math.sin(t * 1.45) * 0.055
      heroYacht.position.y = 0.22 + Math.sin(t * 1.7) * 0.04
      for (const bl of belfryBells) {
        bl.g.rotation.z = Math.sin(t * 2.2 + bl.ph) * 0.16
      }
      for (const wv of waves) {
        wv.g.position.x = wv.bx + Math.sin(t * 1.2 + wv.ph) * 0.18
      }
      for (const bt of boats) {
        bt.g.rotation.z = Math.sin(t * 1.8 + bt.ph) * 0.07
        bt.g.position.y = bt.baseY + Math.sin(t * 1.5 + bt.ph) * 0.045
      }
      for (const by of buoys) {
        by.g.position.y = by.baseY + Math.sin(t * 2.2 + by.ph) * 0.045
        by.g.rotation.z = Math.sin(t * 1.9 + by.ph) * 0.14
      }
      for (const bl of balloons) {
        bl.g.position.y = bl.baseY + Math.sin(t * 1.1 + bl.ph) * 0.24
        bl.g.rotation.y = t * 0.24 + bl.ph
      }
      for (const gu of gulls) {
        const a = t * gu.sp + gu.ph
        gu.g.position.set(Math.cos(a) * gu.rad, gu.cy + Math.sin(t * 1.8 + gu.ph) * 0.2, gu.cz + Math.sin(a) * gu.rad * 0.55)
        gu.g.rotation.y = -a + Math.PI / 2
        const flap = Math.sin(t * 6.8 + gu.ph) * 0.48
        gu.lw.rotation.z = flap
        gu.rw.rotation.z = -flap
      }
    },
  }
}

/* ══════════════════════════════════════════════════════════════════
   CITY 03 · 秋暮 · 红枫水乡古镇 (Autumn Lantern Canal Town · V28 宏观史诗精修版)
   朱红鎏金水乡大牌坊 + 5 盏巨型摇曳八棱宫灯 + 南岸月洞茶亭与旋转大水车
   + 迎风大酒旗 + 8 盏大号发光折纸莲花河灯 + 三层飞檐重楼 + 摇橹乌篷船
   ══════════════════════════════════════════════════════════════════ */
export function buildAutumnTown(): CityWorld {
  const group = new THREE.Group()
  const items: PopItem[] = []
  const reg = (obj: THREE.Object3D, delay: number, mode: 'hinge' | 'flat' = 'hinge') => {
    group.add(obj)
    items.push({ obj, delay, baseY: obj.position.y, baseRotX: obj.rotation.x, mode })
  }

  const darkWoodMat = paperMat(0x463024)
  const crimsonMat = getWatercolorRoofMat('#b83422', 52)
  const goldTrimMat = paperMat('#e8b84c', { roughness: 0.36, metalness: 0.4 })

  const makePalaceLanternHead = (sc = 1) => {
    const head = new THREE.Group()
    const topCap = makeMesh(new THREE.CylinderGeometry(0.065 * sc, 0.1 * sc, 0.055 * sc, 6), darkWoodMat, false, false, 'none')
    topCap.position.y = 0.145 * sc
    const body = makeMesh(new THREE.CylinderGeometry(0.115 * sc, 0.095 * sc, 0.24 * sc, 6), glowMat(0xff6b35, 2.2), false, false, 'dark')
    const botCap = makeMesh(new THREE.CylinderGeometry(0.085 * sc, 0.06 * sc, 0.045 * sc, 6), darkWoodMat, false, false, 'none')
    botCap.position.y = -0.135 * sc
    const tassel = makeMesh(new THREE.ConeGeometry(0.028 * sc, 0.12 * sc, 5), glowMat(0xffd266, 1.65), false, false, 'none')
    tassel.rotation.x = Math.PI
    tassel.position.y = -0.215 * sc
    head.add(topCap, body, botCap, tassel)
    return head
  }

  // 1. 运河水彩层 + 南北青石驳岸 + 双层水墨远山
  const canal = makePaperTerrainLayer(
    [[-6.7, -3.9], [6.7, -3.9], [6.7, 3.7], [-6.7, 3.7]],
    0.08,
    getWaterPaperMat('#476b82', 45),
    true,
  )
  canal.position.set(0, 0.14, 0)
  reg(canal, 0.0, 'flat')

  const bankN = makePaperTerrainLayer(
    [[-6.5, -3.7], [6.5, -3.7], [6.5, -0.35], [1.5, -0.2], [-2.5, -0.45], [-6.5, -0.3]],
    0.24,
    getTerrainPaperMat('#ab9882', 48, '#c4b29a'),
  )
  bankN.position.set(0, 0.2, 0)
  reg(bankN, 0.02, 'flat')

  const bankS = makePaperTerrainLayer(
    [[-6.5, 1.95], [6.5, 1.9], [6.5, 3.65], [-6.5, 3.65]],
    0.22,
    getTerrainPaperMat('#b3a088', 51, '#cab89f'),
  )
  bankS.position.set(0, 0.2, 0)
  reg(bankS, 0.03, 'flat')

  for (let si = -5; si <= 5; si++) {
    const stone = makeMesh(new THREE.BoxGeometry(0.88, 0.03, 0.4), getTerrainPaperMat('#918476', 60 + si))
    stone.position.set(si * 1.05, 0.445, -0.68)
    reg(stone, 0.05, 'flat')
  }

  const inkRidgeFar = makePaperMountainRidge(12.2, 2.35, '#7a6c6e', 33, { darkEdge: true, thickness: 0.095 })
  inkRidgeFar.position.set(0, 0.42, -3.6)
  reg(inkRidgeFar, 0.05)

  const inkRidgeNear = makePaperMountainRidge(9.0, 1.45, '#8f7068', 37, { darkEdge: true, thickness: 0.085 })
  inkRidgeNear.position.set(1.2, 0.42, -3.18)
  reg(inkRidgeNear, 0.065)

  // 2. 双座朱红曲桥
  const bridgeSh = new THREE.Shape()
  bridgeSh.moveTo(-1.24, 0); bridgeSh.lineTo(-1.24, 0.4)
  bridgeSh.quadraticCurveTo(0, 1.12, 1.24, 0.4); bridgeSh.lineTo(1.24, 0)
  bridgeSh.lineTo(0.76, 0); bridgeSh.quadraticCurveTo(0, 0.7, -0.76, 0)
  bridgeSh.closePath()
  for (const bx of [-2.55, 2.65]) {
    const brGroup = new THREE.Group()
    const br = makeDieCutStandee(bridgeSh, crimsonMat, {
      thickness: 0.62, bevel: 0.01, hinge: false, shadowScale: [1.5, 2.4],
    })
    br.rotation.y = Math.PI / 2
    brGroup.add(br)
    for (const sx of [-0.28, 0.28]) {
      for (const [pz, py] of [[-0.98, 0.6], [0, 1.0], [0.98, 0.6]]) {
        const post = makeMesh(new THREE.CylinderGeometry(0.038, 0.044, 0.38, 6), crimsonMat)
        post.position.set(sx, py, pz)
        const cap = makeMesh(new THREE.OctahedronGeometry(0.072, 0), glowMat(0xffd272, 2.0), false, false, 'none')
        cap.position.set(sx, py + 0.24, pz)
        brGroup.add(post, cap)
      }
    }
    brGroup.position.set(bx, 0.22, 0.85)
    reg(brGroup, 0.11)
  }

  // 3. 宏观视觉主角一：朱红鎏金水乡大牌坊 + 5 盏巨型摇曳八棱宫灯！
  for (let st = 0; st < 3; st++) {
    const dockStep = makeMesh(new THREE.BoxGeometry(1.35, 0.08, 0.28), getTerrainPaperMat('#8a7d6f', 53 + st))
    dockStep.position.set(0, 0.36 - st * 0.07, -0.32 + st * 0.22)
    reg(dockStep, 0.13, 'flat')
  }

  const archway = new THREE.Group()
  const eaveMat = getWatercolorRoofMat('#36323c', 57)
  for (const px of [-1.85, 1.85]) {
    const baseDrum = makeMesh(new THREE.BoxGeometry(0.32, 0.28, 0.32), getTerrainPaperMat('#8a7d6f', 54))
    baseDrum.position.set(px, 0.14, 0)
    const pillar = makeMesh(new THREE.CylinderGeometry(0.085, 0.1, 2.05, 8), crimsonMat)
    pillar.position.set(px, 1.15, 0)
    archway.add(baseDrum, pillar)
  }
  const topBeam = makeMesh(new THREE.BoxGeometry(4.15, 0.2, 0.22), crimsonMat)
  topBeam.position.set(0, 1.98, 0)
  const subBeam = makeMesh(new THREE.BoxGeometry(3.75, 0.14, 0.18), goldTrimMat)
  subBeam.position.set(0, 1.66, 0)
  const archRoofMain = makeMesh(new THREE.BoxGeometry(4.35, 0.22, 0.62), eaveMat)
  archRoofMain.position.set(0, 2.24, 0)
  const archRoofCrown = makeMesh(new THREE.BoxGeometry(2.15, 0.26, 0.56), eaveMat)
  archRoofCrown.position.set(0, 2.52, 0)
  const plaque = makeMesh(new THREE.BoxGeometry(1.12, 0.34, 0.14), glowMat(0xffcf6e, 1.7), false, false, 'dark')
  plaque.position.set(0, 1.84, 0.12)
  archway.add(topBeam, subBeam, archRoofMain, archRoofCrown, plaque)

  const garlandLanterns: Array<{ g: THREE.Group; ph: number }> = []
  for (let gi = 0; gi < 5; gi++) {
    const lx = -1.32 + gi * 0.66
    const hang = new THREE.Group()
    hang.position.set(lx, 1.6, 0.04)
    const stem = makeMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 4), darkWoodMat, false, false, 'none')
    stem.position.y = -0.08
    const head = makePalaceLanternHead(1.42)
    head.position.y = -0.32
    hang.add(stem, head)
    archway.add(hang)
    garlandLanterns.push({ g: hang, ph: gi * 1.15 })
  }
  addContactShadow(archway, 4.2, 0.72, 0.014, 0.56)
  // 移至左桥北端做正宗江南「桥头牌坊」，彻底让出中央三层重檐阁楼正面视野，层次分明！
  archway.scale.setScalar(0.76)
  archway.position.set(-2.55, 0.44, -0.42)
  archway.rotation.y = 0.06
  reg(archway, 0.14)

  // 4. 两艘摇橹江南乌篷船 + 8 盏放大版发光折纸莲花河灯（直径 0.46，水面一眼辨认！）
  const awningBoats: Array<{ g: THREE.Group; dir: number; sp: number }> = []
  const ab1 = makePaperAwningBoat(1)
  ab1.scale.setScalar(1.22)
  ab1.position.set(-4.2, 0.22, 0.62)
  reg(ab1, 0.2)
  awningBoats.push({ g: ab1, dir: 1, sp: 0.42 })

  const ab2 = makePaperAwningBoat(2)
  ab2.scale.setScalar(1.22)
  ab2.position.set(3.8, 0.22, 1.18)
  ab2.rotation.y = Math.PI
  reg(ab2, 0.22)
  awningBoats.push({ g: ab2, dir: -1, sp: 0.36 })

  const lotusLanterns: Array<{ g: THREE.Group; sp: number; ph: number }> = []
  for (let li = 0; li < 8; li++) {
    const lg = new THREE.Group()
    const pad = makeMesh(new THREE.CylinderGeometry(0.24, 0.2, 0.03, 6), paperMat(0x467852), false, false, 'none')
    const petalsOut = makeMesh(new THREE.CylinderGeometry(0.2, 0.12, 0.09, 6), paperMat(0xf79eb0), false, false, 'none')
    petalsOut.position.y = 0.05
    const petalsIn = makeMesh(new THREE.CylinderGeometry(0.13, 0.08, 0.11, 6), paperMat(0xffd6dd), false, false, 'none')
    petalsIn.position.y = 0.09
    const flame = makeMesh(new THREE.OctahedronGeometry(0.085, 0), glowMat(0xffd66e, 2.6), false, false, 'none')
    flame.position.y = 0.16
    lg.add(pad, petalsOut, petalsIn, flame)
    lg.position.set(-5.2 + li * 1.48, 0.23, 0.26 + (li % 3) * 0.58)
    reg(lg, 0.24, 'flat')
    lotusLanterns.push({ g: lg, sp: 0.18 + (li % 3) * 0.04, ph: li * 1.2 })
  }

  // 5. 三层重檐东方阁楼（增强暖窗亮度与金顶飞檐层次）
  const pagoda = new THREE.Group()
  const plinth = makeMesh(new THREE.BoxGeometry(2.9, 0.38, 2.85), getTerrainPaperMat('#786a5c', 55))
  plinth.position.y = 0.19
  const pSteps = makeMesh(new THREE.BoxGeometry(1.15, 0.22, 0.45), getTerrainPaperMat('#948575', 56))
  pSteps.position.set(0, 0.11, 1.58)
  pagoda.add(plinth, pSteps)

  const tiers = [
    { w: 2.08, h: 0.98, rw: 2.98, y: 0.38 },
    { w: 1.58, h: 0.88, rw: 2.4, y: 1.48 },
    { w: 1.14, h: 0.78, rw: 1.84, y: 2.48 },
  ]
  for (const tr of tiers) {
    const wall = makeMesh(new THREE.BoxGeometry(tr.w, tr.h, tr.w), getTerrainPaperMat('#fdf4e2', 58, '#f0e2c6'))
    wall.position.y = tr.y + tr.h * 0.5
    const winGlow = makeMesh(new THREE.BoxGeometry(tr.w * 0.62, tr.h * 0.48, tr.w + 0.04), glowMat(0xffc25c, 1.9), false, false, 'dark')
    winGlow.position.y = tr.y + tr.h * 0.5
    const winGlowSide = makeMesh(new THREE.BoxGeometry(tr.w + 0.04, tr.h * 0.48, tr.w * 0.62), glowMat(0xffc25c, 1.75), false, false, 'dark')
    winGlowSide.position.y = tr.y + tr.h * 0.5
    const mullionV = makeMesh(new THREE.BoxGeometry(0.05, tr.h * 0.5, tr.w + 0.06), darkWoodMat, false, false, 'none')
    mullionV.position.y = tr.y + tr.h * 0.5
    const rail = makeMesh(new THREE.BoxGeometry(tr.w + 0.26, 0.12, tr.w + 0.26), crimsonMat)
    rail.position.y = tr.y + 0.09
    const eave = makeMesh(new THREE.ConeGeometry(tr.rw * 0.76, 0.58, 4), eaveMat)
    eave.rotation.y = Math.PI / 4
    eave.position.y = tr.y + tr.h + 0.22
    pagoda.add(wall, winGlow, winGlowSide, mullionV, rail, eave)
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const tip = makeMesh(new THREE.BoxGeometry(0.32, 0.09, 0.12), goldTrimMat, false, false, 'none')
      tip.position.set(cx * tr.rw * 0.5, tr.y + tr.h + 0.04, cz * tr.rw * 0.5)
      tip.rotation.y = Math.atan2(cx, cz)
      tip.rotation.x = -0.38
      const bell = makeMesh(new THREE.OctahedronGeometry(0.062, 0), glowMat(0xffd670, 1.7), false, false, 'none')
      bell.position.set(cx * tr.rw * 0.54, tr.y + tr.h - 0.05, cz * tr.rw * 0.54)
      pagoda.add(tip, bell)
    }
  }
  const spire = makeMesh(new THREE.CylinderGeometry(0.035, 0.1, 0.84, 6), goldTrimMat)
  spire.position.y = 3.92
  const spireOrb = makeMesh(new THREE.OctahedronGeometry(0.15, 0), glowMat(0xffe082, 2.3), false, false, 'none')
  spireOrb.position.y = 4.4
  pagoda.add(spire, spireOrb)
  addContactShadow(pagoda, 3.5, 3.5, 0.014, 0.7)
  pagoda.position.set(0, 0.44, -2.18)
  reg(pagoda, 0.12)

  // 6. 6 栋正宗马头墙水乡民居
  const homes: Array<[number, number, number, number, number]> = [
    [-4.55, 0.44, -1.9, 1.35, 0.98], [-2.9, 0.44, -2.05, 1.18, 0.88],
    [2.9, 0.44, -2.05, 1.3, 0.94], [4.7, 0.44, -1.8, 1.2, 0.88],
    [-4.2, 0.42, 2.95, 1.2, 0.88], [4.15, 0.42, 2.9, 1.26, 0.9],
  ]
  homes.forEach(([x, y, z, w, h], i) => {
    const hg = makeFoldedGableHouse({
      w, h, d: w * 0.84, roofHex: '#3c3944', wallHex: '#f6eee0',
      doorHex: '#7d4426', winGlow: true, chimney: false, horseHeadGable: true,
      seed: 60 + i, style: 'canal',
    })
    hg.position.set(x, y, z)
    reg(hg, 0.12 + i * 0.025)
  })

  // 7. 宏观视觉主角二：南岸临河月洞茶亭 + 巨型旋转木水车（半径 0.88 探入运河）+ 迎风金色大酒旗！
  const teaPavilion = new THREE.Group()
  const tpBase = makeMesh(new THREE.BoxGeometry(1.95, 0.16, 1.32), getTerrainPaperMat('#8a7d6f', 66))
  tpBase.position.y = 0.08
  teaPavilion.add(tpBase)
  for (const [tx, tz] of [[-0.82, -0.52], [0.82, -0.52], [-0.82, 0.52], [0.82, 0.52]]) {
    const col = makeMesh(new THREE.CylinderGeometry(0.055, 0.065, 1.16, 6), crimsonMat)
    col.position.set(tx, 0.72, tz)
    teaPavilion.add(col)
  }
  const tpRoof = makeMesh(new THREE.ConeGeometry(1.48, 0.66, 4), eaveMat)
  tpRoof.rotation.y = Math.PI / 4
  tpRoof.scale.set(1.18, 1, 0.88)
  tpRoof.position.y = 1.62
  const tpFinial = makeMesh(new THREE.OctahedronGeometry(0.1, 0), glowMat(0xffd269, 1.8), false, false, 'none')
  tpFinial.position.y = 2.02
  const tpLantern = makePalaceLanternHead(1.25)
  tpLantern.position.set(0, 1.05, 0)
  const tpTable = makeMesh(new THREE.BoxGeometry(0.74, 0.32, 0.46), paperMat(0x7c4e2e))
  tpTable.position.set(0, 0.32, 0)
  teaPavilion.add(tpRoof, tpFinial, tpLantern, tpTable)
  addContactShadow(teaPavilion, 2.25, 1.55, 0.014, 0.62)
  teaPavilion.position.set(0.38, 0.42, 2.62)
  reg(teaPavilion, 0.16)

  // V35 零穿模临河木水车（置于南岸外侧开阔河面 z=1.72，底部轻触水面不穿河底与驳岸，A 字木架稳落南岸！）
  const canalWheelGroup = new THREE.Group()
  // 南岸木质 A 字支架（扎根于 bankS z=2.04、顶面 y=0.42，与旋转水轮保持 +0.07 清爽净距）
  const cwPillarL = makeMesh(new THREE.BoxGeometry(0.1, 0.56, 0.12), darkWoodMat)
  cwPillarL.position.set(-0.18, -0.16, 0.34)
  cwPillarL.rotation.z = -0.22
  const cwPillarR = makeMesh(new THREE.BoxGeometry(0.1, 0.56, 0.12), darkWoodMat)
  cwPillarR.position.set(0.18, -0.16, 0.34)
  cwPillarR.rotation.z = 0.22
  const cwAxle = makeMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.56, 8), darkWoodMat)
  cwAxle.rotation.x = Math.PI / 2
  cwAxle.position.set(0, 0, 0.16)
  const cwHub = makeMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 8), paperMat(0x5c361e))
  cwHub.rotation.x = Math.PI / 2
  const canalWheelSpin = new THREE.Group()
  const cwRim1 = makeMesh(new THREE.TorusGeometry(0.56, 0.042, 6, 16), paperMat(0x7c4e2e))
  cwRim1.position.z = -0.09
  const cwRim2 = makeMesh(new THREE.TorusGeometry(0.56, 0.042, 6, 16), paperMat(0x7c4e2e))
  cwRim2.position.z = 0.09
  canalWheelSpin.add(cwHub, cwRim1, cwRim2)
  const paddleMat = getWatercolorRoofMat('#a86f3e', 68)
  const spokeGeo = new THREE.BoxGeometry(0.042, 1.12, 0.042)
  const paddleGeo = new THREE.BoxGeometry(0.12, 0.042, 0.24)
  for (let wi = 0; wi < 10; wi++) {
    const a = (wi / 10) * TAU
    const spoke = makeMesh(spokeGeo, darkWoodMat, false, true, 'none')
    spoke.rotation.z = a
    const paddle = makeMesh(paddleGeo, paddleMat, false, true, 'none')
    paddle.position.set(Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0)
    paddle.rotation.z = a
    canalWheelSpin.add(spoke, paddle)
  }
  canalWheelGroup.add(cwPillarL, cwPillarR, cwAxle, canalWheelSpin)
  canalWheelGroup.position.set(-1.56, 0.80, 1.72)
  reg(canalWheelGroup, 0.17)

  // 迎风摇曳大酒旗（高 2.05，朱红金边茶幡）
  const teaBanner = new THREE.Group()
  const bPole = makeMesh(new THREE.CylinderGeometry(0.035, 0.045, 2.05, 6), darkWoodMat)
  bPole.position.y = 1.02
  const bArm = makeMesh(new THREE.BoxGeometry(0.62, 0.04, 0.04), darkWoodMat)
  bArm.position.set(0.28, 1.98, 0)
  const bannerSwing = new THREE.Group()
  bannerSwing.position.set(0.32, 1.96, 0)
  const bCloth = makeMesh(new THREE.BoxGeometry(0.48, 0.78, 0.03), getWatercolorRoofMat('#e8b84c', 69))
  bCloth.position.y = -0.42
  const bTrim = makeMesh(new THREE.BoxGeometry(0.52, 0.12, 0.035), crimsonMat)
  bTrim.position.y = -0.78
  bannerSwing.add(bCloth, bTrim)
  teaBanner.add(bPole, bArm, bannerSwing)
  teaBanner.position.set(1.48, 0.42, 2.28)
  reg(teaBanner, 0.18)

  // 8. 8 盏放大版八棱纸艺宫灯立柱
  const lanterns: Array<{ g: THREE.Group; ph: number }> = []
  const lPos: Array<[number, number, number]> = [
    [-3.15, 0.44, -0.32], [-1.95, 0.44, -0.32], [2.05, 0.44, -0.32], [3.25, 0.44, -0.32],
    [-5.25, 0.44, -0.55], [5.25, 0.44, -0.55], [-2.38, 0.42, 2.22], [2.15, 0.42, 2.15],
  ]
  lPos.forEach(([x, y, z], i) => {
    const lg = new THREE.Group()
    const baseStone = makeMesh(new THREE.BoxGeometry(0.2, 0.14, 0.2), getTerrainPaperMat('#7e7266', 71 + i))
    baseStone.position.y = 0.07
    const pole = makeMesh(new THREE.CylinderGeometry(0.036, 0.045, 1.24, 6), darkWoodMat)
    pole.position.y = 0.68
    const arm = makeMesh(new THREE.BoxGeometry(0.3, 0.04, 0.04), darkWoodMat)
    arm.position.set(0.13, 1.26, 0)
    const swing = new THREE.Group()
    swing.position.set(0.26, 1.24, 0)
    const head = makePalaceLanternHead(1.28)
    head.position.y = -0.2
    swing.add(head)
    addContactShadow(lg, 0.4, 0.4, 0.012, 0.48)
    lg.add(baseStone, pole, arm, swing)
    lg.position.set(x, y, z)
    reg(lg, 0.19 + i * 0.014)
    lanterns.push({ g: swing, ph: i * 0.9 })
  })
  const warmLamp = new THREE.PointLight(0xff9848, 5.2, 13, 1.3)
  warmLamp.position.set(0, 2.6, 0.2)
  group.add(warmLamp)

  // 9. V36 零屋顶穿模重排 14 棵红枫树（全部实测与民居屋顶、三层阁楼、牌坊与茶亭净距 >= +0.15！）
  const maples: Array<[number, number, number, number]> = [
    [-6.22, 0.44, -3.45, 0.95], [-3.78, 0.44, -3.62, 0.84], [-1.68, 0.44, -3.62, 0.84],
    [1.68, 0.44, -3.62, 0.84], [3.78, 0.44, -3.62, 0.84], [6.22, 0.44, -3.3, 0.95],
    [-6.22, 0.44, -0.62, 0.94], [6.26, 0.44, -0.58, 0.94],
    [-6.05, 0.42, 2.35, 0.96], [-5.98, 0.42, 3.48, 0.88], [-2.45, 0.42, 3.45, 0.92],
    [2.45, 0.42, 3.42, 0.88], [6.02, 0.42, 2.25, 0.96], [5.95, 0.42, 3.45, 0.88],
  ]
  maples.forEach(([x, y, z, s], i) => {
    const tr = makePaperTree('maple', s, i + 35)
    tr.position.set(x, y, z)
    tr.rotation.y = (i % 3 - 1) * 0.14
    reg(tr, 0.16 + (i % 5) * 0.025)
  })

  const autumnBushes: Array<[number, number, number, number, string]> = [
    [-3.55, 0.44, -1.05, 1.18, '#c24024'], [-1.95, 0.44, -1.45, 1.1, '#dc6c24'],
    [2.0, 0.44, -1.4, 1.15, '#c24024'], [3.75, 0.44, -1.05, 1.2, '#d05424'],
    [-2.95, 0.42, 2.35, 1.12, '#dc6c24'], [2.95, 0.42, 2.35, 1.15, '#c24024'],
  ]
  autumnBushes.forEach(([x, y, z, s, base], i) => {
    const b = makePaperBush(s, 45 + i, base, '#ffd466')
    b.position.set(x, y, z)
    reg(b, 0.21 + i * 0.012)
  })

  return {
    id: 'autumn',
    group,
    setReveal: createPopController(group, items),
    update(t, dt) {
      canalWheelSpin.rotation.z = -t * 1.1
      bannerSwing.rotation.z = Math.sin(t * 2.2) * 0.14
      for (const l of lanterns) {
        l.g.rotation.z = Math.sin(t * 2.1 + l.ph) * 0.11
      }
      for (const gl of garlandLanterns) {
        gl.g.rotation.z = Math.sin(t * 2.3 + gl.ph) * 0.14
      }
      for (const ab of awningBoats) {
        ab.g.position.x += ab.dir * ab.sp * dt
        ab.g.rotation.z = Math.sin(t * 1.6 + ab.dir) * 0.036
        if (ab.g.position.x > 5.8) ab.g.position.x = -5.8
        if (ab.g.position.x < -5.8) ab.g.position.x = 5.8
      }
      for (const lt of lotusLanterns) {
        lt.g.position.x += lt.sp * dt
        lt.g.position.y = 0.23 + Math.sin(t * 2.2 + lt.ph) * 0.02
        lt.g.rotation.y = t * 0.55 + lt.ph
        if (lt.g.position.x > 5.8) lt.g.position.x = -5.8
      }
      warmLamp.intensity = 5.0 + Math.sin(t * 3.2) * 0.5
    },
  }
}

/* ══════════════════════════════════════════════════════════════════
   CITY 04 · 冬夜 · 极光雪国钟城 (Winter Aurora Alpine Town · V30 零脱轨精雕版)
   1. 彻底修复 lookAt 世界坐标与 PopController 覆写导致的火车立起/脱轨 Bug（纯局部 YXZ 欧拉切线贴轨）
   2. 博物馆级手绘水彩贴图四节极地蒸汽列车（排障器/铆钉锅炉/铜烟囱/气包/正确自转车轮/推杆/煤水车/手绘窗格观景车厢）
   3. 手绘水彩模切立牌滑冰小人（告别粗糙几何体圆锥小人，完全对齐首村精致绘本质感）
   4. 环绕整座雪国的高架枕木双轨铁道 + 城堡门顶玫瑰花窗零穿模 + 圣诞星光树 + 三幕流动极光
   ══════════════════════════════════════════════════════════════════ */
export function buildWinterTown(): CityWorld {
  const group = new THREE.Group()
  const items: PopItem[] = []
  const reg = (obj: THREE.Object3D, delay: number, mode: 'hinge' | 'flat' = 'hinge') => {
    group.add(obj)
    items.push({ obj, delay, baseY: obj.position.y, baseRotX: obj.rotation.x, mode })
  }

  // 局部空间纯切线贴轨定向工具（彻底杜绝 Three.js lookAt 世界坐标偏差导致的车厢立起/脱轨！）
  const orientAlongTangent = (obj: THREE.Object3D, tan: THREE.Vector3) => {
    const yaw = Math.atan2(tan.x, tan.z)
    const horiz = Math.hypot(tan.x, tan.z)
    const pitch = -Math.atan2(tan.y, Math.max(1e-4, horiz))
    obj.rotation.order = 'YXZ'
    obj.rotation.set(pitch, yaw, 0)
  }

  // 1. 叠层积雪等高卡纸地形
  const snowBase = makePaperTerrainLayer(
    [[-6.7, -3.9], [6.7, -3.9], [6.7, 3.7], [-6.7, 3.7]],
    0.14,
    getTerrainPaperMat('#dbe8f4', 61, '#eef5fc'),
  )
  snowBase.position.set(0, 0.14, 0)
  reg(snowBase, 0.0, 'flat')

  const snowHillL = makePaperTerrainLayer(
    [[-6.4, -3.7], [-2.8, -3.7], [-3.3, -2.1], [-6.4, -1.85]],
    0.2,
    getTerrainPaperMat('#e7f1fa', 62, '#f7fbff'),
  )
  snowHillL.position.set(0, 0.27, 0)
  reg(snowHillL, 0.02, 'flat')

  const snowHillR = makePaperTerrainLayer(
    [[2.8, -3.7], [6.4, -3.7], [6.4, -1.85], [3.3, -2.1]],
    0.2,
    getTerrainPaperMat('#e7f1fa', 63, '#f7fbff'),
  )
  snowHillR.position.set(0, 0.27, 0)
  reg(snowHillR, 0.025, 'flat')

  // 2. 结冰滑冰湖 + 2 位手绘水彩模切厚卡纸滑冰小人（与首村同等绘本级精致度！）
  const iceLake = makeMesh(new THREE.CylinderGeometry(1.98, 1.98, 0.05, 22), getWaterPaperMat('#86c2eb', 66), false, true, 'none')
  iceLake.position.set(0, 0.28, 1.58)
  reg(iceLake, 0.03, 'flat')

  // 独立包装组管理动态滑冰小人，避免 PopController 覆盖动态位置
  const skatersGroup = new THREE.Group()
  reg(skatersGroup, 0.2, 'flat')

  const skaters: Array<{ g: THREE.Group; rx: number; rz: number; sp: number; ph: number }> = []
  const skaterSpecs: Array<{ coat: string; scarf: string; hat: string; seed: number }> = [
    { coat: '#c93c34', scarf: '#f4cf6a', hat: '#2c537e', seed: 101 },
    { coat: '#2b5d96', scarf: '#e35c44', hat: '#c93c34', seed: 102 },
  ]
  skaterSpecs.forEach((sp, si) => {
    const sk = new THREE.Group()
    const sh = new THREE.Shape()
    sh.moveTo(-0.18, 0.02)
    sh.lineTo(0.22, 0.02)
    sh.quadraticCurveTo(0.26, 0.26, 0.16, 0.44)
    sh.quadraticCurveTo(0.24, 0.56, 0.12, 0.66)
    sh.quadraticCurveTo(0, 0.78, -0.14, 0.66)
    sh.quadraticCurveTo(-0.24, 0.54, -0.15, 0.42)
    sh.quadraticCurveTo(-0.26, 0.22, -0.18, 0.02)
    sh.closePath()

    const tex = makeWatercolorTexture(`skater_v30_${si}`, 256, 256, (k, w, h) => {
      paintWatercolorBase(k, w, h, '#fbf6eb', sp.seed)
      // 银色冰刀
      k.strokeStyle = '#6f87a3'
      k.lineWidth = 7
      k.beginPath()
      k.moveTo(w * 0.26, h * 0.94); k.lineTo(w * 0.74, h * 0.94)
      k.stroke()
      // 靴子与羊毛大衣
      k.fillStyle = '#3a2c24'
      k.fillRect(w * 0.34, h * 0.82, w * 0.12, h * 0.1)
      k.fillRect(w * 0.54, h * 0.82, w * 0.12, h * 0.1)
      k.fillStyle = sp.coat
      k.beginPath()
      k.moveTo(w * 0.5, h * 0.36)
      k.lineTo(w * 0.76, h * 0.82)
      k.lineTo(w * 0.24, h * 0.82)
      k.closePath()
      k.fill()
      // 大衣毛领与下摆白绒边
      k.fillStyle = '#fff9ee'
      k.fillRect(w * 0.24, h * 0.77, w * 0.52, h * 0.06)
      k.fillStyle = '#f0c862'
      for (const by of [0.52, 0.62, 0.71]) {
        k.beginPath(); k.arc(w * 0.5, h * by, 5, 0, TAU); k.fill()
      }
      // 飘扬围巾
      k.fillStyle = sp.scarf
      k.fillRect(w * 0.34, h * 0.37, w * 0.34, h * 0.08)
      k.fillRect(w * 0.58, h * 0.42, w * 0.16, h * 0.14)
      // 圆润绘本小脸与腮红
      k.fillStyle = '#fce5cf'
      k.beginPath(); k.arc(w * 0.5, h * 0.28, w * 0.13, 0, TAU); k.fill()
      k.fillStyle = 'rgba(232, 118, 108, 0.55)'
      k.beginPath(); k.arc(w * 0.43, h * 0.3, 7, 0, TAU); k.arc(w * 0.57, h * 0.3, 7, 0, TAU); k.fill()
      k.fillStyle = '#2d241e'
      k.beginPath(); k.arc(w * 0.45, h * 0.27, 3.5, 0, TAU); k.arc(w * 0.55, h * 0.27, 3.5, 0, TAU); k.fill()
      // 针织毛球冬帽
      k.fillStyle = sp.hat
      k.beginPath(); k.arc(w * 0.5, h * 0.21, w * 0.14, Math.PI, 0); k.fill()
      k.fillStyle = '#fff9ee'
      k.fillRect(w * 0.35, h * 0.19, w * 0.3, h * 0.045)
      k.beginPath(); k.arc(w * 0.5, h * 0.08, 10, 0, TAU); k.fill()
      // 手绘墨线勾边
      k.strokeStyle = 'rgba(42, 32, 24, 0.55)'
      k.lineWidth = 4
      k.strokeRect(4, 4, w - 8, h - 8)
    })

    const standee = makeDieCutStandee(sh, watercolorMat(tex), {
      thickness: 0.065, bevel: 0.008, hinge: false, shadowScale: [0.46, 0.32],
    })
    sk.add(standee)
    sk.position.set(0, 0.305, 1.58)
    skatersGroup.add(sk)
    skaters.push({ g: sk, rx: 1.12 - si * 0.36, rz: 0.8 - si * 0.22, sp: 0.62 + si * 0.2, ph: si * Math.PI })
  })

  // 3. 环绕整座雪国的高架雪景铁道 + 四节精雕蒸汽列车（整体放入独立包装组，绝不被 PopController 破坏坐标！）
  const railwaySystem = new THREE.Group()
  reg(railwaySystem, 0.09, 'flat')

  const trackCtrlPts = [
    new THREE.Vector3(-4.55, 0.56, 3.16),
    new THREE.Vector3(0.0, 0.56, 3.36),
    new THREE.Vector3(4.55, 0.56, 3.16),
    new THREE.Vector3(5.88, 0.58, 1.65),
    new THREE.Vector3(5.92, 0.64, -0.75),
    new THREE.Vector3(5.32, 0.76, -2.75),
    new THREE.Vector3(2.65, 0.8, -3.18),
    new THREE.Vector3(0.0, 0.82, -3.22),
    new THREE.Vector3(-2.65, 0.8, -3.18),
    new THREE.Vector3(-5.32, 0.76, -2.75),
    new THREE.Vector3(-5.92, 0.64, -0.75),
    new THREE.Vector3(-5.88, 0.58, 1.65),
  ]
  const trackCurve = new THREE.CatmullRomCurve3(trackCtrlPts, true, 'catmullrom', 0.45)
  const timberMat = getTerrainPaperMat('#69452e', 71, '#523421')
  const steelRailMat = paperMat('#d4e4f5', { roughness: 0.3, metalness: 0.55 })
  const stonePierMat = getTerrainPaperMat('#b2c5d9', 72, '#d6e4f2')

  // 连续木质桥面路基 + 双平行钢轨（严格贴合 trackCurve，绝无非均匀 scale 偏移）
  const leftRailPts: THREE.Vector3[] = []
  const rightRailPts: THREE.Vector3[] = []
  const upVec = new THREE.Vector3(0, 1, 0)
  const sampleCount = 96
  for (let i = 0; i < sampleCount; i++) {
    const u = i / sampleCount
    const pt = trackCurve.getPointAt(u)
    const tan = trackCurve.getTangentAt(u).normalize()
    const side = new THREE.Vector3().crossVectors(tan, upVec).normalize()
    leftRailPts.push(pt.clone().addScaledVector(side, -0.125).add(new THREE.Vector3(0, 0.046, 0)))
    rightRailPts.push(pt.clone().addScaledVector(side, 0.125).add(new THREE.Vector3(0, 0.046, 0)))
  }
  const railCurveL = new THREE.CatmullRomCurve3(leftRailPts, true)
  const railCurveR = new THREE.CatmullRomCurve3(rightRailPts, true)
  railwaySystem.add(
    makeMesh(new THREE.TubeGeometry(railCurveL, 120, 0.02, 5, true), steelRailMat, false, false, 'none'),
    makeMesh(new THREE.TubeGeometry(railCurveR, 120, 0.02, 5, true), steelRailMat, false, false, 'none'),
  )

  // V34 InstancedMesh 合批：72 根木枕木（72 Draw Calls → 1，外观与朝向 100% 一致）
  const trackLUT = createCurveLUT(trackCurve, 192, true)
  const tieGeo = new THREE.BoxGeometry(0.42, 0.038, 0.08)
  const tieCount = 72
  const tieInst = new THREE.InstancedMesh(tieGeo, timberMat, tieCount)
  tieInst.castShadow = false
  tieInst.receiveShadow = true
  const instDummy = new THREE.Object3D()
  const instPt = new THREE.Vector3()
  const instTan = new THREE.Vector3()
  for (let i = 0; i < tieCount; i++) {
    const u = i / tieCount
    trackLUT.sample(u, instPt, instTan)
    instDummy.position.set(instPt.x, instPt.y + 0.018, instPt.z)
    instDummy.scale.set(1, 1, 1)
    orientAlongTangent(instDummy, instTan)
    instDummy.updateMatrix()
    tieInst.setMatrixAt(i, instDummy.matrix)
  }
  tieInst.instanceMatrix.needsUpdate = true
  railwaySystem.add(tieInst)

  // V34 InstancedMesh 合批：26 座雪石高架桥墩 + 26 座木质盖梁（52 Draw Calls → 2，外观 100% 一致）
  const pierCount = 26
  const pierInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 1, 0.22), stonePierMat, pierCount)
  pierInst.castShadow = true
  pierInst.receiveShadow = true
  const capInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, 0.055, 0.26), timberMat, pierCount)
  capInst.castShadow = false
  capInst.receiveShadow = true
  for (let i = 0; i < pierCount; i++) {
    const u = i / pierCount
    trackLUT.sample(u, instPt, instTan)
    const pierH = Math.max(0.24, instPt.y - 0.25)
    instDummy.position.set(instPt.x, 0.26 + pierH * 0.5, instPt.z)
    instDummy.rotation.set(0, 0, 0)
    instDummy.scale.set(1, pierH, 1)
    instDummy.updateMatrix()
    pierInst.setMatrixAt(i, instDummy.matrix)

    instDummy.position.set(instPt.x, instPt.y - 0.015, instPt.z)
    instDummy.scale.set(1, 1, 1)
    orientAlongTangent(instDummy, instTan)
    instDummy.updateMatrix()
    capInst.setMatrixAt(i, instDummy.matrix)
  }
  pierInst.instanceMatrix.needsUpdate = true
  capInst.instanceMatrix.needsUpdate = true
  railwaySystem.add(pierInst, capInst)

  // 4. V35 博物馆级北欧极光蒸汽列车（全细节精雕机车/煤水车/双层天窗观景客车 + 真实车钩缓冲器与折叠风挡连接！）
  const trainRed = getWatercolorRoofMat('#bc2e24', 73)
  const trainDarkRed = getWatercolorRoofMat('#8b1e18', 74)
  const trainIron = paperMat('#222a38', { roughness: 0.48, metalness: 0.38 })
  const trainBrass = paperMat('#ecc059', { roughness: 0.28, metalness: 0.62 })
  const trainChrome = paperMat('#d8e4f2', { roughness: 0.25, metalness: 0.7 })
  const trainSnowRoof = getWatercolorRoofMat('#f4f9ff', 76, true)
  const bellowsMat = paperMat('#1e2430', { roughness: 0.85, metalness: 0.12 })
  const cabGlowMat = glowMat(0xffe08a, 2.4)
  const tailRedMat = glowMat(0xff3838, 2.6)

  // 512×256 精绘水彩客车侧壁（拱形黄铜窗框 + 奶油窗帘 + 暖光纵深 + 金线腰带 + 底部霜雪）
  const makeCoachSideMat = (id: string, bodyHex: string, seed: number) => {
    const tex = makeWatercolorTexture(id, 512, 256, (k, w, h) => {
      paintWatercolorBase(k, w, h, bodyHex, seed)
      // 顶部檐口饰带 & 下半实木护墙板
      k.fillStyle = 'rgba(16, 12, 10, 0.28)'
      k.fillRect(0, 0, w, h * 0.08)
      k.fillRect(0, h * 0.58, w, h * 0.42)
      // 双道精致黄铜腰线与底沿金饰
      k.fillStyle = '#ecc059'
      k.fillRect(0, h * 0.555, w, h * 0.032)
      k.fillRect(0, h * 0.605, w, h * 0.018)
      k.fillRect(0, h * 0.885, w, h * 0.032)
      // 护墙板竖向铆钉压条
      k.fillStyle = 'rgba(255, 224, 140, 0.18)'
      for (let pi = 1; pi < 8; pi++) {
        k.fillRect(w * (pi / 8), h * 0.63, 2, h * 0.24)
      }
      // 4 扇独立暖光拱形观景窗 + 奶油色斜拉窗帘 + 精致黄铜十字窗格
      for (let wi = 0; wi < 4; wi++) {
        const wx = w * (0.075 + wi * 0.222)
        const wy = h * 0.14
        const ww = w * 0.172
        const wh = h * 0.365
        // 外层深胡桃木+黄铜双层窗框
        k.fillStyle = '#332016'
        k.fillRect(wx - 5, wy - 5, ww + 10, wh + 10)
        k.strokeStyle = '#ecc059'
        k.lineWidth = 2.5
        k.strokeRect(wx - 3, wy - 3, ww + 6, wh + 6)
        // 温暖渐变内舱光
        const grad = k.createLinearGradient(wx, wy, wx, wy + wh)
        grad.addColorStop(0, '#fff0b0')
        grad.addColorStop(0.55, '#ffd774')
        grad.addColorStop(1, '#f4a946')
        k.fillStyle = grad
        k.fillRect(wx, wy, ww, wh)
        // 两侧奶油色微卷窗帘
        k.fillStyle = 'rgba(138, 42, 34, 0.55)'
        k.beginPath()
        k.moveTo(wx, wy); k.lineTo(wx + ww * 0.24, wy); k.quadraticCurveTo(wx + ww * 0.12, wy + wh * 0.5, wx, wy + wh * 0.72); k.closePath(); k.fill()
        k.beginPath()
        k.moveTo(wx + ww, wy); k.lineTo(wx + ww * 0.76, wy); k.quadraticCurveTo(wx + ww * 0.88, wy + wh * 0.5, wx + ww, wy + wh * 0.72); k.closePath(); k.fill()
        // 十字木窗格与上拱圆角饰
        k.fillStyle = '#472d1e'
        k.fillRect(wx + ww * 0.48, wy, 4, wh)
        k.fillRect(wx, wy + wh * 0.44, ww, 4)
      }
      // 底部细微白雪霜边
      k.fillStyle = 'rgba(244, 249, 255, 0.32)'
      k.fillRect(0, h * 0.94, w, h * 0.06)
    })
    return new THREE.MeshStandardMaterial({
      map: tex,
      bumpMap: getPaperBumpTexture(),
      bumpScale: 0.028,
      roughness: 0.72,
      metalness: 0.1,
      emissive: new THREE.Color(0xffc864),
      emissiveIntensity: 0.3,
    })
  }

  // 客车端壁贴图（中央带黄铜暖光门窗的端面过道门，避免侧面四窗错误贴到车头车尾！）
  const makeCoachEndMat = (id: string, bodyHex: string, seed: number) => {
    const tex = makeWatercolorTexture(id, 192, 256, (k, w, h) => {
      paintWatercolorBase(k, w, h, bodyHex, seed)
      k.fillStyle = '#ecc059'
      k.fillRect(0, h * 0.56, w, h * 0.03)
      // 中央过道门
      k.fillStyle = '#2d1c14'
      k.fillRect(w * 0.3, h * 0.16, w * 0.4, h * 0.78)
      k.strokeStyle = '#ecc059'
      k.lineWidth = 3
      k.strokeRect(w * 0.3, h * 0.16, w * 0.4, h * 0.78)
      k.fillStyle = '#ffe28a'
      k.fillRect(w * 0.36, h * 0.22, w * 0.28, h * 0.32)
    })
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.78,
      metalness: 0.08,
      emissive: new THREE.Color(0xffc864),
      emissiveIntensity: 0.2,
    })
  }

  const coachMatGreen = makeCoachSideMat('coach_green_v35', '#1f5b4a', 111)
  const coachEndGreen = makeCoachEndMat('coach_end_green_v35', '#1f5b4a', 113)
  const coachMatNavy = makeCoachSideMat('coach_navy_v35', '#234a7a', 112)
  const coachEndNavy = makeCoachEndMat('coach_end_navy_v35', '#234a7a', 114)
  const coachTopMat = paperMat('#1e2532', { roughness: 0.8 })

  // 通用双圆缓冲器组件（车头/车尾端梁标志性欧式火车细节）
  const bufStemGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.08, 6)
  const bufPlateGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.02, 8)
  const addEndBuffers = (parent: THREE.Group, zEnd: number, dir: 1 | -1, yPos = 0.175) => {
    const beam = makeMesh(new THREE.BoxGeometry(0.42, 0.085, 0.045), trainDarkRed, false, false, 'none')
    beam.position.set(0, yPos, zEnd)
    parent.add(beam)
    for (const bx of [-0.135, 0.135]) {
      const stem = makeMesh(bufStemGeo, trainIron, false, false, 'none')
      stem.rotation.x = Math.PI / 2
      stem.position.set(bx, yPos, zEnd + dir * 0.045)
      const plate = makeMesh(bufPlateGeo, trainChrome, false, false, 'none')
      plate.rotation.x = Math.PI / 2
      plate.position.set(bx, yPos, zEnd + dir * 0.085)
      parent.add(stem, plate)
    }
  }

  // 正确欧拉轴向的滚动车轮组件（外层固定横置轮轴，内层绕自身局部 Y 轴平滑滚动，绝不歪斜！）
  const wheelSpinners: THREE.Group[] = []
  const addWheelPair = (parent: THREE.Group, zPos: number, radius: number) => {
    const axle = makeMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 6), trainIron, false, false, 'none')
    axle.rotation.z = Math.PI / 2
    axle.position.set(0, radius, zPos)
    parent.add(axle)
    for (const sx of [-0.155, 0.155]) {
      const mount = new THREE.Group()
      mount.position.set(sx, radius, zPos)
      mount.rotation.z = Math.PI / 2
      const spinner = new THREE.Group()
      const wheel = makeMesh(new THREE.CylinderGeometry(radius, radius, 0.045, 12), trainRed, false, false, 'none')
      const rim = makeMesh(new THREE.CylinderGeometry(radius * 1.04, radius * 1.04, 0.03, 12), trainChrome, false, false, 'none')
      const hub = makeMesh(new THREE.CylinderGeometry(radius * 0.32, radius * 0.32, 0.055, 8), trainBrass, false, false, 'none')
      const spokeA = makeMesh(new THREE.BoxGeometry(radius * 1.85, 0.048, 0.02), trainBrass, false, false, 'none')
      const spokeB = makeMesh(new THREE.BoxGeometry(0.02, 0.048, radius * 1.85), trainBrass, false, false, 'none')
      spinner.add(wheel, rim, hub, spokeA, spokeB)
      mount.add(spinner)
      parent.add(mount)
      wheelSpinners.push(spinner)
    }
  }

  // 第 1 节：经典北欧精雕蒸汽机车头（全长 ~1.48，局部 +Z 为车头前进方向）
  const loco = new THREE.Group()
  const lFrame = makeMesh(new THREE.BoxGeometry(0.38, 0.095, 1.28), trainIron)
  lFrame.position.set(0, 0.18, 0.02)
  // 两侧红色金边走台板 + 锅炉黄铜扶手 + 蒸汽气缸
  for (const sx of [-1, 1]) {
    const walk = makeMesh(new THREE.BoxGeometry(0.07, 0.03, 1.12), trainRed, false, false, 'none')
    walk.position.set(sx * 0.21, 0.26, 0.08)
    const walkTrim = makeMesh(new THREE.BoxGeometry(0.018, 0.032, 1.13), trainBrass, false, false, 'none')
    walkTrim.position.set(sx * 0.245, 0.26, 0.08)
    const handrail = makeMesh(new THREE.CylinderGeometry(0.01, 0.01, 0.84, 5), trainBrass, false, false, 'none')
    handrail.rotation.x = Math.PI / 2
    handrail.position.set(sx * 0.195, 0.46, 0.22)
    const cyl = makeMesh(new THREE.CylinderGeometry(0.068, 0.068, 0.24, 10), trainIron, false, false, 'none')
    cyl.rotation.x = Math.PI / 2
    cyl.position.set(sx * 0.19, 0.16, 0.44)
    const cylCap = makeMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 10), trainBrass, false, false, 'none')
    cylCap.rotation.x = Math.PI / 2
    cylCap.position.set(sx * 0.19, 0.16, 0.565)
    loco.add(walk, walkTrim, handrail, cyl, cylCap)
  }
  // 精致栅栏式 V 形黄铜排障器（牛栏）+ 前端红梁双圆缓冲器 + 双侧暖光车头小灯
  addEndBuffers(loco, 0.66, 1, 0.175)
  addEndBuffers(loco, -0.62, -1, 0.175)
  const pilotBase = makeMesh(new THREE.ConeGeometry(0.22, 0.28, 4), trainIron, false, false, 'none')
  pilotBase.rotation.x = Math.PI / 2
  pilotBase.rotation.y = Math.PI / 4
  pilotBase.scale.set(1.0, 1.0, 0.52)
  pilotBase.position.set(0, 0.105, 0.78)
  loco.add(pilotBase)
  for (let pi = -2; pi <= 2; pi++) {
    const bar = makeMesh(new THREE.BoxGeometry(0.016, 0.15, 0.022), trainBrass, false, false, 'none')
    bar.position.set(pi * 0.055, 0.115, 0.82 - Math.abs(pi) * 0.038)
    bar.rotation.x = 0.52
    loco.add(bar)
  }
  for (const lx of [-0.145, 0.145]) {
    const mLamp = makeMesh(new THREE.CylinderGeometry(0.028, 0.032, 0.075, 6), trainBrass, false, false, 'none')
    mLamp.position.set(lx, 0.27, 0.65)
    const mLens = makeMesh(new THREE.OctahedronGeometry(0.026, 0), cabGlowMat, false, false, 'none')
    mLens.position.set(lx, 0.27, 0.68)
    loco.add(mLamp, mLens)
  }
  // 圆柱黑铁锅炉 + 4 道黄铜箍环 + 烟箱盖与金色铭牌
  const boiler = makeMesh(new THREE.CylinderGeometry(0.18, 0.18, 0.82, 16), trainIron)
  boiler.rotation.x = Math.PI / 2
  boiler.position.set(0, 0.41, 0.22)
  for (const bz of [-0.08, 0.12, 0.32, 0.52]) {
    const band = makeMesh(new THREE.TorusGeometry(0.184, 0.014, 6, 16), trainBrass, false, false, 'none')
    band.position.set(0, 0.41, bz)
    loco.add(band)
  }
  const smokeboxCap = makeMesh(new THREE.CylinderGeometry(0.145, 0.18, 0.095, 16), trainIron)
  smokeboxCap.rotation.x = Math.PI / 2
  smokeboxCap.position.set(0, 0.41, 0.64)
  const numberPlate = makeMesh(new THREE.CylinderGeometry(0.058, 0.058, 0.024, 12), trainBrass, false, false, 'none')
  numberPlate.rotation.x = Math.PI / 2
  numberPlate.position.set(0, 0.41, 0.695)
  // 经典喇叭形黄铜烟囱 + 蒸汽包 + 沙箱 + 暖光主大灯与光锥
  const stackBase = makeMesh(new THREE.CylinderGeometry(0.056, 0.078, 0.28, 12), trainIron)
  stackBase.position.set(0, 0.67, 0.46)
  const stackFlare = makeMesh(new THREE.CylinderGeometry(0.118, 0.06, 0.15, 12), trainBrass)
  stackFlare.position.set(0, 0.84, 0.46)
  const steamDome = makeMesh(new THREE.CylinderGeometry(0.075, 0.095, 0.17, 12), trainBrass)
  steamDome.position.set(0, 0.63, 0.2)
  const sandDome = makeMesh(new THREE.CylinderGeometry(0.068, 0.085, 0.13, 12), trainRed)
  sandDome.position.set(0, 0.61, -0.02)
  const whistle = makeMesh(new THREE.CylinderGeometry(0.018, 0.022, 0.11, 6), trainBrass, false, false, 'none')
  whistle.position.set(0.055, 0.64, -0.14)
  const headlampBox = makeMesh(new THREE.CylinderGeometry(0.072, 0.082, 0.12, 10), trainBrass)
  headlampBox.rotation.x = Math.PI / 2
  headlampBox.position.set(0, 0.56, 0.66)
  const headlampLens = makeMesh(new THREE.OctahedronGeometry(0.065, 0), glowMat(0xfff2a8, 2.8), false, false, 'none')
  headlampLens.position.set(0, 0.56, 0.72)
  const headBeam = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 1.45, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }),
  )
  headBeam.rotation.x = -Math.PI / 2
  headBeam.position.set(0, 0.52, 1.44)
  // 朱红金边司炉驾驶室（拱形覆雪悬挑屋顶 + 双侧/正面镶金框暖光窗）
  const cabBody = makeMesh(new THREE.BoxGeometry(0.46, 0.48, 0.46), trainRed)
  cabBody.position.set(0, 0.47, -0.35)
  const cabStripe = makeMesh(new THREE.BoxGeometry(0.475, 0.036, 0.475), trainBrass, false, false, 'none')
  cabStripe.position.set(0, 0.36, -0.35)
  const cabWinFrameL = makeMesh(new THREE.BoxGeometry(0.024, 0.22, 0.26), trainBrass, false, false, 'none')
  cabWinFrameL.position.set(-0.232, 0.54, -0.35)
  const cabWinL = makeMesh(new THREE.BoxGeometry(0.03, 0.18, 0.22), cabGlowMat, false, false, 'none')
  cabWinL.position.set(-0.235, 0.54, -0.35)
  const cabWinFrameR = makeMesh(new THREE.BoxGeometry(0.024, 0.22, 0.26), trainBrass, false, false, 'none')
  cabWinFrameR.position.set(0.232, 0.54, -0.35)
  const cabWinR = makeMesh(new THREE.BoxGeometry(0.03, 0.18, 0.22), cabGlowMat, false, false, 'none')
  cabWinR.position.set(0.235, 0.54, -0.35)
  const cabFrontWinL = makeMesh(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 10), cabGlowMat, false, false, 'none')
  cabFrontWinL.rotation.x = Math.PI / 2
  cabFrontWinL.position.set(-0.135, 0.57, -0.115)
  const cabFrontWinR = makeMesh(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 10), cabGlowMat, false, false, 'none')
  cabFrontWinR.rotation.x = Math.PI / 2
  cabFrontWinR.position.set(0.135, 0.57, -0.115)
  const cabRoofBase = makeMesh(new THREE.BoxGeometry(0.54, 0.06, 0.58), trainIron)
  cabRoofBase.position.set(0, 0.725, -0.36)
  const cabRoofArch = makeMesh(new THREE.CylinderGeometry(0.265, 0.265, 0.58, 12, 1, false, 0, Math.PI), trainSnowRoof)
  cabRoofArch.rotation.z = Math.PI / 2
  cabRoofArch.rotation.y = Math.PI / 2
  cabRoofArch.scale.set(1, 1, 0.42)
  cabRoofArch.position.set(0, 0.745, -0.36)
  // 两侧联动推杆
  const rodL = makeMesh(new THREE.BoxGeometry(0.024, 0.04, 0.76), trainChrome, false, false, 'none')
  rodL.position.set(-0.205, 0.135, 0.06)
  const rodR = makeMesh(new THREE.BoxGeometry(0.024, 0.04, 0.76), trainChrome, false, false, 'none')
  rodR.position.set(0.205, 0.135, 0.06)
  addWheelPair(loco, 0.44, 0.105)
  addWheelPair(loco, 0.08, 0.145)
  addWheelPair(loco, -0.28, 0.145)
  loco.add(
    lFrame, boiler, smokeboxCap, numberPlate, stackBase, stackFlare, steamDome, sandDome, whistle,
    headlampBox, headlampLens, headBeam, cabBody, cabStripe, cabWinFrameL, cabWinL, cabWinFrameR, cabWinR,
    cabFrontWinL, cabFrontWinR, cabRoofBase, cabRoofArch, rodL, rodR,
  )
  railwaySystem.add(loco)

  // 第 2 节：红金精雕煤水车（满载炭黑纸煤块 + 金徽饰板 + 双端缓冲器 + 车尾爬梯）
  const tender = new THREE.Group()
  const tFrame = makeMesh(new THREE.BoxGeometry(0.38, 0.095, 0.78), trainIron)
  tFrame.position.y = 0.175
  const tBody = makeMesh(new THREE.BoxGeometry(0.42, 0.34, 0.7), trainRed)
  tBody.position.y = 0.37
  const tGoldBelt = makeMesh(new THREE.BoxGeometry(0.435, 0.036, 0.715), trainBrass, false, false, 'none')
  tGoldBelt.position.y = 0.38
  const tCrestL = makeMesh(new THREE.BoxGeometry(0.018, 0.12, 0.28), trainBrass, false, false, 'none')
  tCrestL.position.set(-0.215, 0.38, 0)
  const tCrestR = makeMesh(new THREE.BoxGeometry(0.018, 0.12, 0.28), trainBrass, false, false, 'none')
  tCrestR.position.set(0.215, 0.38, 0)
  const tRim = makeMesh(new THREE.BoxGeometry(0.46, 0.06, 0.74), trainIron)
  tRim.position.y = 0.555
  const tRimGold = makeMesh(new THREE.BoxGeometry(0.47, 0.022, 0.75), trainBrass, false, false, 'none')
  tRimGold.position.y = 0.585
  addEndBuffers(tender, 0.39, 1, 0.175)
  addEndBuffers(tender, -0.39, -1, 0.175)
  const coalGeo = new THREE.DodecahedronGeometry(0.088, 0)
  const coalMat = paperMat(0x1b1f29)
  for (let ci = 0; ci < 8; ci++) {
    const coal = makeMesh(coalGeo, coalMat, false, false, 'none')
    coal.position.set((ci % 2 === 0 ? -0.075 : 0.075), 0.59 + (ci % 3) * 0.03, -0.21 + Math.floor(ci / 2) * 0.13)
    tender.add(coal)
  }
  addWheelPair(tender, 0.2, 0.105)
  addWheelPair(tender, -0.2, 0.105)
  tender.add(tFrame, tBody, tGoldBelt, tCrestL, tCrestR, tRim, tRimGold)
  railwaySystem.add(tender)

  // 第 3、4 节：手绘水彩双层天窗复古观景客车（六面独立贴图 + 发光天窗 + 开放式黄铜观景露台 + 转向架侧板！）
  const bogieSideGeo = new THREE.BoxGeometry(0.03, 0.075, 0.28)
  const stanchionGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.42, 5)
  const makeCoach = (sideMat: THREE.Material, endMat: THREE.Material, isTailCoach = false) => {
    const cg = new THREE.Group()
    const cFrame = makeMesh(new THREE.BoxGeometry(0.4, 0.09, 1.12), trainIron)
    cFrame.position.y = 0.175
    // 转向架侧护板
    for (const bz of [-0.34, 0.34]) {
      for (const sx of [-0.195, 0.195]) {
        const bogie = makeMesh(bogieSideGeo, trainIron, false, false, 'none')
        bogie.position.set(sx, 0.125, bz)
        cg.add(bogie)
      }
    }
    const cBody = makeMesh(
      new THREE.BoxGeometry(0.44, 0.43, 0.9),
      [sideMat, sideMat, coachTopMat, coachTopMat, endMat, endMat],
    )
    cBody.position.y = 0.43
    // 拱形覆雪主车顶 + 暖光高侧天窗（Clerestory）
    const roofLow = makeMesh(new THREE.BoxGeometry(0.5, 0.06, 1.12), trainSnowRoof)
    roofLow.position.y = 0.67
    const roofTrim = makeMesh(new THREE.BoxGeometry(0.51, 0.02, 1.13), trainBrass, false, false, 'none')
    roofTrim.position.y = 0.64
    const clerestoryGlow = makeMesh(new THREE.BoxGeometry(0.24, 0.065, 0.8), cabGlowMat, false, false, 'none')
    clerestoryGlow.position.y = 0.725
    const roofClerestory = makeMesh(new THREE.BoxGeometry(0.29, 0.055, 0.86), trainSnowRoof)
    roofClerestory.position.y = 0.77
    // 双端开放式黄铜观景露台立柱 + 护栏 + 双圆缓冲器
    addEndBuffers(cg, 0.56, 1, 0.175)
    addEndBuffers(cg, -0.56, -1, 0.175)
    for (const bz of [-0.53, 0.53]) {
      const railTop = makeMesh(new THREE.BoxGeometry(0.38, 0.025, 0.025), trainBrass, false, false, 'none')
      railTop.position.set(0, 0.36, bz)
      const railMid = makeMesh(new THREE.BoxGeometry(0.38, 0.02, 0.02), trainBrass, false, false, 'none')
      railMid.position.set(0, 0.28, bz)
      cg.add(railTop, railMid)
      for (const sx of [-0.18, 0.18]) {
        const post = makeMesh(stanchionGeo, trainBrass, false, false, 'none')
        post.position.set(sx, 0.43, bz)
        cg.add(post)
      }
    }
    // 尾车双盏红宝石尾灯
    if (isTailCoach) {
      for (const tx of [-0.15, 0.15]) {
        const tLamp = makeMesh(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 6), trainBrass, false, false, 'none')
        tLamp.rotation.x = Math.PI / 2
        tLamp.position.set(tx, 0.52, -0.47)
        const tLens = makeMesh(new THREE.OctahedronGeometry(0.024, 0), tailRedMat, false, false, 'none')
        tLens.position.set(tx, 0.52, -0.495)
        cg.add(tLamp, tLens)
      }
    }
    addWheelPair(cg, 0.34, 0.105)
    addWheelPair(cg, -0.34, 0.105)
    cg.add(cFrame, cBody, roofLow, roofTrim, clerestoryGlow, roofClerestory)
    return cg
  }
  const coach1 = makeCoach(coachMatGreen, coachEndGreen, false)
  const coach2 = makeCoach(coachMatNavy, coachEndNavy, true)
  railwaySystem.add(coach1, coach2)

  // 按轨道实际弧长精确计算编组间距（车体首尾紧凑间距仅 ~0.16，再由动态铰接车钩与折叠风挡无缝连成一体！）
  const trackLen = trackCurve.getLength()
  const offTender = -(0.64 + 0.39 + 0.16) / trackLen
  const offCoach1 = offTender - (0.39 + 0.56 + 0.18) / trackLen
  const offCoach2 = offCoach1 - (0.56 + 0.56 + 0.18) / trackLen

  const trainConsist: Array<{ g: THREE.Group; offset: number }> = [
    { g: loco, offset: 0 },
    { g: tender, offset: offTender },
    { g: coach1, offset: offCoach1 },
    { g: coach2, offset: offCoach2 },
  ]

  // 3 组实时随弯道铰接的物理车钩 + 折叠风挡连接廊（彻底告别车厢脱节悬空！）
  const makeCoupler = (withGangway: boolean) => {
    const g = new THREE.Group()
    // 中央重型黑铁牵引车钩连杆 + 链环
    const drawbar = makeMesh(new THREE.BoxGeometry(0.06, 0.045, 0.34), trainIron, false, false, 'none')
    drawbar.position.set(0, 0.175, 0)
    const hookPin = makeMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.075, 6), trainBrass, false, false, 'none')
    hookPin.position.set(0, 0.18, 0)
    // 两侧缓冲顶杆套筒
    for (const bx of [-0.135, 0.135]) {
      const hose = makeMesh(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 6), trainIron, false, false, 'none')
      hose.rotation.x = Math.PI / 2
      hose.position.set(bx, 0.175, 0)
      g.add(hose)
    }
    g.add(drawbar, hookPin)
    if (withGangway) {
      // 客车之间深灰三折橡胶风挡连接廊（弯道自动对齐两车中点与切线！）
      for (const gz of [-0.07, 0, 0.07]) {
        const rib = makeMesh(new THREE.BoxGeometry(0.24, 0.38, 0.055), bellowsMat, false, false, 'none')
        rib.position.set(0, 0.42, gz)
        g.add(rib)
      }
      const gangTop = makeMesh(new THREE.BoxGeometry(0.26, 0.03, 0.24), trainIron, false, false, 'none')
      gangTop.position.set(0, 0.62, 0)
      g.add(gangTop)
    } else {
      // 机车与煤水车之间的黑铁渡板
      const apron = makeMesh(new THREE.BoxGeometry(0.32, 0.025, 0.26), trainIron, false, false, 'none')
      apron.position.set(0, 0.23, 0)
      g.add(apron)
    }
    railwaySystem.add(g)
    return g
  }
  const trainCouplers: Array<{ g: THREE.Group; offset: number }> = [
    { g: makeCoupler(false), offset: offTender * 0.54 },
    { g: makeCoupler(true), offset: (offTender + offCoach1) * 0.5 },
    { g: makeCoupler(true), offset: (offCoach1 + offCoach2) * 0.5 },
  ]

  const trainSteam: Array<{ m: THREE.Mesh; ph: number }> = []
  const steamMat = paperMat(0xf7fbff)
  for (let si = 0; si < 6; si++) {
    const puff = new THREE.Mesh(new THREE.OctahedronGeometry(0.11 + si * 0.022, 0), steamMat)
    railwaySystem.add(puff)
    trainSteam.push({ m: puff, ph: si / 6 })
  }

  // 5. 巨型发光圣诞星光树（高 2.55）
  const xmasTree = new THREE.Group()
  const xtTrunk = makeMesh(new THREE.CylinderGeometry(0.16, 0.22, 0.45, 6), paperMat(0x5e3e28))
  xtTrunk.position.y = 0.22
  xmasTree.add(xtTrunk)
  const xtTiers: Array<[number, number, number]> = [
    [1.0, 0.85, 0.78], [0.8, 0.78, 1.32], [0.6, 0.7, 1.8], [0.38, 0.58, 2.2],
  ]
  xtTiers.forEach(([r, h, y], ti) => {
    const cone = makeMesh(new THREE.ConeGeometry(r, h, 8), getWatercolorRoofMat('#26664c', 82 + ti, true))
    cone.position.y = y
    const garland = makeMesh(new THREE.TorusGeometry(r * 0.78, 0.036, 6, 16), glowMat(0xffd466, 2.0), false, false, 'none')
    garland.rotation.x = Math.PI / 2 + 0.15
    garland.position.y = y - h * 0.24
    xmasTree.add(cone, garland)
    for (let oi = 0; oi < 4; oi++) {
      const ang = (oi / 4) * TAU + ti * 0.7
      const orn = makeMesh(new THREE.OctahedronGeometry(0.075, 0), glowMat(oi % 2 === 0 ? 0xff4d3d : 0xffe078, 2.2), false, false, 'none')
      orn.position.set(Math.cos(ang) * r * 0.82, y - h * 0.28, Math.sin(ang) * r * 0.82)
      xmasTree.add(orn)
    }
  })
  const xmasStar = makeMesh(new THREE.OctahedronGeometry(0.24, 0), glowMat(0xffe680, 2.8), false, false, 'none')
  xmasStar.position.y = 2.66
  xmasTree.add(xmasStar)
  addContactShadow(xmasTree, 2.1, 2.1, 0.015, 0.65)
  xmasTree.position.set(3.05, 0.28, 1.25)
  reg(xmasTree, 0.14)

  // 6. 双层积雪阿尔卑斯山脊
  const snowRidge1 = makePaperMountainRidge(12.2, 2.6, '#b8cde0', 41, { snowy: true, thickness: 0.1 })
  snowRidge1.position.set(-0.1, 0.28, -3.72)
  reg(snowRidge1, 0.05)

  const snowRidge2 = makePaperMountainRidge(9.0, 1.75, '#cfe0ee', 47, { snowy: true, thickness: 0.09 })
  snowRidge2.position.set(0.4, 0.28, -3.48)
  reg(snowRidge2, 0.07)

  // 7. 极光雪国皇家大钟城堡（零穿模门顶花环与玫瑰花窗 + 走动黄金时钟指针）
  const cathedral = new THREE.Group()
  const castleStone = getTerrainPaperMat('#d6e2ef', 75, '#eef5fc')
  const castleTrim = getTerrainPaperMat('#b8cbe0', 76, '#dce8f5')
  const spireRoofMat = getWatercolorRoofMat('#39567d', 78, true)
  const snowCapMat = getWatercolorRoofMat('#f2f8ff', 79, true)
  const goldMat = paperMat('#ecc059', { roughness: 0.36, metalness: 0.45 })

  const terrace = makeMesh(new THREE.BoxGeometry(4.4, 0.34, 2.7), castleTrim)
  terrace.position.set(0, 0.17, 0)
  const grandSteps = makeMesh(new THREE.BoxGeometry(1.55, 0.2, 0.62), castleStone)
  grandSteps.position.set(0, 0.1, 1.52)
  cathedral.add(terrace, grandSteps)

  const mainKeep = makeMesh(new THREE.BoxGeometry(2.95, 1.65, 1.95), castleStone)
  mainKeep.position.set(0, 0.34 + 0.825, -0.05)
  const keepRoof = makeMesh(new THREE.BoxGeometry(3.08, 0.16, 2.08), snowCapMat)
  keepRoof.position.set(0, 0.34 + 1.68, -0.05)
  cathedral.add(mainKeep, keepRoof)

  const portalFrame = makeMesh(new THREE.BoxGeometry(0.92, 1.0, 0.24), castleTrim)
  portalFrame.position.set(0, 0.34 + 0.5, 0.98)
  const portalGlow = makeMesh(new THREE.BoxGeometry(0.54, 0.72, 0.06), glowMat(0xffc95c, 2.1), false, false, 'dark')
  portalGlow.position.set(0, 0.34 + 0.38, 1.1)
  const wreath = makeMesh(new THREE.TorusGeometry(0.125, 0.032, 6, 14), paperMat(0x2d6b47), false, false, 'none')
  wreath.position.set(0, 0.34 + 0.86, 1.125)
  const wreathBow = makeMesh(new THREE.OctahedronGeometry(0.045, 0), glowMat(0xff4a3d, 2.0), false, false, 'none')
  wreathBow.position.set(0, 0.34 + 0.72, 1.145)
  const roseBezel = makeMesh(new THREE.TorusGeometry(0.165, 0.028, 6, 14), castleTrim, false, false, 'none')
  roseBezel.position.set(0, 0.34 + 1.33, 0.955)
  const roseWin = makeMesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 12), glowMat(0xffd87a, 1.9), false, false, 'none')
  roseWin.rotation.x = Math.PI / 2
  roseWin.position.set(0, 0.34 + 1.33, 0.945)
  cathedral.add(portalFrame, portalGlow, wreath, wreathBow, roseBezel, roseWin)

  for (const lx of [-0.56, 0.56]) {
    const lamp = makeMesh(new THREE.OctahedronGeometry(0.085, 0), glowMat(0xffd678, 2.4), false, false, 'none')
    lamp.position.set(lx, 0.34 + 0.7, 1.13)
    cathedral.add(lamp)
  }

  for (const wx of [-1.02, -0.62, 0.62, 1.02]) {
    const win = makeMesh(new THREE.BoxGeometry(0.24, 0.5, 0.06), glowMat(0xffd26a, 1.95), false, false, 'dark')
    win.position.set(wx, 0.34 + 1.08, 0.94)
    cathedral.add(win)
  }
  for (let i = -4; i <= 4; i++) {
    const merlon = makeMesh(new THREE.BoxGeometry(0.22, 0.2, 0.16), castleStone)
    merlon.position.set(i * 0.34, 0.34 + 1.84, 0.92)
    cathedral.add(merlon)
  }

  const clockTower = makeMesh(new THREE.BoxGeometry(1.18, 3.38, 1.18), castleStone)
  clockTower.position.set(0, 0.34 + 1.69, 0.12)
  const towerCrown = makeMesh(new THREE.BoxGeometry(1.34, 0.22, 1.34), castleTrim)
  towerCrown.position.set(0, 0.34 + 3.4, 0.12)
  const mainSpire = makeMesh(new THREE.ConeGeometry(0.88, 1.88, 4), spireRoofMat)
  mainSpire.rotation.y = Math.PI / 4
  mainSpire.position.set(0, 0.34 + 4.42, 0.12)
  const mainFinial = makeMesh(new THREE.OctahedronGeometry(0.16, 0), glowMat(0xffe184, 2.4), false, false, 'none')
  mainFinial.position.set(0, 0.34 + 5.44, 0.12)
  cathedral.add(clockTower, towerCrown, mainSpire, mainFinial)

  // V36 博物馆级哥特皇家大钟楼（双层雕花金框 + 12 颗立体金铆钉 + 尖拱金檐 + 镂空黑檀黑桃时针/鎏金矛形分针/朱红扫秒针！）
  const clockY = 0.34 + 2.66
  const clockHousing = makeMesh(new THREE.CylinderGeometry(0.62, 0.65, 0.18, 24), castleTrim)
  clockHousing.rotation.x = Math.PI / 2
  clockHousing.position.set(0, clockY, 0.74)
  const clockOuterBezel = makeMesh(new THREE.TorusGeometry(0.57, 0.055, 10, 32), goldMat, false, false, 'none')
  clockOuterBezel.position.set(0, clockY, 0.835)
  const clockInnerBezel = makeMesh(new THREE.TorusGeometry(0.505, 0.02, 8, 32), paperMat('#47321d', { roughness: 0.4, metalness: 0.5 }), false, false, 'none')
  clockInnerBezel.position.set(0, clockY, 0.848)
  const studGeo = new THREE.OctahedronGeometry(0.028, 0)
  for (let si = 0; si < 12; si++) {
    const a = (si / 12) * TAU
    const stud = makeMesh(studGeo, goldMat, false, false, 'none')
    stud.position.set(Math.cos(a) * 0.57, clockY + Math.sin(a) * 0.57, 0.875)
    cathedral.add(stud)
  }
  const clockArchL = makeMesh(new THREE.BoxGeometry(0.56, 0.065, 0.14), goldMat, false, false, 'none')
  clockArchL.position.set(-0.22, clockY + 0.58, 0.79)
  clockArchL.rotation.z = 0.62
  const clockArchR = makeMesh(new THREE.BoxGeometry(0.56, 0.065, 0.14), goldMat, false, false, 'none')
  clockArchR.position.set(0.22, clockY + 0.58, 0.79)
  clockArchR.rotation.z = -0.62
  const clockCrownGem = makeMesh(new THREE.OctahedronGeometry(0.08, 0), glowMat(0xffe284, 2.4), false, false, 'none')
  clockCrownGem.position.set(0, clockY + 0.76, 0.81)

  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.51, 32), getClockFaceMat())
  clockFace.position.set(0, clockY, 0.845)

  // 雕花黑檀镶金黑桃形时针
  const handDarkMat = paperMat('#1c1410', { roughness: 0.35, metalness: 0.45 })
  const hourHand = new THREE.Group()
  hourHand.position.set(0, clockY, 0.862)
  const hStem = makeMesh(new THREE.BoxGeometry(0.036, 0.25, 0.016), handDarkMat, false, false, 'none')
  hStem.position.y = 0.095
  const hSpade = makeMesh(new THREE.OctahedronGeometry(0.054, 0), handDarkMat, false, false, 'none')
  hSpade.scale.set(0.85, 1.35, 0.32)
  hSpade.position.y = 0.23
  const hTip = makeMesh(new THREE.ConeGeometry(0.024, 0.085, 4), goldMat, false, false, 'none')
  hTip.position.y = 0.295
  const hTail = makeMesh(new THREE.OctahedronGeometry(0.032, 0), goldMat, false, false, 'none')
  hTail.scale.set(0.8, 1.1, 0.3)
  hTail.position.y = -0.065
  hourHand.add(hStem, hSpade, hTip, hTail)

  // 雕花鎏金矛形长分针
  const minuteHand = new THREE.Group()
  minuteHand.position.set(0, clockY, 0.876)
  const mStem = makeMesh(new THREE.BoxGeometry(0.026, 0.36, 0.016), handDarkMat, false, false, 'none')
  mStem.position.y = 0.145
  const mGoldSpine = makeMesh(new THREE.BoxGeometry(0.014, 0.34, 0.02), goldMat, false, false, 'none')
  mGoldSpine.position.y = 0.15
  const mSpear = makeMesh(new THREE.ConeGeometry(0.028, 0.11, 4), goldMat, false, false, 'none')
  mSpear.position.y = 0.36
  const mTail = makeMesh(new THREE.BoxGeometry(0.028, 0.08, 0.016), goldMat, false, false, 'none')
  mTail.position.y = -0.065
  minuteHand.add(mStem, mGoldSpine, mSpear, mTail)

  // 精致纤细朱红鎏金扫秒针
  const secondHand = new THREE.Group()
  secondHand.position.set(0, clockY, 0.888)
  const sStem = makeMesh(new THREE.BoxGeometry(0.011, 0.44, 0.01), glowMat(0xff5240, 2.0), false, false, 'none')
  sStem.position.y = 0.155
  const sTail = makeMesh(new THREE.OctahedronGeometry(0.022, 0), glowMat(0xff5240, 2.0), false, false, 'none')
  sTail.scale.set(0.8, 1.2, 0.3)
  sTail.position.y = -0.075
  secondHand.add(sStem, sTail)

  // 双层中心金色玫瑰铆钉轴心
  const clockPinOuter = makeMesh(new THREE.CylinderGeometry(0.052, 0.058, 0.026, 12), goldMat, false, false, 'none')
  clockPinOuter.rotation.x = Math.PI / 2
  clockPinOuter.position.set(0, clockY, 0.892)
  const clockPin = makeMesh(new THREE.OctahedronGeometry(0.036, 0), glowMat(0xffe688, 2.4), false, false, 'none')
  clockPin.position.set(0, clockY, 0.908)
  cathedral.add(clockHousing, clockOuterBezel, clockInnerBezel, clockArchL, clockArchR, clockCrownGem, clockFace, hourHand, minuteHand, secondHand, clockPinOuter, clockPin)

  for (const sx of [-1.42, 1.42]) {
    const turret = makeMesh(new THREE.CylinderGeometry(0.44, 0.48, 2.55, 8), castleStone)
    turret.position.set(sx, 0.34 + 1.275, 0.24)
    const collar = makeMesh(new THREE.CylinderGeometry(0.54, 0.46, 0.22, 8), castleTrim)
    collar.position.set(sx, 0.34 + 2.56, 0.24)
    const spire = makeMesh(new THREE.ConeGeometry(0.56, 1.55, 8), spireRoofMat)
    spire.position.set(sx, 0.34 + 3.44, 0.24)
    const tip = makeMesh(new THREE.OctahedronGeometry(0.11, 0), glowMat(0xffe184, 2.3), false, false, 'none')
    tip.position.set(sx, 0.34 + 4.28, 0.24)
    const tWin = makeMesh(new THREE.BoxGeometry(0.22, 0.54, 0.06), glowMat(0xffcf66, 2.0), false, false, 'dark')
    tWin.position.set(sx, 0.34 + 1.85, 0.72)
    cathedral.add(turret, collar, spire, tip, tWin)
  }

  for (const ox of [-2.05, 2.05]) {
    const outerTower = makeMesh(new THREE.CylinderGeometry(0.32, 0.36, 1.75, 8), castleTrim)
    outerTower.position.set(ox, 0.34 + 0.875, 0.72)
    const outerSpire = makeMesh(new THREE.ConeGeometry(0.42, 1.05, 8), snowCapMat)
    outerSpire.position.set(ox, 0.34 + 2.26, 0.72)
    const oWin = makeMesh(new THREE.BoxGeometry(0.16, 0.38, 0.06), glowMat(0xffcf66, 1.95), false, false, 'dark')
    oWin.position.set(ox, 0.34 + 1.15, 1.06)
    cathedral.add(outerTower, outerSpire, oWin)
  }

  addContactShadow(cathedral, 5.1, 3.4, 0.016, 0.72)
  cathedral.position.set(0, 0.28, -1.62)
  reg(cathedral, 0.11)

  // 8. 6 栋厚雪暖窗北欧木屋 + 醒目覆雪石砖大烟囱 + 袅袅上升纸艺炊烟
  const chalets: Array<[number, number, number, number, number]> = [
    [-3.75, 0.28, -1.35, 1.14, 0.84], [-4.55, 0.28, 0.55, 1.0, 0.78],
    [-3.15, 0.28, 1.65, 1.04, 0.8], [3.75, 0.28, -1.35, 1.16, 0.86],
    [4.55, 0.28, 0.35, 1.0, 0.78], [4.15, 0.28, 2.15, 0.98, 0.76],
  ]
  const chaletSmokeGroup = new THREE.Group()
  reg(chaletSmokeGroup, 0.22, 'flat')
  const chaletSmokePuffs: Array<{ m: THREE.Mesh; bx: number; by: number; bz: number; ph: number }> = []
  const chimneyBrickMat = getWatercolorRoofMat('#9a5946', 84)
  const chimneyCapMat = getWatercolorRoofMat('#eef5fc', 85, true)
  const hearthSmokeMat = paperMat(0xf5f9ff)

  chalets.forEach(([x, y, z, w, h], i) => {
    const rotY = (i - 2.5) * 0.22
    const ch = makeFoldedGableHouse({
      w, h, d: w * 0.88, roofHex: '#e6f0fa', wallHex: '#7d5942',
      winGlow: true, snowy: true, chimney: false, seed: 80 + i, style: 'chalet',
    })
    // 独立精雕厚雪石砖大烟囱（远景清晰可见！）
    const chimX = w * 0.28
    const chimZ = -w * 0.14
    const chimH = 0.68
    const chimY = h + w * 0.42
    const chimBody = makeMesh(new THREE.BoxGeometry(0.22, chimH, 0.22), chimneyBrickMat)
    chimBody.position.set(chimX, chimY, chimZ)
    const chimRim = makeMesh(new THREE.BoxGeometry(0.28, 0.08, 0.28), chimneyCapMat)
    chimRim.position.set(chimX, chimY + chimH * 0.5 + 0.03, chimZ)
    const chimFlue = makeMesh(new THREE.BoxGeometry(0.14, 0.04, 0.14), glowMat(0xffa44c, 1.4), false, false, 'none')
    chimFlue.position.set(chimX, chimY + chimH * 0.5 + 0.06, chimZ)
    ch.add(chimBody, chimRim, chimFlue)
    ch.position.set(x, y, z)
    ch.rotation.y = rotY
    reg(ch, 0.13 + i * 0.025)

    // 计算烟囱口在城市局部坐标中的精确位置，释放 3 团袅袅上升纸炊烟
    const cosR = Math.cos(rotY)
    const sinR = Math.sin(rotY)
    const sx = x + chimX * cosR + chimZ * sinR
    const sz = z - chimX * sinR + chimZ * cosR
    const sy = y + chimY + chimH * 0.5 + 0.12
    for (let pi = 0; pi < 3; pi++) {
      const puff = new THREE.Mesh(new THREE.OctahedronGeometry(0.085 + pi * 0.022, 0), hearthSmokeMat)
      puff.position.set(sx, sy, sz)
      chaletSmokeGroup.add(puff)
      chaletSmokePuffs.push({ m: puff, bx: sx, by: sy, bz: sz, ph: i * 1.15 + pi * 0.33 })
    }
  })

  // 9. 雪人、暖光冰灯与星顶雪松林
  const sm1 = makePaperSnowman(1.45)
  sm1.position.set(-2.25, 0.28, 2.05); sm1.rotation.y = 0.28
  reg(sm1, 0.24)
  const sm2 = makePaperSnowman(1.18)
  sm2.position.set(2.25, 0.28, 2.25); sm2.rotation.y = -0.32
  reg(sm2, 0.25)

  const lampSpots: Array<[number, number]> = [[-1.65, 0.35], [1.65, 0.35], [-2.55, 2.55], [2.55, 2.55]]
  lampSpots.forEach(([x, z], i) => {
    const lp = makePaperLampPost(1.08, 0xffd670)
    lp.position.set(x, 0.28, z)
    reg(lp, 0.22 + i * 0.015)
  })

  const pines: Array<[number, number, number, number]> = [
    [-4.65, 0.47, -2.35, 1.18], [-2.65, 0.28, -2.45, 1.15], [2.65, 0.28, -2.45, 1.15],
    [4.65, 0.47, -2.35, 1.2], [-5.1, 0.28, -0.55, 1.1], [5.1, 0.28, -0.55, 1.1],
    [-4.85, 0.28, 1.95, 1.08], [4.95, 0.28, 1.45, 1.1], [-2.15, 0.28, -0.95, 0.96], [2.25, 0.28, -0.95, 0.98],
  ]
  pines.forEach(([x, y, z, s], i) => {
    const pg = makePaperTree('pine', s, i + 50)
    const star = makeMesh(new THREE.OctahedronGeometry(0.095 * s, 0), glowMat(0xffe082, 2.4), false, false, 'none')
    star.position.y = 1.66 * s
    pg.add(star)
    pg.position.set(x, y, z)
    reg(pg, 0.16 + (i % 6) * 0.022)
  })

  // 10. V62 真实北欧极光幕帘着色器（垂直光柱丝缕 + 波浪底部翠绿亮边 + 青蓝/紫红高空羽化 + AdditiveBlending 叠加辉光，零硬边！）
  const auroraUniforms: Array<{ uTime: { value: number } }> = []
  const makeAuroraBand = (
    w: number, h: number,
    colLow: number, colMid: number, colHigh: number,
    op: number, x: number, y: number, z: number,
    freq: number, sp: number, ampZ: number, seed: number,
  ) => {
    const geo = new THREE.PlaneGeometry(w, h, 64, 14)
    const uniforms = {
      uTime: { value: 0 },
      uColLow: { value: new THREE.Color(colLow) },
      uColMid: { value: new THREE.Color(colMid) },
      uColHigh: { value: new THREE.Color(colHigh) },
      uOpacity: { value: op },
      uFreq: { value: freq },
      uSpeed: { value: sp },
      uAmpZ: { value: ampZ },
      uSeed: { value: seed },
    }
    auroraUniforms.push(uniforms)
    const mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `
        uniform float uTime;
        uniform float uFreq;
        uniform float uSpeed;
        uniform float uAmpZ;
        uniform float uSeed;
        varying vec2 vUv;
        varying float vFold;
        void main() {
          vUv = uv;
          vec3 p = position;
          float nx = (uv.x - 0.5) * 2.0;
          // 环抱雪国钟城的优雅大弧线 + 多重飘带褶皱
          float arcZ = nx * nx * 1.45;
          float w1 = sin(p.x * uFreq + uTime * uSpeed + uSeed) * uAmpZ;
          float w2 = sin(p.x * uFreq * 1.85 - uTime * uSpeed * 0.65 + uSeed * 2.1) * (uAmpZ * 0.42);
          float swayTop = mix(0.65, 1.35, uv.y);
          p.z += arcZ + (w1 + w2) * swayTop;
          // 幕帘顶部随风轻扬倾斜，更具真实高空磁场垂帘感
          p.x += sin(uv.y * 2.4 + uTime * 0.45 + uSeed) * 0.35 * uv.y;
          p.y += cos(p.x * uFreq * 0.62 + uTime * uSpeed * 0.55 + uSeed) * 0.38;
          vFold = 0.5 + 0.5 * cos(p.x * uFreq + uTime * uSpeed + uSeed);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColLow;
        uniform vec3 uColMid;
        uniform vec3 uColHigh;
        uniform float uOpacity;
        uniform float uSeed;
        varying vec2 vUv;
        varying float vFold;

        float hash11(float p) {
          return fract(sin(p * 127.1 + 311.7) * 43758.5453123);
        }
        float vnoise(float x) {
          float i = floor(x);
          float f = fract(x);
          float u = f * f * (3.0 - 2.0 * f);
          return mix(hash11(i), hash11(i + 1.0), u);
        }

        void main() {
          float t = uTime * 0.55 + uSeed;
          // 左右自然羽化消融（绝无矩形硬边）
          float edgeX = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);

          // 底部非平直波浪起伏线（真实极光下缘如发光丝绸裙摆）
          float bottomWave = 0.08 + 0.07 * sin(vUv.x * 11.0 + t * 0.9) + 0.04 * sin(vUv.x * 23.0 - t * 1.3);
          float yRel = clamp((vUv.y - bottomWave) / (1.0 - bottomWave), 0.0, 1.0);
          float bottomMask = smoothstep(0.0, 0.12, yRel);
          // 向上修长柔和衰减，顶部完全融进夜空
          float topFade = pow(1.0 - yRel, 1.65);

          // 多频垂直极光光柱丝缕（沿水平方向流动闪烁）
          float sx = vUv.x * 18.0;
          float ray1 = vnoise(sx * 1.4 + t * 0.75 + vUv.y * 0.45);
          float ray2 = vnoise(sx * 3.6 - t * 1.15 - vUv.y * 0.35);
          float ray3 = 0.5 + 0.5 * sin(vUv.x * 68.0 + sin(vUv.x * 14.0 + t) * 2.2 - t * 2.1);
          float rays = smoothstep(0.18, 0.92, ray1 * 0.50 + ray2 * 0.32 + ray3 * 0.28);
          // 光柱在高处更细长透亮，在底部聚合成明亮光带
          float curtain = mix(0.55 + rays * 0.75, 0.15 + rays * 1.25, yRel);

          // 底部亮翡翠绿锐利光缘（真实极光最标志性的氧原子 557.7nm 绿光下摆）
          float lowerRim = exp(-pow((yRel - 0.10) / 0.11, 2.0)) * (0.75 + 0.55 * ray2);

          // 三段极光真实光谱色带：底部翡翠绿 -> 中段极地青蓝 -> 顶部极光紫红
          vec3 col = mix(uColLow, uColMid, smoothstep(0.12, 0.52, yRel));
          col = mix(col, uColHigh, smoothstep(0.46, 0.88, yRel));
          col += uColLow * lowerRim * 0.65;

          // 褶皱迎光处叠加透射亮度（模拟多层极光幕帘重叠时的发光增强）
          float foldBoost = 0.78 + 0.48 * vFold;
          float alpha = edgeX * bottomMask * (topFade * curtain + lowerRim * 0.55) * foldBoost * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
        }
      `,
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(x, y, z)
    reg(mesh, 0.2, 'flat')
    return mesh
  }
  makeAuroraBand(15.6, 5.2, 0x3dffb4, 0x2ce6ff, 0x9b5cff, 0.72, 0.0, 5.4, -4.15, 0.46, 0.82, 1.05, 0.0)
  makeAuroraBand(14.2, 4.6, 0x58ffd6, 0x38d8ff, 0xc95cff, 0.56, -0.5, 5.85, -4.65, 0.40, -0.68, 0.92, 2.3)
  makeAuroraBand(12.8, 4.2, 0x45f5c2, 0x7b7dff, 0xf25cc6, 0.44, 0.6, 6.2, -5.15, 0.35, 0.58, 0.82, 4.7)

  const cathedralGlow = new THREE.PointLight(0xffcf72, 5.2, 12, 1.3)
  cathedralGlow.position.set(0, 2.6, 0.6)
  group.add(cathedralGlow)

  const tmpPos = new THREE.Vector3()
  const tmpTan = new THREE.Vector3()
  const stackOffset = new THREE.Vector3()

  return {
    id: 'winter',
    group,
    setReveal: createPopController(group, items),
    update(t) {
      secondHand.rotation.z = -t * 1.85
      minuteHand.rotation.z = -t * 0.18
      hourHand.rotation.z = -t * 0.015 - 0.65
      xmasStar.rotation.y = t * 1.4
      xmasStar.scale.setScalar(0.92 + Math.sin(t * 3.8) * 0.12)

      // 四节蒸汽列车 + 3 组实时铰接车钩与折叠风挡，严格贴合双轨、平滑连成一体绕城行驶！
      const baseU = (t * 0.036) % 1
      for (const tc of trainConsist) {
        const u = (baseU + tc.offset + 1) % 1
        trackLUT.sample(u, tmpPos, tmpTan)
        tc.g.position.set(tmpPos.x, tmpPos.y + 0.055, tmpPos.z)
        orientAlongTangent(tc.g, tmpTan)
      }
      for (const cp of trainCouplers) {
        const u = (baseU + cp.offset + 1) % 1
        trackLUT.sample(u, tmpPos, tmpTan)
        cp.g.position.set(tmpPos.x, tmpPos.y + 0.055, tmpPos.z)
        orientAlongTangent(cp.g, tmpTan)
      }
      // 车轮绕自身局部 Y 轴平滑滚动 + 蒸汽推杆往复
      for (const ws of wheelSpinners) {
        ws.rotation.y = t * 5.2
      }
      const rodOff = Math.sin(t * 5.2) * 0.05
      rodL.position.z = 0.06 + rodOff
      rodR.position.z = 0.06 - rodOff

      // 纯局部空间计算烟囱出口位置，实时喷出上升纸烟团
      stackOffset.set(0, 0.88, 0.44).applyEuler(loco.rotation).add(loco.position)
      for (const sm of trainSteam) {
        const u = (t * 0.72 + sm.ph) % 1
        sm.m.position.set(
          stackOffset.x + Math.sin(u * 5 + sm.ph * 8) * 0.15,
          stackOffset.y + u * 1.3,
          stackOffset.z + Math.cos(u * 4 + sm.ph * 6) * 0.13,
        )
        sm.m.scale.setScalar(0.4 + Math.sin(u * Math.PI) * 1.05)
      }

      // 木屋烟囱袅袅上升纸艺炊烟
      for (const cs of chaletSmokePuffs) {
        const u = (t * 0.28 + cs.ph) % 1
        cs.m.position.set(
          cs.bx + Math.sin(u * 4.5 + cs.ph * 6) * 0.14,
          cs.by + u * 1.05,
          cs.bz + Math.cos(u * 3.5 + cs.ph * 5) * 0.1,
        )
        cs.m.scale.setScalar(0.42 + Math.sin(u * Math.PI) * 0.95)
      }

      // 手绘水彩滑冰小人优雅绕湖滑行 + 律动微倾
      for (const sk of skaters) {
        const a = t * sk.sp + sk.ph
        sk.g.position.set(Math.cos(a) * sk.rx, 0.305, 1.58 + Math.sin(a) * sk.rz)
        sk.g.rotation.y = -a + Math.PI / 2
        sk.g.rotation.z = Math.sin(t * 2.8 + sk.ph) * 0.1
      }

      for (let ai = 0; ai < auroraUniforms.length; ai++) {
        auroraUniforms[ai].uTime.value = t
      }
    },
  }
}

/* ══════════════════════════════════════════════════════════════════
   CITY 05 · 未来 · 星环天空城 (Architectural Watercolor Future Sky-City · V30 零穿模贴轨版)
   1. 彻底修复磁悬浮高架桥与列车脱轨/立起 Bug（独立包装组 + 纯局部 YXZ 切线定向 + 无缩放偏移桥面）
   2. 彻底拉开摩天轮与左浮空生态岛空间距离（实测 3D 净距 > 1.8 单位，零穿模！）
   3. 100% 保留博物馆级手绘水彩棉浆卡纸材质、叠层等高地形、全实体 2048 软阴影与清晰纸艺折边
   ══════════════════════════════════════════════════════════════════ */
export function buildModernMetropolis(): CityWorld {
  const group = new THREE.Group()
  const items: PopItem[] = []
  const reg = (obj: THREE.Object3D, delay: number, mode: 'hinge' | 'flat' = 'hinge') => {
    group.add(obj)
    items.push({ obj, delay, baseY: obj.position.y, baseRotX: obj.rotation.x, mode })
  }

  const orientAlongTangent = (obj: THREE.Object3D, tan: THREE.Vector3) => {
    const yaw = Math.atan2(tan.x, tan.z)
    const horiz = Math.hypot(tan.x, tan.z)
    const pitch = -Math.atan2(tan.y, Math.max(1e-4, horiz))
    obj.rotation.order = 'YXZ'
    obj.rotation.set(pitch, yaw, 0)
  }

  const ivoryPaper = getTerrainPaperMat('#f5efe2', 91, '#e6dcc8')
  const warmStone = getTerrainPaperMat('#e2d7c5', 92, '#cfc1aa')
  const slateBluePaper = getWatercolorRoofMat('#466794', 93)
  const tealRoofPaper = getWatercolorRoofMat('#3d858c', 94)
  const copperPaper = getWatercolorRoofMat('#c27d4a', 95)
  const sageMeadow = getTerrainPaperMat('#8db580', 96, '#759e68')
  const goldMetal = paperMat('#e8bc5a', { roughness: 0.34, metalness: 0.45 })
  const warmWinGlow = glowMat(0xffd982, 1.55)
  const cyanAccent = glowMat(0x7beeff, 1.65)

  // 1. 叠层等高水彩卡纸地形
  const skyBasin = makePaperTerrainLayer(
    [[-6.7, -3.9], [6.7, -3.9], [6.7, 3.7], [-6.7, 3.7]],
    0.1,
    getWaterPaperMat('#4a95ba', 90),
  )
  skyBasin.position.set(0, 0.14, 0)
  reg(skyBasin, 0.0, 'flat')

  const outerTerraceN = makePaperTerrainLayer(
    [[-6.5, -3.7], [6.5, -3.7], [6.5, -0.6], [3.4, -0.4], [0, -0.9], [-3.4, -0.4], [-6.5, -0.6]],
    0.2,
    getTerrainPaperMat('#ebe3d3', 97, '#d9ceb9'),
  )
  outerTerraceN.position.set(0, 0.22, 0)
  reg(outerTerraceN, 0.015, 'flat')

  const outerTerraceSW = makePaperTerrainLayer(
    [[-6.5, 1.35], [-2.5, 1.65], [-2.0, 3.6], [-6.5, 3.6]],
    0.18,
    sageMeadow,
  )
  outerTerraceSW.position.set(0, 0.22, 0)
  reg(outerTerraceSW, 0.02, 'flat')

  const outerTerraceSE = makePaperTerrainLayer(
    [[2.5, 1.65], [6.5, 1.35], [6.5, 3.6], [2.0, 3.6]],
    0.18,
    sageMeadow,
  )
  outerTerraceSE.position.set(0, 0.22, 0)
  reg(outerTerraceSE, 0.02, 'flat')

  // 中央圆形水彩花园广场岛
  const plazaBase = makeMesh(new THREE.CylinderGeometry(2.05, 2.22, 0.2, 16), ivoryPaper)
  plazaBase.position.set(0, 0.32, 0.92)
  const plazaGardenRing = makeMesh(new THREE.CylinderGeometry(1.78, 1.84, 0.08, 16), sageMeadow)
  plazaGardenRing.position.set(0, 0.44, 0.92)
  const plazaInnerStone = makeMesh(new THREE.CylinderGeometry(1.42, 1.48, 0.08, 16), warmStone)
  plazaInnerStone.position.set(0, 0.48, 0.92)
  const plazaPool = makeMesh(new THREE.CylinderGeometry(1.05, 1.05, 0.05, 16), getWaterPaperMat('#5fbde0', 98), false, true, 'none')
  plazaPool.position.set(0, 0.51, 0.92)
  const plazaRimGold = makeMesh(new THREE.TorusGeometry(1.08, 0.032, 6, 24), goldMetal, false, false, 'none')
  plazaRimGold.rotation.x = Math.PI / 2; plazaRimGold.position.set(0, 0.54, 0.92)
  reg(plazaBase, 0.03, 'flat')
  reg(plazaGardenRing, 0.035, 'flat')
  reg(plazaInnerStone, 0.04, 'flat')
  reg(plazaPool, 0.045, 'flat')
  reg(plazaRimGold, 0.05, 'flat')

  // 中央折纸白莲雕塑喷泉
  const holoLotus = new THREE.Group()
  for (let pi = 0; pi < 8; pi++) {
    const a = (pi / 8) * TAU
    const petal = makeMesh(new THREE.ConeGeometry(0.18, 0.58, 4), ivoryPaper)
    petal.position.set(Math.cos(a) * 0.44, 0.3, Math.sin(a) * 0.44)
    petal.rotation.z = -Math.cos(a) * 0.62
    petal.rotation.x = Math.sin(a) * 0.62
    holoLotus.add(petal)
  }
  const hlCore = makeMesh(new THREE.OctahedronGeometry(0.24, 0), cyanAccent, false, false, 'none')
  hlCore.position.y = 0.52
  const hlRing = makeMesh(new THREE.TorusGeometry(0.54, 0.025, 6, 20), goldMetal, false, false, 'none')
  hlRing.rotation.x = Math.PI / 2; hlRing.position.y = 0.38
  holoLotus.add(hlCore, hlRing)
  holoLotus.position.set(0, 0.52, 0.92)
  reg(holoLotus, 0.08)

  // 2 座象牙白抛物线纸艺拱桥（放入桥组内，避免 PopController 篡改 scale.y）
  const bridgesGroup = new THREE.Group()
  for (const dir of [-1, 1]) {
    const bCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(dir * 1.9, 0.42, 1.48),
      new THREE.Vector3(dir * 2.55, 0.78, 1.85),
      new THREE.Vector3(dir * 3.15, 0.42, 2.22),
    )
    const archDeck = makeMesh(new THREE.TubeGeometry(bCurve, 16, 0.11, 6, false), ivoryPaper)
    const archRail = makeMesh(new THREE.TubeGeometry(bCurve, 16, 0.028, 6, false), goldMetal)
    archRail.position.y = 0.12
    bridgesGroup.add(archDeck, archRail)
  }
  reg(bridgesGroup, 0.08, 'flat')

  // 双层水彩远山剪影
  const skyRidgeFar = makePaperMountainRidge(12.4, 2.35, '#7e9ec4', 63, { thickness: 0.095 })
  skyRidgeFar.position.set(0, 0.4, -3.65)
  reg(skyRidgeFar, 0.05)
  const skyRidgeNear = makePaperMountainRidge(9.2, 1.48, '#9ab5d4', 67, { thickness: 0.085 })
  skyRidgeNear.position.set(-0.6, 0.4, -3.22)
  reg(skyRidgeNear, 0.065)

  // 2. 五层退台水彩折纸「星环云端塔」
  const orbitalSpire = new THREE.Group()
  const spireTiers: Array<[number, number, number, number]> = [
    [1.35, 1.55, 0.65, 0.32],
    [1.06, 1.24, 0.92, 1.1],
    [0.82, 0.98, 0.92, 2.02],
    [0.6, 0.74, 0.9, 2.93],
    [0.38, 0.52, 0.86, 3.81],
  ]
  spireTiers.forEach(([rt, rb, h, y], ti) => {
    const body = makeMesh(new THREE.CylinderGeometry(rt, rb, h, 8), ti % 2 === 0 ? ivoryPaper : warmStone)
    body.position.y = y
    const gallery = makeMesh(new THREE.CylinderGeometry(rt * 0.94, rb * 0.94, h * 0.42, 8), warmWinGlow, false, false, 'dark')
    gallery.position.y = y + h * 0.04
    const deck = makeMesh(new THREE.CylinderGeometry(rb + 0.1, rb + 0.14, 0.1, 8), ivoryPaper)
    deck.position.y = y - h * 0.48
    const rimGold = makeMesh(new THREE.TorusGeometry(rb + 0.11, 0.025, 6, 16), goldMetal, false, false, 'none')
    rimGold.rotation.x = Math.PI / 2; rimGold.position.y = y - h * 0.44
    orbitalSpire.add(body, gallery, deck, rimGold)
    if (ti > 0 && ti < 4) {
      for (const [gx, gz] of [[-1, 0], [1, 0], [0, 1]]) {
        const bush = makePaperBush(0.42, 150 + ti * 5 + gx, '#4b8f68', '#ffe082')
        bush.position.set(gx * (rb * 0.92), y - h * 0.42, gz * (rb * 0.92))
        orbitalSpire.add(bush)
      }
    }
  })
  const spCrown = makeMesh(new THREE.ConeGeometry(0.46, 1.18, 8), tealRoofPaper)
  spCrown.position.y = 4.82
  const spPin = makeMesh(new THREE.CylinderGeometry(0.025, 0.06, 0.65, 6), goldMetal)
  spPin.position.y = 5.68
  const spGem = makeMesh(new THREE.OctahedronGeometry(0.16, 0), cyanAccent, false, false, 'none')
  spGem.position.y = 6.08

  const haloInner = new THREE.Group()
  haloInner.position.y = 3.25
  haloInner.rotation.set(0.32, 0, -0.2)
  const hInBody = makeMesh(new THREE.TorusGeometry(1.72, 0.095, 8, 36), ivoryPaper)
  hInBody.rotation.x = Math.PI / 2
  const hInGold = makeMesh(new THREE.TorusGeometry(1.81, 0.028, 6, 36), goldMetal, false, false, 'none')
  hInGold.rotation.x = Math.PI / 2
  const hInLight = makeMesh(new THREE.TorusGeometry(1.63, 0.022, 6, 36), cyanAccent, false, false, 'none')
  hInLight.rotation.x = Math.PI / 2
  haloInner.add(hInBody, hInGold, hInLight)
  for (let ni = 0; ni < 4; ni++) {
    const a = (ni / 4) * TAU
    const pod = makeMesh(new THREE.BoxGeometry(0.24, 0.16, 0.24), slateBluePaper)
    pod.position.set(Math.cos(a) * 1.72, 0.08, Math.sin(a) * 1.72)
    const podWin = makeMesh(new THREE.BoxGeometry(0.26, 0.07, 0.16), warmWinGlow, false, false, 'none')
    podWin.position.set(Math.cos(a) * 1.72, 0.08, Math.sin(a) * 1.72)
    haloInner.add(pod, podWin)
  }

  const haloOuter = new THREE.Group()
  haloOuter.position.y = 3.25
  haloOuter.rotation.set(-0.26, 0, 0.24)
  const hOutBody = makeMesh(new THREE.TorusGeometry(2.35, 0.08, 8, 42), slateBluePaper)
  hOutBody.rotation.x = Math.PI / 2
  const hOutGold = makeMesh(new THREE.TorusGeometry(2.43, 0.026, 6, 42), goldMetal, false, false, 'none')
  hOutGold.rotation.x = Math.PI / 2
  haloOuter.add(hOutBody, hOutGold)
  for (let ni = 0; ni < 6; ni++) {
    const a = (ni / 6) * TAU
    const node = makeMesh(new THREE.OctahedronGeometry(0.11, 0), warmWinGlow, false, false, 'none')
    node.position.set(Math.cos(a) * 2.35, 0, Math.sin(a) * 2.35)
    haloOuter.add(node)
  }

  const signG = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.08), getNeonSignMat('G·FUTURE', '#283d5e', '#ffe082'))
  signG.position.set(0, 1.56, 1.12)
  addContactShadow(orbitalSpire, 3.2, 3.2, 0.015, 0.64)
  orbitalSpire.add(spCrown, spPin, spGem, haloInner, haloOuter, signG)
  orbitalSpire.position.set(0, 0.42, -1.68)
  reg(orbitalSpire, 0.1)

  // 3. 2 座「叠层卡纸浮空生态岛」（精准拉开与左前摩天轮距离，实测 3D 净距 > 1.8，绝不穿模！）
  const floatIslands: Array<{ g: THREE.Group; baseY: number; ph: number }> = []
  const islandSpecs: Array<[number, number, number, number]> = [
    [-3.65, 4.18, -1.05, 0.88],
    [3.95, 4.05, -0.95, 0.88],
  ]
  islandSpecs.forEach(([ix, iy, iz, sc], idx) => {
    const isl = new THREE.Group()
    const st1 = makeMesh(new THREE.CylinderGeometry(1.06 * sc, 0.88 * sc, 0.18 * sc, 8), warmStone)
    st1.position.y = -0.09 * sc
    const st2 = makeMesh(new THREE.CylinderGeometry(0.8 * sc, 0.56 * sc, 0.24 * sc, 8), copperPaper)
    st2.position.y = -0.3 * sc
    const st3 = makeMesh(new THREE.ConeGeometry(0.52 * sc, 0.52 * sc, 7), slateBluePaper)
    st3.rotation.x = Math.PI
    st3.position.y = -0.68 * sc
    const grassTop = makeMesh(new THREE.CylinderGeometry(1.08 * sc, 1.04 * sc, 0.12 * sc, 8), sageMeadow)
    grassTop.position.y = 0.06 * sc
    const pavWall = makeMesh(new THREE.CylinderGeometry(0.42 * sc, 0.46 * sc, 0.26 * sc, 8), ivoryPaper)
    pavWall.position.set(-0.14 * sc, 0.25 * sc, 0)
    const pavWin = makeMesh(new THREE.CylinderGeometry(0.44 * sc, 0.44 * sc, 0.12 * sc, 8), warmWinGlow, false, false, 'none')
    pavWin.position.set(-0.14 * sc, 0.27 * sc, 0)
    const pavRoof = makeMesh(new THREE.ConeGeometry(0.52 * sc, 0.34 * sc, 8), tealRoofPaper)
    pavRoof.position.set(-0.14 * sc, 0.54 * sc, 0)
    const miniTree = makePaperTree('olive', 0.72 * sc, 130 + idx)
    miniTree.position.set(0.42 * sc, 0.12 * sc, 0.18 * sc)
    const levRing = makeMesh(new THREE.TorusGeometry(0.52 * sc, 0.038 * sc, 6, 18), goldMetal, false, false, 'none')
    levRing.rotation.x = Math.PI / 2; levRing.position.y = -0.78 * sc
    const levCore = makeMesh(new THREE.OctahedronGeometry(0.14 * sc, 0), cyanAccent, false, false, 'none')
    levCore.position.y = -0.98 * sc
    const waterfall = makeMesh(new THREE.BoxGeometry(0.16 * sc, 1.3 * sc, 0.03 * sc), getWaterPaperMat('#7ed4f2', 99 + idx), false, false, 'none')
    waterfall.position.set(0.18 * sc, -0.62 * sc, 0.88 * sc)
    isl.add(st1, st2, st3, grassTop, pavWall, pavWin, pavRoof, miniTree, levRing, levCore, waterfall)
    isl.position.set(ix, iy, iz)
    reg(isl, 0.16 + idx * 0.03)
    floatIslands.push({ g: isl, baseY: iy, ph: idx * 2.2 })
  })

  // 4. 3 棵滨海湾风格水彩折纸「超级树」+ 空中廊桥
  const supertrees: Array<[number, number, number, number]> = [
    [-2.25, 0.24, 0.85, 1.05],
    [2.32, 0.24, 0.85, 1.08],
    [0.0, 0.42, -3.12, 0.92],
  ]
  supertrees.forEach(([sx, sy, sz, sc], idx) => {
    const st = new THREE.Group()
    const basePlinth = makeMesh(new THREE.CylinderGeometry(0.42 * sc, 0.5 * sc, 0.2 * sc, 8), warmStone)
    basePlinth.position.y = 0.1 * sc
    const trunk = makeMesh(new THREE.CylinderGeometry(0.16 * sc, 0.36 * sc, 1.72 * sc, 8), copperPaper)
    trunk.position.y = 0.98 * sc
    for (let ri = 0; ri < 4; ri++) {
      const a = (ri / 4) * TAU
      const rib = makeMesh(new THREE.BoxGeometry(0.055, 1.78 * sc, 0.055), ivoryPaper)
      rib.position.set(Math.cos(a) * 0.26 * sc, 1.0 * sc, Math.sin(a) * 0.26 * sc)
      st.add(rib)
    }
    const canopyLow = makeMesh(new THREE.CylinderGeometry(1.02 * sc, 0.22 * sc, 0.44 * sc, 8), getWatercolorRoofMat('#3f8d68', 102 + idx))
    canopyLow.position.y = 1.94 * sc
    const canopyTop = makeMesh(new THREE.CylinderGeometry(0.86 * sc, 0.98 * sc, 0.16 * sc, 8), sageMeadow)
    canopyTop.position.y = 2.2 * sc
    const canopyGold = makeMesh(new THREE.TorusGeometry(1.02 * sc, 0.038 * sc, 6, 16), goldMetal, false, false, 'none')
    canopyGold.rotation.x = Math.PI / 2; canopyGold.position.y = 2.15 * sc
    const canopyGlow = makeMesh(new THREE.CylinderGeometry(0.45 * sc, 0.25 * sc, 0.12 * sc, 8), warmWinGlow, false, false, 'none')
    canopyGlow.position.y = 2.24 * sc
    addContactShadow(st, 1.6 * sc, 1.6 * sc, 0.015, 0.54)
    st.add(basePlinth, trunk, canopyLow, canopyTop, canopyGold, canopyGlow)
    st.position.set(sx, sy, sz)
    reg(st, 0.14 + idx * 0.02)
  })

  const skywalkGroup = new THREE.Group()
  const skywalkCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-2.25, 2.08, 0.85),
    new THREE.Vector3(0, 2.48, 0.28),
    new THREE.Vector3(2.32, 2.12, 0.85),
  )
  skywalkGroup.add(
    makeMesh(new THREE.TubeGeometry(skywalkCurve, 24, 0.065, 6, false), ivoryPaper),
    makeMesh(new THREE.TubeGeometry(skywalkCurve, 24, 0.024, 6, false), goldMetal),
  )
  reg(skywalkGroup, 0.17)

  // 5. 高架白纸弧形磁悬浮轨道 + 精雕三节流线磁浮子弹列车（放入独立包装组，彻底杜绝脱轨/立起！）
  const maglevSystem = new THREE.Group()
  reg(maglevSystem, 0.08, 'flat')

  const maglevCurveLow = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-6.45, 0.96, 2.85),
    new THREE.Vector3(-2.4, 1.02, 2.45),
    new THREE.Vector3(0.0, 1.08, 2.9),
    new THREE.Vector3(2.6, 1.02, 2.45),
    new THREE.Vector3(6.45, 0.96, 2.85),
  ])

  // V38 零闪烁一体扫掠流线磁悬浮高架轨（彻底替换重叠分块，单段连续三角面箱梁+左右护壁，100% 根除 Z-fighting 闪烁！）
  const maglevLUT = createCurveLUT(maglevCurveLow, 192, false)
  const upAxis = new THREE.Vector3(0, 1, 0)

  const buildSweptBoxRail = (
    samples: number,
    width: number,
    height: number,
    offsetX: number,
    offsetY: number,
  ) => {
    const hw = width * 0.5
    const hh = height * 0.5
    const positions: number[] = []
    const uvs: number[] = []
    const pt = new THREE.Vector3()
    const tan = new THREE.Vector3()
    const right = new THREE.Vector3()
    const rings: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]> = []

    for (let i = 0; i <= samples; i++) {
      const u = i / samples
      maglevLUT.sample(u, pt, tan)
      right.crossVectors(upAxis, tan).normalize()
      const cx = pt.x + right.x * offsetX
      const cy = pt.y + offsetY
      const cz = pt.z + right.z * offsetX
      const bl = new THREE.Vector3(cx - right.x * hw, cy - hh, cz - right.z * hw)
      const br = new THREE.Vector3(cx + right.x * hw, cy - hh, cz + right.z * hw)
      const tr = new THREE.Vector3(cx + right.x * hw, cy + hh, cz + right.z * hw)
      const tl = new THREE.Vector3(cx - right.x * hw, cy + hh, cz - right.z * hw)
      rings.push([bl, br, tr, tl])
    }

    const pushQuad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u0: number, u1: number) => {
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
      positions.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z)
      uvs.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1)
    }

    for (let i = 0; i < samples; i++) {
      const [bl0, br0, tr0, tl0] = rings[i]
      const [bl1, br1, tr1, tl1] = rings[i + 1]
      const u0 = (i / samples) * 14
      const u1 = ((i + 1) / samples) * 14
      // 顶面 (+up)
      pushQuad(tl0, tl1, tr1, tr0, u0, u1)
      // 底面 (-up)
      pushQuad(bl0, br0, br1, bl1, u0, u1)
      // 右侧面 (+right)
      pushQuad(br0, tr0, tr1, br1, u0, u1)
      // 左侧面 (-right)
      pushQuad(tl0, bl0, bl1, tl1, u0, u1)
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
    geo.computeVertexNormals()
    return geo
  }

  // 一体无缝象牙白主箱梁 + 左右温石护壁（彼此留出微距不共面，彻底杜绝任何深度缓冲闪烁！）
  const deckBeamMesh = makeMesh(buildSweptBoxRail(88, 0.48, 0.085, 0, -0.025), ivoryPaper, true, true, 'none')
  const wallLeftMesh = makeMesh(buildSweptBoxRail(88, 0.052, 0.135, -0.222, 0.088), warmStone, false, true, 'none')
  const wallRightMesh = makeMesh(buildSweptBoxRail(88, 0.052, 0.135, 0.222, 0.088), warmStone, false, true, 'none')
  maglevSystem.add(deckBeamMesh, wallLeftMesh, wallRightMesh)

  // 28 对外侧发光青色磁浮感应翼（彼此大间距零重叠，严格外偏 ±0.268 不与护壁共面）
  const finGeo = new THREE.BoxGeometry(0.026, 0.052, 0.14)
  const finCount = 28
  const finInst = new THREE.InstancedMesh(finGeo, cyanAccent, finCount * 2)
  finInst.castShadow = false
  finInst.receiveShadow = false
  const wallDummy = new THREE.Object3D()
  const mSegPt = new THREE.Vector3()
  const mSegTan = new THREE.Vector3()
  const mSegSide = new THREE.Vector3()
  for (let i = 0; i < finCount; i++) {
    const u = (i + 0.5) / finCount
    maglevLUT.sample(u, mSegPt, mSegTan)
    wallDummy.position.set(mSegPt.x, mSegPt.y - 0.025, mSegPt.z)
    orientAlongTangent(wallDummy, mSegTan)
    wallDummy.translateX(-0.268)
    wallDummy.translateY(0.088)
    wallDummy.updateMatrix()
    finInst.setMatrixAt(i * 2, wallDummy.matrix)

    wallDummy.position.set(mSegPt.x, mSegPt.y - 0.025, mSegPt.z)
    orientAlongTangent(wallDummy, mSegTan)
    wallDummy.translateX(0.268)
    wallDummy.translateY(0.088)
    wallDummy.updateMatrix()
    finInst.setMatrixAt(i * 2 + 1, wallDummy.matrix)
  }
  finInst.instanceMatrix.needsUpdate = true
  maglevSystem.add(finInst)

  // 连续平滑双侧青光电磁定子轨 + 中央悬浮磁感应线 + 双侧香槟金护沿压条
  const leftCoilPts: THREE.Vector3[] = []
  const rightCoilPts: THREE.Vector3[] = []
  const leftGoldPts: THREE.Vector3[] = []
  const rightGoldPts: THREE.Vector3[] = []
  const centerStatorPts: THREE.Vector3[] = []
  for (let i = 0; i <= 44; i++) {
    const u = i / 44
    maglevLUT.sample(u, mSegPt, mSegTan)
    mSegSide.crossVectors(upAxis, mSegTan).normalize()
    leftCoilPts.push(mSegPt.clone().addScaledVector(mSegSide, -0.175).add(new THREE.Vector3(0, 0.058, 0)))
    rightCoilPts.push(mSegPt.clone().addScaledVector(mSegSide, 0.175).add(new THREE.Vector3(0, 0.058, 0)))
    leftGoldPts.push(mSegPt.clone().addScaledVector(mSegSide, -0.222).add(new THREE.Vector3(0, 0.165, 0)))
    rightGoldPts.push(mSegPt.clone().addScaledVector(mSegSide, 0.222).add(new THREE.Vector3(0, 0.165, 0)))
    centerStatorPts.push(mSegPt.clone().add(new THREE.Vector3(0, 0.032, 0)))
  }
  maglevSystem.add(
    makeMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leftCoilPts), 72, 0.017, 5, false), cyanAccent, false, false, 'none'),
    makeMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rightCoilPts), 72, 0.017, 5, false), cyanAccent, false, false, 'none'),
    makeMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(centerStatorPts), 72, 0.015, 5, false), cyanAccent, false, false, 'none'),
    makeMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leftGoldPts), 72, 0.014, 5, false), goldMetal, false, false, 'none'),
    makeMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rightGoldPts), 72, 0.014, 5, false), goldMetal, false, false, 'none'),
  )

  // 6 座未来雕塑感高架桥墩（带底座台基 + 青光能量环 + 金色托架）
  for (const tFrac of [0.08, 0.25, 0.42, 0.58, 0.75, 0.92]) {
    const pt = maglevCurveLow.getPointAt(tFrac)
    const pylonH = Math.max(0.32, pt.y - 0.28)
    const pBase = makeMesh(new THREE.CylinderGeometry(0.19, 0.24, 0.12, 8), warmStone, false, true, 'none')
    pBase.position.set(pt.x, 0.3, pt.z)
    const pylon = makeMesh(new THREE.CylinderGeometry(0.085, 0.15, pylonH, 8), ivoryPaper)
    pylon.position.set(pt.x, 0.28 + pylonH * 0.5, pt.z)
    const energyRing = makeMesh(new THREE.TorusGeometry(0.135, 0.018, 6, 16), cyanAccent, false, false, 'none')
    energyRing.rotation.x = Math.PI / 2
    energyRing.position.set(pt.x, 0.28 + pylonH * 0.65, pt.z)
    const collar = makeMesh(new THREE.CylinderGeometry(0.26, 0.12, 0.12, 8), goldMetal)
    collar.position.set(pt.x, pt.y - 0.075, pt.z)
    maglevSystem.add(pBase, pylon, energyRing, collar)
  }

  // V36 超流线 12 棱雕塑「星环磁悬浮子弹列车」（零车轮明显悬空气隙 + 动态铰接柔性风挡 + 环抱式蓝宝石全景驾驶舱 + 青光磁浮气垫！）
  const cockpitGlassMat = paperMat('#102442', { roughness: 0.12, metalness: 0.75, emissive: 0x1c548a, emissiveIntensity: 0.42 })
  const aeroBellowsMat = paperMat('#24344f', { roughness: 0.6, metalness: 0.32 })
  const maglevCars: Array<{ g: THREE.Group; offset: number }> = []
  const maglevLen = maglevCurveLow.getLength()
  const maglevStepU = 0.94 / maglevLen

  for (let mi = 0; mi < 3; mi++) {
    const cg = new THREE.Group()
    const levCushionL = makeMesh(new THREE.BoxGeometry(0.045, 0.028, 0.78), cyanAccent, false, false, 'none')
    levCushionL.position.set(-0.145, 0.105, 0)
    const levCushionR = makeMesh(new THREE.BoxGeometry(0.045, 0.028, 0.78), cyanAccent, false, false, 'none')
    levCushionR.position.set(0.145, 0.105, 0)
    const levCoreGlow = makeMesh(new THREE.BoxGeometry(0.12, 0.018, 0.72), glowMat(0x7ef6ff, 2.2), false, false, 'none')
    levCoreGlow.position.set(0, 0.098, 0)
    const aeroSkirt = makeMesh(new THREE.BoxGeometry(0.35, 0.07, 0.84), slateBluePaper)
    aeroSkirt.position.y = 0.15

    const fuselage = makeMesh(new THREE.CylinderGeometry(0.205, 0.205, 0.84, 12), ivoryPaper)
    fuselage.rotation.x = Math.PI / 2
    fuselage.scale.set(1.04, 1.0, 0.74)
    fuselage.position.y = 0.275

    const glassRibbon = makeMesh(new THREE.CylinderGeometry(0.21, 0.21, 0.8, 12, 1, true), cockpitGlassMat, false, false, 'none')
    glassRibbon.rotation.x = Math.PI / 2
    glassRibbon.scale.set(1.03, 1.0, 0.32)
    glassRibbon.position.y = 0.285
    const cabinLightLine = makeMesh(new THREE.BoxGeometry(0.395, 0.022, 0.78), warmWinGlow, false, false, 'none')
    cabinLightLine.position.y = 0.268
    const aeroGoldTrim = makeMesh(new THREE.BoxGeometry(0.402, 0.022, 0.84), goldMetal, false, false, 'none')
    aeroGoldTrim.position.y = 0.212
    const dorsalSpine = makeMesh(new THREE.BoxGeometry(0.12, 0.042, 0.8), tealRoofPaper, false, false, 'none')
    dorsalSpine.position.y = 0.415
    const dorsalAccent = makeMesh(new THREE.BoxGeometry(0.036, 0.02, 0.76), cyanAccent, false, false, 'none')
    dorsalAccent.position.y = 0.442

    if (mi === 0) {
      const noseMid = makeMesh(new THREE.CylinderGeometry(0.125, 0.205, 0.44, 12), ivoryPaper)
      noseMid.rotation.x = Math.PI / 2
      noseMid.scale.set(1.04, 1.0, 0.72)
      noseMid.position.set(0, 0.255, 0.64)
      const noseTip = makeMesh(new THREE.ConeGeometry(0.125, 0.6, 12), ivoryPaper)
      noseTip.rotation.x = Math.PI / 2
      noseTip.scale.set(1.02, 1.0, 0.56)
      noseTip.position.set(0, 0.205, 1.16)
      const cockpitCanopy = makeMesh(new THREE.ConeGeometry(0.145, 0.54, 12), cockpitGlassMat, false, false, 'none')
      cockpitCanopy.rotation.x = Math.PI / 2
      cockpitCanopy.scale.set(0.96, 1.0, 0.58)
      cockpitCanopy.position.set(0, 0.315, 0.72)
      const noseGoldV = makeMesh(new THREE.BoxGeometry(0.28, 0.022, 0.42), goldMetal, false, false, 'none')
      noseGoldV.position.set(0, 0.21, 0.68)
      const aeroHeadlightL = makeMesh(new THREE.BoxGeometry(0.042, 0.022, 0.24), cyanAccent, false, false, 'none')
      aeroHeadlightL.position.set(-0.105, 0.205, 0.98)
      aeroHeadlightL.rotation.y = 0.16
      const aeroHeadlightR = makeMesh(new THREE.BoxGeometry(0.042, 0.022, 0.24), cyanAccent, false, false, 'none')
      aeroHeadlightR.position.set(0.105, 0.205, 0.98)
      aeroHeadlightR.rotation.y = -0.16
      const noseGlowCushion = makeMesh(new THREE.BoxGeometry(0.18, 0.024, 0.56), cyanAccent, false, false, 'none')
      noseGlowCushion.position.set(0, 0.105, 0.72)
      cg.add(noseMid, noseTip, cockpitCanopy, noseGoldV, aeroHeadlightL, aeroHeadlightR, noseGlowCushion)
    } else if (mi === 2) {
      const tailMid = makeMesh(new THREE.CylinderGeometry(0.205, 0.125, 0.44, 12), ivoryPaper)
      tailMid.rotation.x = Math.PI / 2
      tailMid.scale.set(1.04, 1.0, 0.72)
      tailMid.position.set(0, 0.255, -0.64)
      const tailTip = makeMesh(new THREE.ConeGeometry(0.125, 0.56, 12), ivoryPaper)
      tailTip.rotation.x = -Math.PI / 2
      tailTip.scale.set(1.02, 1.0, 0.56)
      tailTip.position.set(0, 0.205, -1.14)
      const tailCanopy = makeMesh(new THREE.ConeGeometry(0.14, 0.48, 12), cockpitGlassMat, false, false, 'none')
      tailCanopy.rotation.x = -Math.PI / 2
      tailCanopy.scale.set(0.95, 1.0, 0.56)
      tailCanopy.position.set(0, 0.31, -0.7)
      const tailLight = makeMesh(new THREE.BoxGeometry(0.24, 0.026, 0.18), glowMat(0xff5b48, 2.5), false, false, 'none')
      tailLight.position.set(0, 0.22, -0.92)
      cg.add(tailMid, tailTip, tailCanopy, tailLight)
    }

    cg.add(levCushionL, levCushionR, levCoreGlow, aeroSkirt, fuselage, glassRibbon, cabinLightLine, aeroGoldTrim, dorsalSpine, dorsalAccent)
    maglevSystem.add(cg)
    maglevCars.push({ g: cg, offset: -mi * maglevStepU })
  }

  // 2 组动态铰接磁悬浮全包覆柔性钛灰连接环（弯道自动对齐两车中点与切线，三节一体无缝！）
  const maglevCouplers: Array<{ g: THREE.Group; offset: number }> = []
  for (let ci = 0; ci < 2; ci++) {
    const jg = new THREE.Group()
    const ring = makeMesh(new THREE.CylinderGeometry(0.185, 0.185, 0.2, 12), aeroBellowsMat, false, false, 'none')
    ring.rotation.x = Math.PI / 2
    ring.scale.set(1.02, 1.0, 0.72)
    ring.position.y = 0.272
    const jTrim = makeMesh(new THREE.TorusGeometry(0.165, 0.014, 6, 16), cyanAccent, false, false, 'none')
    jTrim.scale.set(1.02, 0.72, 1.0)
    jTrim.position.y = 0.272
    jg.add(ring, jTrim)
    maglevSystem.add(jg)
    maglevCouplers.push({ g: jg, offset: -(ci + 0.5) * maglevStepU })
  }

  // 6. 仅保留 6 座外围水彩雕塑级未来折纸塔
  const winWarm = getCityWindowTexture('warm')
  const makeArchTowerMat = (baseCol: number) =>
    new THREE.MeshStandardMaterial({
      color: baseCol,
      map: getPaperFiberTexture(),
      bumpMap: getPaperBumpTexture(),
      bumpScale: 0.04,
      roughness: 0.84,
      metalness: 0.06,
      emissive: new THREE.Color(0xffe0a0),
      emissiveMap: winWarm,
      emissiveIntensity: 0.58,
    })

  const perimeterTowers: Array<[number, number, number, number, number, number]> = [
    [-5.45, -2.55, 1.18, 3.1, 1.08, 0xe8dfd0],
    [-3.25, -2.95, 1.1, 3.5, 1.08, 0x56749e],
    [3.25, -2.9, 1.14, 3.6, 1.08, 0xe8dfd0],
    [5.45, -2.45, 1.16, 3.2, 1.06, 0x4d7d85],
    [5.25, 1.15, 1.06, 2.35, 1.0, 0xe8dfd0],
    [5.15, 2.95, 0.96, 1.65, 0.9, 0x56749e],
  ]
  perimeterTowers.forEach(([x, z, w, h, d, col], i) => {
    const tg = new THREE.Group()
    const base = makeMesh(new THREE.BoxGeometry(w, h * 0.62, d), makeArchTowerMat(col), true, true, 'light')
    base.position.y = h * 0.31
    const ledge = makeMesh(new THREE.BoxGeometry(w + 0.14, 0.09, d + 0.14), ivoryPaper)
    ledge.position.y = h * 0.63
    const upper = makeMesh(new THREE.BoxGeometry(w * 0.72, h * 0.42, d * 0.72), ivoryPaper, true, true, 'dark')
    upper.position.y = h * 0.84
    upper.rotation.y = Math.PI / 8
    const roof = makeMesh(new THREE.ConeGeometry(w * 0.56, 0.62, 4), i % 2 === 0 ? tealRoofPaper : slateBluePaper)
    roof.rotation.y = Math.PI / 4
    roof.position.y = h * 1.05 + 0.3
    const spire = makeMesh(new THREE.CylinderGeometry(0.018, 0.036, 0.42, 6), goldMetal)
    spire.position.y = h * 1.05 + 0.78
    const skyGarden = makePaperBush(0.75, 140 + i, '#4c8e66', '#ffe082')
    skyGarden.position.set(w * 0.24, h * 0.68, d * 0.24)
    addContactShadow(tg, w * 1.38, d * 1.38, 0.015, 0.6)
    tg.add(base, ledge, upper, roof, spire, skyGarden)
    tg.position.set(x, 0.42, z)
    reg(tg, 0.11 + i * 0.025)
  })

  // 7. 左前水岸香槟金与象牙白纸艺摩天轮（移至 (-4.95, 0.4, 1.55)，与左后浮空岛彻底零穿模！）
  const ferris = new THREE.Group()
  const legL = makeMesh(new THREE.CylinderGeometry(0.072, 0.095, 2.35, 6), ivoryPaper)
  legL.position.set(-0.56, 1.12, 0); legL.rotation.z = -0.26
  const legR = makeMesh(new THREE.CylinderGeometry(0.072, 0.095, 2.35, 6), ivoryPaper)
  legR.position.set(0.56, 1.12, 0); legR.rotation.z = 0.26
  const wheel = new THREE.Group()
  wheel.position.set(0, 2.1, 0)
  const rim = makeMesh(new THREE.TorusGeometry(1.32, 0.062, 8, 28), goldMetal)
  const rimIn = makeMesh(new THREE.TorusGeometry(0.94, 0.036, 6, 24), ivoryPaper)
  wheel.add(rim, rimIn)
  const ferrisPods: THREE.Group[] = []
  for (let s = 0; s < 12; s++) {
    const ang = (s / 12) * TAU
    const spoke = makeMesh(new THREE.BoxGeometry(0.024, 2.62, 0.024), warmStone, false, false, 'none')
    spoke.rotation.z = ang
    const podWrap = new THREE.Group()
    podWrap.position.set(Math.cos(ang) * 1.32, Math.sin(ang) * 1.32, 0)
    const pod = makeMesh(new THREE.BoxGeometry(0.17, 0.19, 0.19), s % 2 === 0 ? tealRoofPaper : copperPaper)
    pod.position.y = -0.075
    const podGlow = makeMesh(new THREE.BoxGeometry(0.19, 0.075, 0.13), warmWinGlow, false, false, 'none')
    podGlow.position.y = -0.065
    podWrap.add(pod, podGlow)
    wheel.add(spoke, podWrap)
    ferrisPods.push(podWrap)
  }
  addContactShadow(ferris, 1.85, 1.0, 0.015, 0.6)
  ferris.add(legL, legR, wheel)
  ferris.position.set(-4.95, 0.4, 1.55)
  ferris.rotation.y = 0.36
  reg(ferris, 0.15)

  // 8. 手工象牙白与香槟金折纸空中巡航舰（高空巡航，远离所有浮岛与尖塔）
  const skyCruiser = new THREE.Group()
  const scBody = makeMesh(new THREE.CylinderGeometry(0.24, 0.34, 1.48, 8), ivoryPaper)
  scBody.rotation.z = Math.PI / 2
  const scNose = makeMesh(new THREE.ConeGeometry(0.24, 0.68, 8), copperPaper)
  scNose.rotation.z = -Math.PI / 2; scNose.position.x = 1.06
  const scTail = makeMesh(new THREE.ConeGeometry(0.34, 0.56, 8), tealRoofPaper)
  scTail.rotation.z = Math.PI / 2; scTail.position.x = -1.0
  const scWing = makeMesh(new THREE.BoxGeometry(0.84, 0.055, 1.56), ivoryPaper)
  scWing.position.set(-0.14, 0, 0)
  const scCabin = makeMesh(new THREE.BoxGeometry(0.55, 0.14, 0.2), warmWinGlow, false, false, 'dark')
  scCabin.position.set(0.1, -0.34, 0)
  const scWarpRing = makeMesh(new THREE.TorusGeometry(0.56, 0.045, 8, 24), goldMetal)
  scWarpRing.rotation.y = Math.PI / 2; scWarpRing.position.x = -0.28
  skyCruiser.add(scBody, scNose, scTail, scWing, scCabin, scWarpRing)
  skyCruiser.position.set(0, 5.25, 0.4)
  reg(skyCruiser, 0.2, 'flat')

  // 9. 地面水彩生态树林与路灯
  const ecoTrees: Array<[number, number, number, number]> = [
    [-3.35, 0.4, 2.25, 0.92], [3.35, 0.4, 2.25, 0.92],
    [4.45, 0.4, 2.15, 0.98], [-4.55, 0.42, -1.35, 0.92], [4.55, 0.42, -1.35, 0.95],
    [-1.48, 0.48, 0.52, 0.72], [1.48, 0.48, 0.52, 0.72],
  ]
  ecoTrees.forEach(([x, y, z, s], i) => {
    const tr = makePaperTree(i % 2 === 0 ? 'olive' : 'cypress', s, 160 + i)
    tr.position.set(x, y, z)
    reg(tr, 0.19 + i * 0.014)
  })

  const ecoBushes: Array<[number, number, number, string]> = [
    [-1.55, 0.48, 1.25, '#f2a2b5'], [1.55, 0.48, 1.25, '#ffe082'],
    [-3.65, 0.4, 1.95, '#ffe082'], [3.75, 0.4, 1.95, '#f2a2b5'],
    [-2.45, 0.42, -1.15, '#7beeff'], [2.55, 0.42, -1.15, '#ffe082'],
  ]
  ecoBushes.forEach(([x, y, z, dot], i) => {
    const b = makePaperBush(0.95, 175 + i, '#4c8e66', dot)
    b.position.set(x, y, z)
    reg(b, 0.21 + i * 0.012)
  })

  for (const [lx, ly, lz] of [[-1.62, 0.48, 0.92], [1.62, 0.48, 0.92], [-2.85, 0.4, 2.05], [2.85, 0.4, 2.05]] as Array<[number, number, number]>) {
    const lp = makePaperLampPost(0.88, 0xffd878)
    lp.position.set(lx, ly, lz)
    reg(lp, 0.22)
  }

  const cityWarmGlow = new THREE.PointLight(0xffdca0, 4.2, 15, 1.3)
  cityWarmGlow.position.set(0, 4.2, 1.6)
  group.add(cityWarmGlow)

  const mPos = new THREE.Vector3()
  const mTan = new THREE.Vector3()

  return {
    id: 'city',
    group,
    setReveal: createPopController(group, items),
    update(t) {
      haloInner.rotation.y = t * 0.48
      haloOuter.rotation.y = -t * 0.32
      spGem.rotation.y = t * 1.6
      spGem.scale.setScalar(0.9 + 0.2 * Math.sin(t * 3.6))

      holoLotus.rotation.y = t * 0.55
      hlCore.position.y = 0.52 + Math.sin(t * 2.8) * 0.08

      for (const fi of floatIslands) {
        fi.g.position.y = fi.baseY + Math.sin(t * 1.2 + fi.ph) * 0.18
        fi.g.rotation.y = Math.sin(t * 0.4 + fi.ph) * 0.14
      }

      wheel.rotation.z = t * 0.36
      for (const pod of ferrisPods) {
        pod.rotation.z = -wheel.rotation.z
      }

      // 磁浮列车严格水平贴合白纸高架梁、成列流畅进出！
      const cycle = (t * 0.19) % 1.28
      const hoverBob = Math.sin(t * 6.0) * 0.014
      for (const mc of maglevCars) {
        const rawU = cycle + mc.offset
        const vis = rawU >= 0.002 && rawU <= 0.996
        mc.g.visible = vis
        if (vis) {
          maglevLUT.sample(rawU, mPos, mTan)
          mc.g.position.set(mPos.x, mPos.y + 0.04 + hoverBob, mPos.z)
          orientAlongTangent(mc.g, mTan)
        }
      }
      for (const mcp of maglevCouplers) {
        const rawU = cycle + mcp.offset
        const vis = rawU >= 0.005 && rawU <= 0.992
        mcp.g.visible = vis
        if (vis) {
          maglevLUT.sample(rawU, mPos, mTan)
          mcp.g.position.set(mPos.x, mPos.y + 0.04 + hoverBob, mPos.z)
          orientAlongTangent(mcp.g, mTan)
        }
      }

      const a = t * 0.24
      skyCruiser.position.set(Math.cos(a) * 4.5, 5.25 + Math.sin(t * 1.5) * 0.2, Math.sin(a) * 2.2 - 0.45)
      skyCruiser.rotation.y = -a + Math.PI / 2
      scWarpRing.rotation.z = t * 2.2
    },
  }
}
