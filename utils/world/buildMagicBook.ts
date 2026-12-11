import * as THREE from 'three'
import { getPageGridTexture, getPaperBumpTexture, makeMesh, paperMat } from './materials'
import { addContactShadow } from './paperCraft'

export interface MagicBookRig {
  group: THREE.Group
  turningLeaf: THREE.Mesh
  ribbon: THREE.Mesh
  setPageTurn(progress: number): void
  update(t: number): void
}

/**
 * 博物馆级精装 3D 立体魔法手账书：
 * - 深胡桃棕精装硬壳封面 + 烫金金属护角 + 烫金书脊装订环 + 底部桌面软阴影
 * - 两侧真实阶梯式多层微翘棉纸叠层（每边 4 层真实纸张厚度与投影缝隙）
 * - 真实弧形拱起且带水彩棉纸凹凸的左右书页 + 中央书脊折痕暗影
 * - 底部垂出的 3D 朱红丝带书签 + 跨章真实弯曲翻过的 3D 薄页
 */
export function buildMagicBook(): MagicBookRig {
  const group = new THREE.Group()

  const coverMat = new THREE.MeshStandardMaterial({
    color: 0x3b2418,
    bumpMap: getPaperBumpTexture(),
    bumpScale: 0.032,
    roughness: 0.76,
    metalness: 0.12,
  })
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe0b153,
    roughness: 0.3,
    metalness: 0.78,
  })
  const pageMat = new THREE.MeshStandardMaterial({
    map: getPageGridTexture(),
    bumpMap: getPaperBumpTexture(),
    bumpScale: 0.036,
    roughness: 0.94,
    metalness: 0.0,
    side: THREE.DoubleSide,
  })

  // 0. 书本底部柔和桌面投影（让整本魔法书在空间中更有实体厚重感）
  addContactShadow(group, 21.5, 14.6, -0.86, 0.5)

  // 1. 精装硬壳封面底座（宽 17.2，深 11.4，厚 0.36）
  const hardCover = makeMesh(new THREE.BoxGeometry(17.2, 0.36, 11.4), coverMat, true, true, 'none')
  hardCover.position.set(0, -0.66, 0)
  group.add(hardCover)

  // 中央硬壳书脊凸起 + 4 道烫金书脊装订环
  const spineBar = makeMesh(new THREE.CylinderGeometry(0.34, 0.34, 11.46, 16), coverMat, true, true, 'none')
  spineBar.rotation.x = Math.PI / 2
  spineBar.position.set(0, -0.64, 0)
  group.add(spineBar)

  for (const rz of [-4.2, -1.6, 1.6, 4.2]) {
    const ring = makeMesh(new THREE.TorusGeometry(0.36, 0.045, 8, 16), goldMat, false, false, 'none')
    ring.position.set(0, -0.62, rz)
    group.add(ring)
  }

  // 四角烫金金属护角
  const cornerGeo = new THREE.BoxGeometry(0.78, 0.4, 0.78)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const corner = makeMesh(cornerGeo, goldMat, true, false, 'none')
      corner.position.set(sx * 8.32, -0.64, sz * 5.42)
      group.add(corner)
    }
  }

  // 2. 两侧真实阶梯式多页纸叠（4 层逐级微缩的棉纸厚边）
  const stackColors = [0xd6c3a1, 0xe2d2b4, 0xede0c5, 0xf6edd8]
  for (let i = 0; i < 4; i++) {
    const w = 8.15 - i * 0.09
    const d = 10.68 - i * 0.09
    const y = -0.44 + i * 0.115
    const sMat = paperMat(stackColors[i], { roughness: 0.95 })
    const leftL = makeMesh(new THREE.BoxGeometry(w, 0.095, d), sMat, true, true, 'dark')
    leftL.position.set(-w * 0.5 - 0.04, y, 0)
    const rightL = makeMesh(new THREE.BoxGeometry(w, 0.095, d), sMat, true, true, 'dark')
    rightL.position.set(w * 0.5 + 0.04, y, 0)
    group.add(leftL, rightL)
  }

  // 3. 真实弧形拱起的摊开左右书页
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
  group.add(makeCurvedPage(false))
  group.add(makeCurvedPage(true))

  // 中央书脊装订折痕暗带（增强左右两页翻开的立体纵深）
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
  const gutter = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 10.4),
    new THREE.MeshBasicMaterial({ map: gutterTex, transparent: true, depthWrite: false }),
  )
  gutter.rotation.x = -Math.PI / 2
  gutter.position.set(0, 0.025, 0)
  group.add(gutter)

  // 4. 垂出书底的 3D 朱红丝带书签
  const ribbonGeo = new THREE.BoxGeometry(0.48, 0.032, 2.45)
  ribbonGeo.translate(0, 0, 1.22)
  const ribbon = makeMesh(ribbonGeo, paperMat(0xc7452a, { roughness: 0.68 }), true, false, 'none')
  ribbon.position.set(0.05, -0.38, 5.15)
  ribbon.rotation.x = 0.22
  group.add(ribbon)

  // 5. 跨章实时 3D 弯曲翻页薄纸
  const leafGeo = new THREE.PlaneGeometry(7.88, 10.35, 28, 8)
  leafGeo.rotateX(-Math.PI / 2)
  leafGeo.translate(3.94, 0, 0)
  const turningLeaf = makeMesh(leafGeo, pageMat, true, true, 'none')
  turningLeaf.position.set(0, 0.145, 0)
  turningLeaf.visible = false
  group.add(turningLeaf)

  const baseLeafPos = leafGeo.attributes.position.array.slice() as Float32Array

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

  return { group, turningLeaf, ribbon, setPageTurn, update }
}
