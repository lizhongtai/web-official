import * as THREE from 'three'
import { getPageGridTexture, getPaperBumpTexture, makeMesh, paperMat } from './materials'
import { addContactShadow } from './paperCraft'

export interface MagicBookRig {
  group: THREE.Group
  sealAnchor: THREE.Object3D
  turningLeaf: THREE.Mesh
  ribbon: THREE.Mesh
  setBookOpen(progress: number): void
  setIntroSeal(t: number, shattered: boolean): void
  setIntroLeaves(progress: number): void
  setPageTurn(progress: number): void
  update(t: number): void
}

/**
 * 1:1 复刻原版高颜值精装皮面烫金封面（toneMapped: false 零 WebGL 过曝偏色）
 */
function createFrontCoverTexture(): THREE.CanvasTexture {
  const w = 1024
  const h = 1360
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const k = cv.getContext('2d')!
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4

  let logoImg: HTMLImageElement | null = null

  const drawCover = () => {
    const baseGrad = k.createLinearGradient(0, 0, w * 0.86, h)
    baseGrad.addColorStop(0, '#4b2f20')
    baseGrad.addColorStop(0.46, '#3b2418')
    baseGrad.addColorStop(1, '#28170f')
    k.fillStyle = baseGrad
    k.fillRect(0, 0, w, h)

    const sheen = k.createRadialGradient(w * 0.30, h * 0.22, 16, w * 0.30, h * 0.22, h * 0.56)
    sheen.addColorStop(0, 'rgba(130, 84, 56, 0.44)')
    sheen.addColorStop(0.55, 'rgba(92, 56, 36, 0.12)')
    sheen.addColorStop(1, 'rgba(0, 0, 0, 0)')
    k.fillStyle = sheen
    k.fillRect(0, 0, w, h)

    // 细腻皮革暗粒纹
    k.fillStyle = 'rgba(255, 232, 194, 0.035)'
    for (let y = 12; y < h; y += 16) {
      for (let x = (y % 32 === 0 ? 10 : 18); x < w; x += 22) {
        k.fillRect(x, y, 2, 2)
      }
    }

    // 左侧书脊压槽暗影 + 细金脊线
    const spineShadow = k.createLinearGradient(0, 0, 62, 0)
    spineShadow.addColorStop(0, 'rgba(15, 8, 4, 0.62)')
    spineShadow.addColorStop(0.5, 'rgba(15, 8, 4, 0.22)')
    spineShadow.addColorStop(1, 'rgba(15, 8, 4, 0)')
    k.fillStyle = spineShadow
    k.fillRect(0, 0, 62, h)

    k.fillStyle = 'rgba(232, 186, 96, 0.32)'
    k.fillRect(14, 0, 3, h)

    const rightEdge = k.createLinearGradient(w - 28, 0, w, 0)
    rightEdge.addColorStop(0, 'rgba(0,0,0,0)')
    rightEdge.addColorStop(1, 'rgba(10,5,2,0.48)')
    k.fillStyle = rightEdge
    k.fillRect(w - 28, 0, 28, h)

    // 缝线压边
    k.save()
    k.strokeStyle = 'rgba(232, 186, 96, 0.24)'
    k.lineWidth = 2.6
    k.setLineDash([12, 10])
    k.strokeRect(34, 34, w - 68, h - 68)
    k.restore()

    // 四角古铜烫金 L 型护角与圆铆钉
    const brassGrad = k.createLinearGradient(0, 0, w, h)
    brassGrad.addColorStop(0, '#fae2a6')
    brassGrad.addColorStop(0.5, '#e0b153')
    brassGrad.addColorStop(1, '#a87420')
    k.save()
    k.strokeStyle = brassGrad
    k.lineWidth = 9
    k.lineCap = 'round'
    k.lineJoin = 'round'
    const bc: Array<[number, number, number, number]> = [
      [34, 24, 1, 1],
      [w - 24, 24, -1, 1],
      [34, h - 24, 1, -1],
      [w - 24, h - 24, -1, -1],
    ]
    for (const [bx, by, sx, sy] of bc) {
      k.beginPath()
      k.moveTo(bx, by + sy * 82)
      k.lineTo(bx, by)
      k.lineTo(bx + sx * 82, by)
      k.stroke()
      k.fillStyle = '#fff0c2'
      k.beginPath()
      k.arc(bx + sx * 22, by + sy * 22, 6.5, 0, Math.PI * 2)
      k.fill()
      k.strokeStyle = '#8b5d16'
      k.lineWidth = 2
      k.stroke()
      k.strokeStyle = brassGrad
      k.lineWidth = 9
    }
    k.restore()

    // 双层香槟鎏金雕花内框
    const goldGrad = k.createLinearGradient(60, 60, w - 60, h - 60)
    goldGrad.addColorStop(0, '#f7dfa0')
    goldGrad.addColorStop(0.5, '#d9a441')
    goldGrad.addColorStop(1, '#9e6f22')

    k.strokeStyle = goldGrad
    k.lineWidth = 4.2
    k.strokeRect(66, 66, w - 132, h - 132)
    k.lineWidth = 1.8
    k.globalAlpha = 0.72
    k.strokeRect(84, 84, w - 168, h - 168)
    k.globalAlpha = 1

    k.fillStyle = '#ecc87c'
    k.font = '700 21px "SF Mono", Menlo, monospace'
    k.textAlign = 'center'
    k.textBaseline = 'middle'
    k.fillText('✦  EST. 2026 · COLLECTOR EDITION  ✦', w * 0.5, 148)

    // 猫头鹰时计新 Logo 烫金双环底托
    const lx = w * 0.5
    const ly = 352
    k.save()
    k.strokeStyle = goldGrad
    k.lineWidth = 2.8
    k.setLineDash([7, 9])
    k.beginPath()
    k.arc(lx, ly, 146, 0, Math.PI * 2)
    k.stroke()
    k.setLineDash([])
    k.fillStyle = 'rgba(20, 12, 7, 0.46)'
    k.beginPath()
    k.arc(lx, ly, 128, 0, Math.PI * 2)
    k.fill()
    k.lineWidth = 4.2
    k.stroke()
    k.restore()

    k.fillStyle = '#f7dfa0'
    for (const [dx, dy] of [[0, -146], [0, 146], [-146, 0], [146, 0]]) {
      k.beginPath()
      k.arc(lx + dx, ly + dy, 4.8, 0, Math.PI * 2)
      k.fill()
    }

    if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
      const sz = 204
      k.save()
      k.shadowColor = 'rgba(10, 5, 2, 0.65)'
      k.shadowBlur = 18
      k.shadowOffsetY = 6
      k.drawImage(logoImg, lx - sz * 0.5, ly - sz * 0.5, sz, sz)
      k.restore()
    } else {
      k.save()
      k.fillStyle = goldGrad
      k.beginPath()
      k.moveTo(lx, ly - 64); k.lineTo(lx + 14, ly - 14); k.lineTo(lx + 64, ly); k.lineTo(lx + 14, ly + 14)
      k.lineTo(lx, ly + 64); k.lineTo(lx - 14, ly + 14); k.lineTo(lx - 64, ly); k.lineTo(lx - 14, ly - 14)
      k.closePath()
      k.fill()
      k.restore()
    }

    k.save()
    k.shadowColor = 'rgba(12, 6, 2, 0.58)'
    k.shadowBlur = 12
    k.shadowOffsetY = 4
    k.fillStyle = '#fcedc6'
    k.font = '700 84px "LXGW WenKai", "Noto Serif SC", Georgia, serif'
    k.fillText('G课代表', w * 0.5, 582)
    k.restore()

    k.fillStyle = '#dbb05c'
    k.font = '700 24px "SF Mono", Menlo, monospace'
    k.fillText('3D  POP-UP  CHRONICLE', w * 0.5, 652)

    const divGrad = k.createLinearGradient(w * 0.22, 0, w * 0.78, 0)
    divGrad.addColorStop(0, 'rgba(224,177,83,0)')
    divGrad.addColorStop(0.5, '#e8bf68')
    divGrad.addColorStop(1, 'rgba(224,177,83,0)')
    k.fillStyle = divGrad
    k.fillRect(w * 0.22, 700, w * 0.56, 2.6)

    k.fillStyle = 'rgba(246, 224, 174, 0.88)'
    k.font = '500 30px "LXGW WenKai", "Noto Serif SC", serif'
    k.fillText('翻开一本书 · 看见会呼吸的立体世界', w * 0.5, 1196)

    tex.needsUpdate = true
  }

  drawCover()

  if (typeof Image !== 'undefined') {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      logoImg = img
      drawCover()
    }
    img.src = '/brand/logo.png'
  }

  return tex
}

/**
 * 绘制真丝朱红金边腰封纹理（双面可见，供 18×4 细分柔性布料网格卷曲飘动）
 */
function createSilkBandTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = 256
  cv.height = 96
  const g = cv.getContext('2d')!
  const gold = g.createLinearGradient(0, 0, 256, 0)
  gold.addColorStop(0, '#c69236')
  gold.addColorStop(0.5, '#f9e1a0')
  gold.addColorStop(1, '#c69236')
  g.fillStyle = gold
  g.fillRect(0, 0, 256, 96)

  const grad = g.createLinearGradient(0, 7, 0, 89)
  grad.addColorStop(0, '#78140d')
  grad.addColorStop(0.22, '#b4261a')
  grad.addColorStop(0.5, '#cf3626')
  grad.addColorStop(0.78, '#a11e14')
  grad.addColorStop(1, '#68100a')
  g.fillStyle = grad
  g.fillRect(0, 7, 256, 82)

  g.fillStyle = 'rgba(249, 225, 160, 0.45)'
  g.fillRect(0, 13, 256, 1.5)
  g.fillRect(0, 81.5, 256, 1.5)

  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * 书页翻开瞬间从书脊溢出的柔和晨光魔法辉光贴图
 */
function createInnerDawnGlowTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = 256
  cv.height = 256
  const g = cv.getContext('2d')!
  const grad = g.createRadialGradient(128, 128, 6, 128, 128, 124)
  grad.addColorStop(0, 'rgba(255, 245, 210, 0.95)')
  grad.addColorStop(0.35, 'rgba(255, 214, 132, 0.52)')
  grad.addColorStop(0.7, 'rgba(248, 184, 96, 0.14)')
  grad.addColorStop(1, 'rgba(248, 184, 96, 0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 256, 256)
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * 绘制高精古典浮雕八芒星仪朱红火漆印纹理
 */
function createWaxSealTexture(): THREE.CanvasTexture {
  const s = 512
  const cv = document.createElement('canvas')
  cv.width = s
  cv.height = s
  const g = cv.getContext('2d')!
  const cx = s * 0.5
  const cy = s * 0.5

  g.save()
  g.shadowColor = 'rgba(12, 4, 2, 0.58)'
  g.shadowBlur = 22
  g.shadowOffsetY = 10
  g.beginPath()
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2
    const r = 204 + Math.sin(a * 5 + 0.4) * 8 + Math.cos(a * 3 - 0.8) * 6
    const px = cx + Math.cos(a) * r
    const py = cy + Math.sin(a) * r
    if (i === 0) g.moveTo(px, py)
    else g.lineTo(px, py)
  }
  g.closePath()
  const body = g.createRadialGradient(cx - 48, cy - 56, 22, cx, cy, 220)
  body.addColorStop(0, '#ec5e43')
  body.addColorStop(0.46, '#ba2e1d')
  body.addColorStop(0.84, '#7d170f')
  body.addColorStop(1, '#520d08')
  g.fillStyle = body
  g.fill()
  g.restore()

  g.strokeStyle = '#4e0c07'
  g.lineWidth = 6
  g.stroke()

  g.beginPath()
  g.arc(cx, cy, 176, -Math.PI * 0.82, -Math.PI * 0.36)
  g.strokeStyle = 'rgba(255, 222, 206, 0.54)'
  g.lineWidth = 11
  g.lineCap = 'round'
  g.stroke()

  const well = g.createRadialGradient(cx - 24, cy - 28, 12, cx, cy, 144)
  well.addColorStop(0, '#a82417')
  well.addColorStop(0.72, '#871a10')
  well.addColorStop(1, '#611009')
  g.beginPath()
  g.arc(cx, cy, 140, 0, Math.PI * 2)
  g.fillStyle = well
  g.fill()
  g.strokeStyle = '#dd5b3f'
  g.lineWidth = 7
  g.stroke()

  const gold = g.createLinearGradient(110, 110, 400, 400)
  gold.addColorStop(0, '#ffe8b0')
  gold.addColorStop(0.55, '#e0a94a')
  gold.addColorStop(1, '#a16d1e')

  g.save()
  g.setLineDash([9, 11])
  g.beginPath()
  g.arc(cx, cy, 122, 0, Math.PI * 2)
  g.strokeStyle = gold
  g.lineWidth = 4.5
  g.stroke()
  g.restore()

  g.beginPath()
  g.arc(cx, cy, 98, 0, Math.PI * 2)
  g.strokeStyle = gold
  g.lineWidth = 3.8
  g.globalAlpha = 0.84
  g.stroke()
  g.globalAlpha = 1

  g.save()
  g.translate(cx, cy)
  g.rotate(Math.PI / 4)
  g.beginPath()
  g.moveTo(0, -64); g.lineTo(13, -13); g.lineTo(64, 0); g.lineTo(13, 13)
  g.lineTo(0, 64); g.lineTo(-13, 13); g.lineTo(-64, 0); g.lineTo(-13, -13)
  g.closePath()
  g.fillStyle = gold
  g.globalAlpha = 0.72
  g.fill()
  g.restore()
  g.globalAlpha = 1

  g.beginPath()
  g.moveTo(cx, cy - 96); g.lineTo(cx + 17, cy - 17); g.lineTo(cx + 96, cy); g.lineTo(cx + 17, cy + 17)
  g.lineTo(cx, cy + 96); g.lineTo(cx - 17, cy + 17); g.lineTo(cx - 96, cy); g.lineTo(cx - 17, cy - 17)
  g.closePath()
  g.fillStyle = gold
  g.fill()
  g.strokeStyle = '#754810'
  g.lineWidth = 3
  g.stroke()

  g.beginPath()
  g.arc(cx, cy, 20, 0, Math.PI * 2)
  g.fillStyle = '#82180f'
  g.fill()
  g.strokeStyle = gold
  g.lineWidth = 5
  g.stroke()
  g.beginPath()
  g.arc(cx, cy, 9, 0, Math.PI * 2)
  g.fillStyle = '#fff2c2'
  g.fill()

  g.fillStyle = '#f8db96'
  for (const [dx, dy, v] of [[0, -140, true], [0, 140, true], [-140, 0, false], [140, 0, false]] as Array<[number, number, boolean]>) {
    g.beginPath()
    if (v) {
      g.moveTo(cx + dx, cy + dy - 11); g.lineTo(cx + dx + 6.5, cy + dy); g.lineTo(cx + dx, cy + dy + 11); g.lineTo(cx + dx - 6.5, cy + dy)
    } else {
      g.moveTo(cx + dx - 11, cy + dy); g.lineTo(cx + dx, cy + dy - 6.5); g.lineTo(cx + dx + 11, cy + dy); g.lineTo(cx + dx, cy + dy + 6.5)
    }
    g.closePath()
    g.fill()
  }

  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * V57 旗舰电影级唯一一本真 3D 魔法书：
 * - 柔性布料 3D 真丝腰封（18×4 细分网格实时波浪卷曲抽离，告别生硬刚体平移）
 * - 3 层随封面交错翻飞的 3D 弯曲棉纸页 + 书脊晨光溢出辉光，赋予翻书真实的呼吸与仪式感
 */
export function buildMagicBook(): MagicBookRig {
  const group = new THREE.Group()

  const coverMat = new THREE.MeshStandardMaterial({
    color: 0x3b2418,
    bumpMap: getPaperBumpTexture(),
    bumpScale: 0.02,
    roughness: 0.84,
    metalness: 0.0,
  })
  const frontCoverMat = new THREE.MeshBasicMaterial({
    map: createFrontCoverTexture(),
    toneMapped: false,
  })
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6b95c,
    emissive: new THREE.Color(0x5a3b0c),
    emissiveIntensity: 0.42,
    roughness: 0.34,
    metalness: 0.22,
  })
  const pageMat = new THREE.MeshStandardMaterial({
    map: getPageGridTexture(),
    bumpMap: getPaperBumpTexture(),
    bumpScale: 0.036,
    roughness: 0.94,
    metalness: 0.0,
    side: THREE.DoubleSide,
  })

  const shadowMesh = addContactShadow(group, 21.5, 14.6, -0.86, 0.5)

  const spineBar = makeMesh(new THREE.CylinderGeometry(0.34, 0.34, 11.46, 16), coverMat, true, true, 'none')
  spineBar.rotation.x = Math.PI / 2
  spineBar.position.set(0, -0.64, 0)
  group.add(spineBar)

  for (const rz of [-4.2, -1.6, 1.6, 4.2]) {
    const ring = makeMesh(new THREE.TorusGeometry(0.36, 0.045, 8, 16), goldMat, false, false, 'none')
    ring.position.set(0, -0.62, rz)
    group.add(ring)
  }

  const makeCurvedPage = (isRight: boolean) => {
    const geo = new THREE.PlaneGeometry(7.92, 10.42, 32, 10)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const u = isRight ? (x + 3.96) / 7.92 : (3.96 - x) / 7.92
      const arch = Math.sin(u * Math.PI) * 0.075 + (1 - Math.exp(-u * 6.5)) * 0.042
      pos.setY(i, arch)
    }
    geo.computeVertexNormals()
    const mesh = makeMesh(geo, pageMat, false, true, 'none')
    mesh.position.set(isRight ? 3.98 : -3.98, -0.025, 0)
    return mesh
  }

  const stackColors = [0xd6c3a1, 0xe2d2b4, 0xede0c5, 0xf6edd8]
  const cornerGeo = new THREE.BoxGeometry(0.46, 0.28, 0.46)

  // ── 1. 右半书体 ──
  const rightCover = makeMesh(new THREE.BoxGeometry(8.6, 0.26, 11.4), coverMat, true, true, 'none')
  rightCover.position.set(4.3, -0.66, 0)
  group.add(rightCover)

  for (const sz of [-1, 1]) {
    const corner = makeMesh(cornerGeo, goldMat, true, false, 'none')
    corner.position.set(8.42, -0.66, sz * 5.52)
    group.add(corner)
  }

  for (let i = 0; i < 4; i++) {
    const w = 8.15 - i * 0.09
    const d = 10.68 - i * 0.09
    const y = -0.44 + i * 0.115
    const sMat = paperMat(stackColors[i], { roughness: 0.95 })
    const rightL = makeMesh(new THREE.BoxGeometry(w, 0.095, d), sMat, true, true, 'dark')
    rightL.position.set(w * 0.5 + 0.04, y, 0)
    group.add(rightL)
  }
  group.add(makeCurvedPage(true))

  // ── 2. 左半可翻转书体 ──
  const HINGE_Y = 0.04
  const leftHinge = new THREE.Group()
  leftHinge.position.set(0, HINGE_Y, 0)
  group.add(leftHinge)

  const leftCover = makeMesh(new THREE.BoxGeometry(8.6, 0.26, 11.4), coverMat, true, true, 'none')
  leftCover.position.set(-4.3, -0.66 - HINGE_Y, 0)
  leftHinge.add(leftCover)

  const frontFaceGeo = new THREE.PlaneGeometry(8.56, 11.34)
  frontFaceGeo.rotateX(-Math.PI / 2)
  frontFaceGeo.rotateZ(Math.PI)
  const frontFace = new THREE.Mesh(frontFaceGeo, frontCoverMat)
  frontFace.position.set(-4.3, -0.796 - HINGE_Y, 0)
  leftHinge.add(frontFace)

  // ── 2b. V57 柔性布料 3D 真丝朱红腰封（18×4 细分网格实时波浪卷曲弹断，告别生硬刚体滑开） ──
  const SEAL_Y = -0.812 - HINGE_Y
  const SEAL_Z = 2.28
  const sealRoot = new THREE.Group()
  sealRoot.position.set(-4.3, SEAL_Y, SEAL_Z)
  leftHinge.add(sealRoot)

  const silkBandTex = createSilkBandTexture()
  const bandMatL = new THREE.MeshBasicMaterial({
    map: silkBandTex,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  })
  const bandMatR = new THREE.MeshBasicMaterial({
    map: silkBandTex,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  })

  // 左半丝带（合拢后在画面左侧，内端延伸至 -0.14 严丝合缝藏入火漆印下方，零缝隙）
  const blGeo = new THREE.PlaneGeometry(4.46, 0.94, 18, 4)
  blGeo.rotateX(-Math.PI / 2)
  blGeo.rotateZ(Math.PI)
  blGeo.translate(2.09, -0.02, 0)
  const blBase = blGeo.attributes.position.array.slice() as Float32Array
  const blMesh = new THREE.Mesh(blGeo, bandMatL)
  blMesh.renderOrder = 2

  // 右半丝带（合拢后在画面右侧，内端延伸至 +0.14 严丝合缝藏入火漆印下方，零缝隙）
  const brGeo = new THREE.PlaneGeometry(4.46, 0.94, 18, 4)
  brGeo.rotateX(-Math.PI / 2)
  brGeo.rotateZ(Math.PI)
  brGeo.translate(-2.09, -0.02, 0)
  const brBase = brGeo.attributes.position.array.slice() as Float32Array
  const brMesh = new THREE.Mesh(brGeo, bandMatR)
  brMesh.renderOrder = 2

  sealRoot.add(blMesh, brMesh)

  // 静态八芒星火漆印（关闭 depthWrite + 更高 renderOrder，彻底消除方片透明角裁切丝带产生的空白！）
  const sealMeshMat = new THREE.MeshBasicMaterial({
    map: createWaxSealTexture(),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  })
  const sealDiscGeo = new THREE.PlaneGeometry(2.42, 2.42)
  sealDiscGeo.rotateX(-Math.PI / 2)
  sealDiscGeo.rotateZ(Math.PI)
  const sealBaseMesh = new THREE.Mesh(sealDiscGeo, sealMeshMat)
  sealBaseMesh.position.set(0, -0.06, 0)
  sealBaseMesh.renderOrder = 3
  sealRoot.add(sealBaseMesh)

  for (let i = 0; i < 4; i++) {
    const w = 8.15 - i * 0.09
    const d = 10.68 - i * 0.09
    const y = -0.44 + i * 0.115 - HINGE_Y
    const sMat = paperMat(stackColors[i], { roughness: 0.95 })
    const leftL = makeMesh(new THREE.BoxGeometry(w, 0.095, d), sMat, true, true, 'dark')
    leftL.position.set(-w * 0.5 - 0.04, y, 0)
    leftHinge.add(leftL)
  }

  const leftPage = makeCurvedPage(false)
  leftPage.position.y -= HINGE_Y
  leftHinge.add(leftPage)

  // ── 3. 中央书脊装订折痕暗带 + 开书晨光魔法辉光 ──
  const gutterCv = document.createElement('canvas')
  gutterCv.width = 64
  gutterCv.height = 16
  const gk = gutterCv.getContext('2d')!
  const gg = gk.createLinearGradient(0, 0, 64, 0)
  gg.addColorStop(0, 'rgba(46,32,18,0)')
  gg.addColorStop(0.5, 'rgba(42,28,14,0.42)')
  gg.addColorStop(1, 'rgba(46,32,18,0)')
  gk.fillStyle = gg
  gk.fillRect(0, 0, 64, 16)
  const gutterTex = new THREE.CanvasTexture(gutterCv)
  const gutterMat = new THREE.MeshBasicMaterial({ map: gutterTex, transparent: true, depthWrite: false, opacity: 1 })
  const gutter = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 10.4), gutterMat)
  gutter.rotation.x = -Math.PI / 2
  gutter.position.set(0, 0.025, 0)
  group.add(gutter)

  const innerGlowMat = new THREE.MeshBasicMaterial({
    map: createInnerDawnGlowTexture(),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  })
  const innerGlow = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 10.5), innerGlowMat)
  innerGlow.rotation.x = -Math.PI / 2
  innerGlow.position.set(0, 0.09, 0)
  innerGlow.visible = false
  group.add(innerGlow)

  // ── 4. 垂出书底的 3D 朱红丝带书签 ──
  const ribbonGeo = new THREE.BoxGeometry(0.48, 0.032, 2.45)
  ribbonGeo.translate(0, 0, 1.22)
  const ribbon = makeMesh(ribbonGeo, paperMat(0xc7452a, { roughness: 0.68 }), true, false, 'none')
  ribbon.position.set(0.05, -0.38, 5.15)
  ribbon.rotation.x = 0.22
  group.add(ribbon)

  // ── 5. 跨章实时 3D 弯曲翻页薄纸 ──
  const leafGeo = new THREE.PlaneGeometry(7.88, 10.35, 28, 8)
  leafGeo.rotateX(-Math.PI / 2)
  leafGeo.translate(3.94, 0, 0)
  const turningLeaf = makeMesh(leafGeo, pageMat, true, true, 'none')
  turningLeaf.position.set(0, 0.145, 0)
  turningLeaf.visible = false
  group.add(turningLeaf)
  const baseLeafPos = leafGeo.attributes.position.array.slice() as Float32Array

  // ── 6. V57 开场专属 3 层交错翻飞棉纸页（随封面优雅扇形掠过，彻底告别僵硬掰开感！） ──
  interface IntroLeafItem {
    mesh: THREE.Mesh
    base: Float32Array
    mat: THREE.MeshStandardMaterial
    start: number
    dur: number
    archAmp: number
  }
  const introLeaves: IntroLeafItem[] = []
  const leafTints = [0xfffbf2, 0xfcf4e2, 0xf8edd5, 0xf4e6ca]
  for (let k = 0; k < 4; k++) {
    const gL = new THREE.PlaneGeometry(7.82, 10.28, 20, 6)
    gL.rotateX(-Math.PI / 2)
    gL.translate(3.91, 0, 0)
    const mL = new THREE.MeshStandardMaterial({
      map: getPageGridTexture(),
      color: leafTints[k],
      roughness: 0.92,
      metalness: 0.0,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
    })
    const meshL = new THREE.Mesh(gL, mL)
    meshL.position.set(0, 0.105 + k * 0.02, 0)
    meshL.visible = false
    group.add(meshL)
    introLeaves.push({
      mesh: meshL,
      base: gL.attributes.position.array.slice() as Float32Array,
      mat: mL,
      start: 0.14 + k * 0.085,
      dur: 0.56,
      archAmp: 0.88 + k * 0.16,
    })
  }

  const SHATTER_T = 0.84
  let bandDeformed = false

  function deformSilkHalf(
    geo: THREE.PlaneGeometry,
    base: Float32Array,
    dirSign: 1 | -1, // +1 = 左半(x∈[0,4.32]), -1 = 右半(x∈[-4.32,0])
    dtS: number,
  ) {
    const pos = geo.attributes.position as THREE.BufferAttribute
    const uSnap = Math.min(1, dtS / 0.48)
    const ease = 1 - Math.pow(1 - uSnap, 3)
    const whipEnv = Math.sin(Math.min(1, dtS / 0.44) * Math.PI)
    const phaseShift = dirSign > 0 ? 0 : 1.15

    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3]
      const by = base[i * 3 + 1]
      const bz = base[i * 3 + 2]
      // u = 0 在断裂的中央端头，u = 1 在外侧书边
      const u = Math.min(1, Math.abs(bx) / 4.32)
      const tipFactor = Math.pow(1 - u, 1.55)

      // 1. 断口处像绷紧的真丝被剪断一样先向镜头方向(-Y)弹性卷翘、同时向两侧甩开
      const curlLift = -tipFactor * (1.35 * whipEnv + 0.55 * ease)
      // 2. 沿丝带向外传播的 S 形真丝抖动波纹
      const wave = Math.sin(u * 7.2 - dtS * 21.0 + phaseShift) * (0.38 * (1 - u * 0.45)) * (0.35 + whipEnv * 0.85)
      // 3. 丝带整体向两侧抽离并带有轻微上下扭转漂移
      const pullX = dirSign * ease * (1.85 + tipFactor * 1.65)
      const drapeZ = tipFactor * ease * 0.72 + Math.sin(u * 4.5 - dtS * 14 + phaseShift) * 0.16 * whipEnv
      // 4. 沿宽度的轻微丝绸翻转扭劲
      const twistY = bz * Math.sin(dtS * 9.0 * dirSign + u * 2.5) * 0.35 * tipFactor

      pos.setXYZ(i, bx + pullX, by + curlLift + wave + twistY, bz + drapeZ)
    }
    pos.needsUpdate = true
  }

  function resetSilkHalf(geo: THREE.PlaneGeometry, base: Float32Array) {
    const pos = geo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i, base[i * 3], base[i * 3 + 1], base[i * 3 + 2])
    }
    pos.needsUpdate = true
  }

  function setIntroSeal(t: number, shattered: boolean) {
    if (t > SHATTER_T + 0.62) {
      sealRoot.visible = false
      return
    }
    sealRoot.visible = true
    if (!shattered) {
      if (bandDeformed) {
        resetSilkHalf(blGeo, blBase)
        resetSilkHalf(brGeo, brBase)
        bandDeformed = false
      }
      sealBaseMesh.visible = t < 0.74
      const charge = Math.max(0, Math.min(1, (t - 0.36) / 0.38))
      const jx = charge > 0 ? Math.sin(t * 82) * 0.055 * charge : 0
      const jz = charge > 0 ? Math.cos(t * 96) * 0.048 * charge : 0
      sealBaseMesh.position.set(jx, -0.06, jz)

      // 爆裂前最后 0.30s 丝带微绷紧抖动蓄力，与火漆裂纹同步呼吸
      const bandTension = Math.max(0, Math.min(1, (t - 0.52) / 0.32))
      const tremorZ = bandTension > 0 ? Math.sin(t * 72) * 0.022 * bandTension : 0
      blMesh.position.set(0, 0, tremorZ)
      brMesh.position.set(0, 0, -tremorZ)

      blMesh.visible = true
      brMesh.visible = true
      bandMatL.opacity = 1
      bandMatR.opacity = 1
    } else {
      sealBaseMesh.visible = false
      blMesh.position.set(0, 0, 0)
      brMesh.position.set(0, 0, 0)
      const dtS = Math.max(0, t - SHATTER_T)
      const fadeU = Math.min(1, dtS / 0.54)
      const bandAlpha = Math.max(0, 1 - Math.pow(fadeU, 1.7))
      blMesh.visible = bandAlpha > 0.01
      brMesh.visible = bandAlpha > 0.01
      if (bandAlpha > 0.01) {
        deformSilkHalf(blGeo, blBase, 1, dtS)
        deformSilkHalf(brGeo, brBase, -1, dtS)
        bandDeformed = true
        bandMatL.opacity = bandAlpha
        bandMatR.opacity = bandAlpha
      }
    }
  }

  function setIntroLeaves(openP: number) {
    // 书脊晨光魔法辉光：随封面掀开 15% -> 88% 温柔漫开并消散
    const glowU = Math.max(0, Math.min(1, (openP - 0.10) / 0.78))
    const glowOp = Math.sin(glowU * Math.PI) * 0.48
    innerGlow.visible = glowOp > 0.01
    if (innerGlow.visible) {
      innerGlowMat.opacity = glowOp
      const sc = 0.65 + glowU * 0.52
      innerGlow.scale.set(sc, sc, 1)
    }

    // 3 层棉纸页随封面掀开后依次从右侧扇形翻飞至左侧
    for (let k = 0; k < introLeaves.length; k++) {
      const item = introLeaves[k]
      const raw = (openP - item.start) / item.dur
      if (raw <= 0.004 || raw >= 0.996) {
        item.mesh.visible = false
        continue
      }
      // 柔和的纸页漂浮缓动
      const lp = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2
      item.mesh.visible = true
      item.mesh.rotation.z = lp * Math.PI
      const bend = Math.sin(lp * Math.PI) * item.archAmp
      const pos = item.mesh.geometry.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < pos.count; i++) {
        const bx = item.base[i * 3]
        const u = bx / 7.82
        pos.setY(i, Math.sin(u * Math.PI) * bend + Math.sin(u * Math.PI * 2 + k) * bend * 0.12)
      }
      pos.needsUpdate = true
      item.mesh.geometry.computeVertexNormals()
      item.mat.opacity = Math.min(0.92, Math.sin(lp * Math.PI) * 2.4)
    }
  }

  function setBookOpen(progress: number) {
    const u = Math.max(0, Math.min(1, progress))
    leftHinge.rotation.z = -(1 - u) * Math.PI
    group.position.x = -(1 - u) * 4.3
    shadowMesh.scale.x = 0.54 + u * 0.46
    shadowMesh.position.x = (1 - u) * 4.3
    const gOp = Math.max(0, Math.min(1, (u - 0.25) / 0.5))
    gutter.visible = gOp > 0.01
    gutterMat.opacity = gOp
    ribbon.visible = u > 0.15
  }

  function setPageTurn(p: number) {
    if (p <= 0.004 || p >= 0.996) {
      turningLeaf.visible = false
      return
    }
    turningLeaf.visible = true
    turningLeaf.rotation.z = p * Math.PI
    const bend = Math.sin(p * Math.PI) * 0.96
    const pos = turningLeaf.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const bx = baseLeafPos[i * 3]
      const u = bx / 7.88
      pos.setY(i, Math.sin(u * Math.PI) * bend)
    }
    pos.needsUpdate = true
    turningLeaf.geometry.computeVertexNormals()
  }

  function update(t: number) {
    ribbon.rotation.y = Math.sin(t * 1.4) * 0.085
    ribbon.rotation.x = 0.21 + Math.cos(t * 1.1) * 0.04
  }

  setBookOpen(1)
  setIntroSeal(3, true)
  setIntroLeaves(1)

  return { group, sealAnchor: sealRoot, turningLeaf, ribbon, setBookOpen, setIntroSeal, setIntroLeaves, setPageTurn, update }
}
