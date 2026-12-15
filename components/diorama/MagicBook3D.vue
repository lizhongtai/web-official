<template>
  <!-- V57 深胡桃书案暖光幕布：完全遮蔽底层云层，随书本优雅放平展开同步褪去 -->
  <div
    v-if="studioOp > 0.004"
    class="studio-intro-bg"
    :style="{ opacity: studioOp.toFixed(3) }"
    aria-hidden="true"
  >
    <div class="studio-desk-glow"></div>
    <div class="studio-vignette"></div>
  </div>
  <div ref="mountRef" class="webgl-stage" aria-hidden="true"></div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import * as THREE from 'three'
import { clamp, hash, lerp, prefersReduced, safeDt, smoother, smoothstep, TAU } from '~/utils/fx'
import { buildMagicBook } from '~/utils/world/buildMagicBook'
import {
  buildAutumnTown,
  buildModernMetropolis,
  buildSpringVillage,
  buildSummerHarbor,
  buildWinterTown,
  type CityWorld,
} from '~/utils/world/buildFiveCities'

const props = defineProps<{
  phase: number // 0..4 连续时空进度
  exitProgress?: number // 0..1 滚入下半程官网展区时镜头柔顺拉远淡出
  mouseX: number // -1..1
  mouseY: number // -1..1
  opened: boolean
  paused?: boolean
  dofEnabled?: boolean
}>()

const mountRef = ref<HTMLElement | null>(null)
const studioOp = ref(1)

interface CamPose {
  pos: [number, number, number]
  look: [number, number, number]
  sunPos: [number, number, number]
  sunCol: number
  sunInt: number
  hemiSky: number
  hemiGnd: number
  hemiInt: number
  fogCol: number
  particleCol: number
}

const POSES: CamPose[] = [
  {
    pos: [0.2, 6.9, 14.2],
    look: [0.0, 1.15, -0.25],
    sunPos: [10.5, 8.2, 6.5],
    sunCol: 0xffe0aa,
    sunInt: 2.55,
    hemiSky: 0xffecd2,
    hemiGnd: 0x7e8c6b,
    hemiInt: 1.12,
    fogCol: 0xf7e4c8,
    particleCol: 0xffccd9,
  },
  {
    pos: [3.9, 8.0, 13.8],
    look: [0.0, 1.45, -0.2],
    sunPos: [5.5, 13.5, 4.0],
    sunCol: 0xfff8e4,
    sunInt: 2.75,
    hemiSky: 0xa6dcff,
    hemiGnd: 0x6f969e,
    hemiInt: 1.18,
    fogCol: 0xd0ecf8,
    particleCol: 0xfff3ba,
  },
  {
    pos: [-4.1, 7.0, 13.5],
    look: [0.0, 1.35, -0.35],
    sunPos: [-10.5, 7.2, 6.0],
    sunCol: 0xffa866,
    sunInt: 2.55,
    hemiSky: 0xf2b08a,
    hemiGnd: 0x5c473e,
    hemiInt: 1.06,
    fogCol: 0xc87d62,
    particleCol: 0xe85a2a,
  },
  {
    pos: [2.5, 6.8, 14.0],
    look: [0.0, 1.65, -0.5],
    sunPos: [-5.5, 11.2, 5.5],
    sunCol: 0xc8e4ff,
    sunInt: 1.88,
    hemiSky: 0x6f98dc,
    hemiGnd: 0x2f466b,
    hemiInt: 1.04,
    fogCol: 0x1a2b4d,
    particleCol: 0xf2f8ff,
  },
  {
    pos: [-2.2, 7.8, 14.0],
    look: [0.0, 1.95, -0.35],
    sunPos: [8.5, 11.8, 6.8],
    sunCol: 0xffe8c2,
    sunInt: 2.52,
    hemiSky: 0x9ec8f5,
    hemiGnd: 0x4c6282,
    hemiInt: 1.2,
    fogCol: 0x456b9c,
    particleCol: 0xffe49e,
  },
]

const TILT_SHIFT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const TILT_SHIFT_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform vec2 uResolution;
  uniform float uFocusY;
  uniform float uFocusBand;
  uniform float uBlurAmount;
  uniform float uClassicDofMix;
  varying vec2 vUv;

  vec3 linearToSRGB(vec3 c) {
    vec3 cl = clamp(c, 0.0, 1.0);
    vec3 lo = cl * 12.92;
    vec3 hi = 1.055 * pow(cl, vec3(1.0 / 2.4)) - 0.055;
    return mix(lo, hi, step(vec3(0.0031308), cl));
  }

  vec4 finishColor(vec4 col) {
    if (col.a <= 0.0005) return vec4(0.0);
    vec3 lin = col.rgb / col.a;
    vec3 srgb = linearToSRGB(lin);
    // uClassicDofMix = 0.0: 合拢封面阶段 1:1 还原深胡桃烫金原色
    // uClassicDofMix = 1.0: 100% 比特级还原原版微距移轴的深邃胶片对比度与虚化质感
    vec3 outRgb = mix(srgb * col.a, col.rgb, uClassicDofMix);
    return vec4(outRgb, col.a);
  }

  void main() {
    vec4 center = texture2D(tDiffuse, vUv);
    float dist = max(0.0, abs(vUv.y - uFocusY) - uFocusBand);
    float blur = smoothstep(0.0, 0.36, dist) * uBlurAmount;

    if (blur < 0.08) {
      gl_FragColor = finishColor(center);
      return;
    }

    vec2 px = blur / uResolution;
    vec4 acc = center * 1.4;
    float wSum = 1.4;

    vec2 offs[6];
    offs[0] = vec2( 1.00,  0.00);
    offs[1] = vec2( 0.50,  0.866);
    offs[2] = vec2(-0.50,  0.866);
    offs[3] = vec2(-1.00,  0.00);
    offs[4] = vec2(-0.50, -0.866);
    offs[5] = vec2( 0.50, -0.866);

    for (int i = 0; i < 6; i++) {
      vec4 s1 = texture2D(tDiffuse, clamp(vUv + offs[i] * px * 1.05, 0.001, 0.999));
      vec4 s2 = texture2D(tDiffuse, clamp(vUv + vec2(-offs[i].y, offs[i].x) * px * 2.2, 0.001, 0.999));
      acc += s1 * 1.0 + s2 * 0.62;
      wSum += 1.62;
    }

    gl_FragColor = finishColor(acc / wSum);
  }
`

let renderer: THREE.WebGLRenderer | null = null
let raf = 0
let lastNow = 0
let clock = 0
let introClock = 0
let shatterClock = 0
let warmedUp = false
let openAnim = 0
let reduced = false

const CLOSED_SCALE = 0.60
const CLOSED_POS_Y = 0.45
const CLOSED_ROT_X = 1.36
const CLOSED_ROT_Y = -0.14
const CLOSED_CAM_Y = 0.45
const CLOSED_LOOK_Y = 0.32

const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3)
// 电影级有重量感的翻书曲线：柔和起势加速 → 中段舒展 → 末尾极轻柔缓冲落定
const easeInOutQuart = (x: number) => {
  const c = clamp(x, 0, 1)
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2
}

onMounted(() => {
  const host = mountRef.value
  if (!host) return
  reduced = prefersReduced()
  if (reduced || props.opened) {
    studioOp.value = 0
  }

  const initW = host.clientWidth || window.innerWidth
  const initH = Math.max(1, host.clientHeight || window.innerHeight)
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(dpr)
  renderer.setSize(initW, initH)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.06
  renderer.outputColorSpace = THREE.SRGBColorSpace
  host.appendChild(renderer.domElement)

  const rt = new THREE.WebGLRenderTarget(Math.round(initW * dpr), Math.round(initH * dpr), {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    samples: 2,
  })

  const postScene = new THREE.Scene()
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const postMat = new THREE.ShaderMaterial({
    vertexShader: TILT_SHIFT_VERT,
    fragmentShader: TILT_SHIFT_FRAG,
    transparent: false,
    blending: THREE.NoBlending,
    toneMapped: false,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tDiffuse: { value: rt.texture },
      uResolution: { value: new THREE.Vector2(initW * dpr, initH * dpr) },
      uFocusY: { value: 0.48 },
      uFocusBand: { value: 0.16 },
      uBlurAmount: { value: 0.0 },
      uClassicDofMix: { value: 0.0 },
    },
  })
  const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat)
  postScene.add(postQuad)

  const scene = new THREE.Scene()
  const fog = new THREE.FogExp2(0xf7e4c8, 0.0)
  scene.fog = fog

  const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.1, 120)

  const hemi = new THREE.HemisphereLight(0xffecd2, 0x7e8c6b, 1.12)
  scene.add(hemi)

  const sunLight = new THREE.DirectionalLight(0xffe0aa, 2.55)
  sunLight.castShadow = true
  sunLight.shadow.mapSize.width = 2048
  sunLight.shadow.mapSize.height = 2048
  sunLight.shadow.camera.near = 1
  sunLight.shadow.camera.far = 40
  sunLight.shadow.camera.left = -11
  sunLight.shadow.camera.right = 11
  sunLight.shadow.camera.top = 11
  sunLight.shadow.camera.bottom = -11
  sunLight.shadow.bias = -0.0004
  sunLight.shadow.normalBias = 0.025
  sunLight.shadow.radius = 2.4
  scene.add(sunLight)

  const rimLight = new THREE.DirectionalLight(0xb2d4ff, 0.42)
  rimLight.position.set(-9, 7, -8)
  scene.add(rimLight)

  const worldRoot = new THREE.Group()
  worldRoot.position.set(0, -1.25, 0)
  scene.add(worldRoot)

  const book = buildMagicBook()
  worldRoot.add(book.group)

  const cityBuilders = [
    buildSpringVillage,
    buildSummerHarbor,
    buildAutumnTown,
    buildWinterTown,
    buildModernMetropolis,
  ]
  // V64 五城一次性预建 + PointLight 提升至 worldRoot 常驻（锁定 NUM_POINT_LIGHTS 恒定为 3，彻底消灭切城时全场景 PBR Shader 同步重编译卡顿！）
  const cityPointLights: Array<Array<{ light: THREE.PointLight; baseIntensity: number }>> = [[], [], [], [], []]
  const cities: CityWorld[] = cityBuilders.map((builder, idx) => {
    const c = builder()
    const hoisted: THREE.PointLight[] = []
    c.group.traverse((obj) => {
      if ((obj as THREE.PointLight).isPointLight) {
        hoisted.push(obj as THREE.PointLight)
      }
    })
    for (const pl of hoisted) {
      const baseIntensity = pl.intensity
      pl.parent?.remove(pl)
      pl.visible = true
      pl.intensity = 0
      worldRoot.add(pl)
      cityPointLights[idx].push({ light: pl, baseIntensity })
    }
    c.setReveal(0)
    worldRoot.add(c.group)
    return c
  })
  const firstCity = cities[0]

  const P_COUNT = 260
  const pPositions = new Float32Array(P_COUNT * 3)
  const pMeta = Array.from({ length: P_COUNT }, (_, i) => ({
    sp: 0.45 + hash(i * 17) * 0.85,
    ph: hash(i * 29) * TAU,
    sway: 0.35 + hash(i * 41) * 0.65,
  }))
  for (let i = 0; i < P_COUNT; i++) {
    pPositions[i * 3] = (hash(i * 7 + 1) - 0.5) * 18
    pPositions[i * 3 + 1] = hash(i * 11 + 2) * 9.5 + 0.5
    pPositions[i * 3 + 2] = (hash(i * 13 + 3) - 0.5) * 13
  }
  const pGeo = new THREE.BufferGeometry()
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3))
  const pMat = new THREE.PointsMaterial({
    color: 0xffccd9,
    size: 0.14,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  })
  const particles = new THREE.Points(pGeo, pMat)
  worldRoot.add(particles)

  const camPosCurve = new THREE.CatmullRomCurve3(
    POSES.map((p) => new THREE.Vector3(...p.pos)),
    false,
    'catmullrom',
    0.45,
  )
  const camLookCurve = new THREE.CatmullRomCurve3(
    POSES.map((p) => new THREE.Vector3(...p.look)),
    false,
    'catmullrom',
    0.45,
  )
  const cA = new THREE.Color()
  const cB = new THREE.Color()
  const vPos = new THREE.Vector3()
  const vLook = new THREE.Vector3()
  const sealProjCenter = new THREE.Vector3()
  const sealProjEdge = new THREE.Vector3()

  function getClosedCamZ() {
    const mobilePull = camera.aspect < 0.85 ? (0.85 / Math.max(0.45, camera.aspect) - 1) * 8.5 : 0
    return 23.6 + mobilePull
  }

  function syncSealScreenRect() {
    if (!host) return
    const w = host.clientWidth || window.innerWidth
    const h = Math.max(1, host.clientHeight || window.innerHeight)
    worldRoot.updateMatrixWorld(true)
    book.sealAnchor.getWorldPosition(sealProjCenter)
    sealProjEdge.copy(sealProjCenter).add(new THREE.Vector3(1.12 * CLOSED_SCALE, 0, 0))
    sealProjCenter.project(camera)
    sealProjEdge.project(camera)
    const cx = (sealProjCenter.x * 0.5 + 0.5) * w
    const cy = (0.5 - sealProjCenter.y * 0.5) * h
    const ex = (sealProjEdge.x * 0.5 + 0.5) * w
    const r = Math.max(26, Math.abs(ex - cx))
    ;(window as unknown as { __gSealScreen?: { cx: number; cy: number; r: number } }).__gSealScreen = { cx, cy, r }
  }

  function onResize() {
    if (!renderer || !host) return
    const w = host.clientWidth || window.innerWidth
    const h = Math.max(1, host.clientHeight || window.innerHeight)
    const curDpr = Math.min(window.devicePixelRatio || 1, 1.5)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(curDpr)
    renderer.setSize(w, h)
    rt.setSize(Math.round(w * curDpr), Math.round(h * curDpr))
    postMat.uniforms.uResolution.value.set(w * curDpr, h * curDpr)
    if (!props.opened) syncSealScreenRect()
  }
  window.addEventListener('resize', onResize)

  // V40 启动一次性全着色器变体预编译
  const dummyGeo = new THREE.BoxGeometry(0.01, 0.01, 0.01)
  const dummyInst = new THREE.InstancedMesh(
    dummyGeo,
    new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }),
    1,
  )
  dummyInst.scale.setScalar(0.0001)
  const dummyBasic = new THREE.Mesh(
    dummyGeo,
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.01, side: THREE.DoubleSide, depthWrite: false }),
  )
  dummyBasic.scale.setScalar(0.0001)
  const dummyAurora = new THREE.Mesh(
    dummyGeo,
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0x52ffd0) }, uOpacity: { value: 0.01 }, uFreq: { value: 0.5 }, uSpeed: { value: 1.0 }, uAmpZ: { value: 0.5 } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'uniform float uTime; uniform float uFreq; uniform float uSpeed; uniform float uAmpZ; void main(){ vec3 p=position; p.z+=sin(p.x*uFreq+uTime*uSpeed)*uAmpZ; p.y+=cos(p.x*uFreq*0.7+uTime*uSpeed*0.75)*0.3; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }',
      fragmentShader: 'uniform vec3 uColor; uniform float uOpacity; void main(){ gl_FragColor=vec4(uColor,uOpacity); }',
    }),
  )
  dummyAurora.scale.setScalar(0.0001)
  worldRoot.add(dummyInst, dummyBasic, dummyAurora)

  const initOpen = (reduced || props.opened) ? 1 : 0
  if (initOpen === 1) {
    openAnim = 1
    studioOp.value = 0
  }
  book.setBookOpen(initOpen)
  book.setIntroSeal(initOpen === 1 ? 3 : 0, initOpen === 1)
  book.setIntroLeaves(initOpen)
  worldRoot.position.set(0, lerp(CLOSED_POS_Y, -1.25, initOpen), 0)
  worldRoot.scale.setScalar(lerp(CLOSED_SCALE, 1.0, initOpen))
  worldRoot.rotation.set(lerp(CLOSED_ROT_X, 0, initOpen), lerp(CLOSED_ROT_Y, 0, initOpen), 0)
  camera.position.set(
    lerp(0, POSES[0].pos[0], initOpen),
    lerp(CLOSED_CAM_Y, POSES[0].pos[1], initOpen),
    lerp(getClosedCamZ(), POSES[0].pos[2], initOpen),
  )
  camera.lookAt(
    lerp(0, POSES[0].look[0], initOpen),
    lerp(CLOSED_LOOK_Y, POSES[0].look[1], initOpen),
    lerp(0, POSES[0].look[2], initOpen),
  )
  sunLight.position.set(...POSES[0].sunPos)
  // 首帧前一次性将全部 5 座城 + 全部 PointLight + 极光着色器 + 阴影深度通道编入 GPU 显存，后续滚动 0 次编译、0 次上传
  for (let idx = 0; idx < cities.length; idx++) {
    cities[idx].setReveal(0.5)
    for (const item of cityPointLights[idx]) item.light.intensity = item.baseIntensity
  }
  renderer.compile(scene, camera)
  renderer.compile(postScene, postCam)
  renderer.setRenderTarget(rt)
  renderer.render(scene, camera)
  renderer.setRenderTarget(null)
  for (let idx = 1; idx < cities.length; idx++) {
    cities[idx].setReveal(0)
    for (const item of cityPointLights[idx]) item.light.intensity = 0
  }

  worldRoot.remove(dummyInst, dummyBasic, dummyAurora)
  dummyGeo.dispose()
  ;(dummyInst.material as THREE.Material).dispose()
  ;(dummyBasic.material as THREE.Material).dispose()
  ;(dummyAurora.material as THREE.Material).dispose()

  firstCity.setReveal(initOpen)
  book.setBookOpen(initOpen)
  book.setIntroSeal(initOpen === 1 ? 3 : 0, initOpen === 1)
  book.setIntroLeaves(initOpen)
  syncSealScreenRect()
  // 使用恒定 FBO 管线渲染第 1 帧，彻底杜绝微距开关切换闪屏
  if (props.dofEnabled !== false && !reduced) {
    postMat.uniforms.uBlurAmount.value = 0.0
    postMat.uniforms.uClassicDofMix.value = initOpen
    renderer.setRenderTarget(rt)
    renderer.clear()
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.clear()
    renderer.render(postScene, postCam)
  } else {
    renderer.render(scene, camera)
  }
  warmedUp = true


  function loop(now: number) {
    raf = requestAnimationFrame(loop)
    if (!renderer) return
    if (props.paused && warmedUp) {
      lastNow = now
      return
    }
    warmedUp = true
    if (!lastNow) lastNow = now - 16.67
    const dt = safeDt(now, lastNow)
    lastNow = now
    clock += dt

    // ═══════════════════════════════════════════════════════════════════════
    // V57 旗舰电影级重叠动作编排（彻底告别「硬生生掰开」与「微距闪屏」）：
    // 1. 0.00s -> 0.84s: 精装书居中轻盈呼吸，火漆印蓄力蔓延裂纹
    // 2. 0.84s 炸裂瞬间:
    //    - 书体承受极轻柔的后仰受击回弹（impactRecoil），同时 18×4 柔性真丝腰封波浪卷曲抽离！
    //    - Beat A (layFlatP, openAnim 0.04 -> 0.56): 书本率先优雅放平、舒展放大并伴随高弧线摇臂推镜（非僵硬直线）
    //    - Beat B (coverOpenP, openAnim 0.12 -> 0.68, 错峰 110ms 重叠动作!):
    //      厚重皮质封面带重量感地舒展翻开 180°，背后紧随 3 层交错扇形翻飞的 3D 弯曲棉纸页 + 书脊晨光魔法辉光！
    //    - Beat C (villagePop, openAnim 0.48 -> 1.00): 尾页刚落定，樱谷纸艺村立刻拔地立起！
    // 3. 恒定零切换 FBO 管线：全程走同一条管线，uBlurAmount 从 0.0 平滑推入 3.0，100% 根治微距闪屏！
    // ═══════════════════════════════════════════════════════════════════════
    if (!props.opened && !reduced) {
      introClock = Math.min(0.835, introClock + dt)
      book.setIntroSeal(introClock, false)
    } else if (reduced) {
      openAnim = 1
      book.setIntroSeal(3.0, true)
    } else {
      shatterClock += dt
      book.setIntroSeal(0.84 + shatterClock, true)
      openAnim = clamp(openAnim + dt * 0.56, 0, 1)
    }

    // 三条错峰重叠动画曲线（Pixar Overlapping Action）：放平领跑 → 封面带重量翻开 + 扇形翻页 → 村庄立起
    const impactRecoil = (props.opened && !reduced)
      ? Math.sin(clamp(shatterClock / 0.22, 0, 1) * Math.PI) * -0.055
      : 0
    const layFlatP = reduced ? 1 : smoother(clamp((openAnim - 0.03) / 0.53, 0, 1))
    const coverOpenP = reduced ? 1 : easeInOutQuart(clamp((openAnim - 0.11) / 0.57, 0, 1))
    const camArcP = reduced ? 1 : smoother(clamp((openAnim - 0.04) / 0.58, 0, 1))
    const villagePop = reduced ? 1 : easeOutCubic(clamp((openAnim - 0.48) / 0.52, 0, 1))

    // 封面落定时的极轻柔书本回弹呼吸（让厚重精装书有真实物理重量感）
    const settleBounce = (props.opened && !reduced)
      ? Math.sin(clamp((openAnim - 0.62) / 0.18, 0, 1) * Math.PI) * 0.018
      : 0

    const nextStudioOp = reduced ? 0 : clamp(1 - smoothstep(0.10, 0.78, coverOpenP), 0, 1)
    if (Math.abs(studioOp.value - nextStudioOp) > 0.004 || (nextStudioOp === 0 && studioOp.value !== 0)) {
      studioOp.value = nextStudioOp
    }

    const u = clamp(props.phase, 0, 4)
    const uNorm = u / 4
    const i0 = Math.min(3, Math.floor(u))
    const f = u - i0
    const pA = POSES[i0]
    const pB = POSES[i0 + 1]
    const exitP = clamp(props.exitProgress ?? 0, 0, 1)

    const visOut = 1 - smoother(clamp((f - 0.04) / 0.4, 0, 1))
    const turnP = smoother(clamp((f - 0.3) / 0.4, 0, 1))
    const visIn = smoother(clamp((f - 0.56) / 0.4, 0, 1))
    const turnArc = Math.sin(turnP * Math.PI)

    // 1. 电影摇臂弧线运镜（中段优雅微抬弧线 + 轻微侧绕，告别机械直线推镜）
    camPosCurve.getPoint(uNorm, vPos)
    camLookCurve.getPoint(uNorm, vLook)
    const targetCamX = vPos.x + props.mouseX * 1.35 * camArcP
    const targetCamY = vPos.y - props.mouseY * 0.65 * camArcP + turnArc * 0.65 + exitP * 5.0
    const targetCamZ = vPos.z + turnArc * 0.9 + exitP * 8.2

    const craneArcY = Math.sin(camArcP * Math.PI) * 1.45
    const craneArcX = -Math.sin(camArcP * Math.PI) * 0.90
    const nextFov = 36 + Math.sin(camArcP * Math.PI) * 1.8
    if (Math.abs(camera.fov - nextFov) > 0.01) {
      camera.fov = nextFov
      camera.updateProjectionMatrix()
    }
    camera.position.set(
      lerp(0, targetCamX, camArcP) + craneArcX,
      lerp(CLOSED_CAM_Y, targetCamY, camArcP) + craneArcY,
      lerp(getClosedCamZ(), targetCamZ, camArcP),
    )
    camera.lookAt(
      lerp(0, vLook.x, camArcP),
      lerp(CLOSED_LOOK_Y, vLook.y - exitP * 1.1, camArcP),
      lerp(0, vLook.z, camArcP),
    )
    if (host) {
      const op = clamp(1 - exitP * 1.15, 0, 1)
      host.style.opacity = op.toFixed(3)
      host.style.visibility = op <= 0.005 ? 'hidden' : 'visible'
    }

    // 2. 光源与色温连续插值
    const lightF = smoother(clamp((f - 0.22) / 0.56, 0, 1))
    sunLight.position.set(
      lerp(pA.sunPos[0], pB.sunPos[0], lightF),
      lerp(pA.sunPos[1], pB.sunPos[1], lightF),
      lerp(pA.sunPos[2], pB.sunPos[2], lightF),
    )
    cA.setHex(pA.sunCol); cB.setHex(pB.sunCol)
    sunLight.color.copy(cA).lerp(cB, lightF)
    sunLight.intensity = lerp(pA.sunInt, pB.sunInt, lightF)

    cA.setHex(pA.hemiSky); cB.setHex(pB.hemiSky)
    hemi.color.copy(cA).lerp(cB, lightF)
    cA.setHex(pA.hemiGnd); cB.setHex(pB.hemiGnd)
    hemi.groundColor.copy(cA).lerp(cB, lightF)
    hemi.intensity = lerp(pA.hemiInt, pB.hemiInt, lightF)

    cA.setHex(pA.fogCol); cB.setHex(pB.fogCol)
    fog.color.copy(cA).lerp(cB, lightF)
    fog.density = (u > 2.6 ? 0.015 : 0.01) * smoothstep(0.25, 0.85, coverOpenP)

    // 3. 唯一一本真 3D 魔法书：错峰放平 + 带重量舒展翻开 + 3 层扇形棉纸页翻飞 + 轻柔落定缓冲
    book.update(clock)
    book.setBookOpen(coverOpenP)
    book.setIntroLeaves(coverOpenP)
    book.setPageTurn(turnP > 0.004 ? turnP : 0)

    const closedBreath = (1 - layFlatP) * Math.sin(clock * 1.45) * 0.01
    const liftArcY = Math.sin(layFlatP * Math.PI) * 0.42
    worldRoot.position.y = lerp(CLOSED_POS_Y, -1.25, layFlatP) + liftArcY - settleBounce * 1.4
    worldRoot.scale.setScalar(lerp(CLOSED_SCALE, 1.0, layFlatP))
    worldRoot.rotation.x = lerp(CLOSED_ROT_X, 0, layFlatP) + closedBreath + impactRecoil + settleBounce
    worldRoot.rotation.y = lerp(CLOSED_ROT_Y, 0, layFlatP) + props.mouseX * 0.055 * camArcP + Math.sin(clock * 0.35) * 0.01 * camArcP
    worldRoot.rotation.z = -turnArc * 0.032

    if (!props.opened) {
      syncSealScreenRect()
    }

    // 4. 严格互不重叠的五城起落（五城已全部驻留 GPU + PointLight 常驻仅调光强，切城全程 0 编译、0 上传、0 卡顿）
    for (let idx = 0; idx < cities.length; idx++) {
      let rawVis = 0
      if (idx === i0) rawVis = visOut
      else if (idx === i0 + 1) rawVis = visIn
      const effVis = idx === 0 ? rawVis * villagePop : rawVis
      const c = cities[idx]
      if (effVis > 0.002) {
        c.setReveal(effVis)
        if (effVis > 0.01 && !reduced) {
          c.update(clock, dt)
        }
      } else {
        c.setReveal(0)
      }
      const pls = cityPointLights[idx]
      for (let pi = 0; pi < pls.length; pi++) {
        pls[pi].light.intensity = pls[pi].baseIntensity * effVis
      }
    }

    // 5. 空间粒子（随书本展开与晨光柔和浮现）
    cA.setHex(pA.particleCol); cB.setHex(pB.particleCol)
    pMat.color.copy(cA).lerp(cB, lightF)
    pMat.opacity = 0.84 * smoothstep(0.32, 0.86, coverOpenP)
    const dirY = u > 3.4 ? 0.55 : -1.0
    const swirlBoost = 1 + turnArc * 1.65
    const posAttr = pGeo.attributes.position as THREE.BufferAttribute
    if (!reduced && pMat.opacity > 0.01) {
      for (let i = 0; i < P_COUNT; i++) {
        const m = pMeta[i]
        let x = posAttr.getX(i) + (Math.sin(clock * 0.9 + m.ph) * m.sway - turnArc * 1.4) * dt
        let y = posAttr.getY(i) + dirY * m.sp * swirlBoost * dt
        if (y < 0.2) y = 9.8
        if (y > 10.0) y = 0.4
        if (x > 9.2) x = -9.2
        if (x < -9.2) x = 9.2
        posAttr.setXYZ(i, x, y, posAttr.getZ(i))
      }
      posAttr.needsUpdate = true
    }

    // 6. V60 100% 还原原版经典微距移轴效果 + 开场封面原色零闪屏：
    //    - 合拢封面阶段 uClassicDofMix = 0.0（1:1 原色深胡桃烫金精装书）
    //    - 展开至五城阶段平滑过渡至 uClassicDofMix = 1.0，比特级还原原版微距移轴的深邃质感、焦点带(0.16)与虚化半径，零闪屏！
    const dofIntroBlend = smoothstep(0.45, 0.98, openAnim)
    const classicDofMix = reduced ? 1.0 : smoothstep(0.28, 0.90, openAnim)
    const useDof = props.dofEnabled !== false && !reduced && exitP < 0.85
    if (useDof) {
      postMat.uniforms.uBlurAmount.value = (3.85 + turnArc * 1.15) * (1 - exitP * 0.7) * dofIntroBlend
      postMat.uniforms.uClassicDofMix.value = classicDofMix
      renderer.setRenderTarget(rt)
      renderer.clear()
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      renderer.clear()
      renderer.render(postScene, postCam)
    } else {
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
    }
  }

  raf = requestAnimationFrame(loop)

  onBeforeUnmount(() => {
    cancelAnimationFrame(raf)
    window.removeEventListener('resize', onResize)
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh
        mesh.geometry?.dispose()
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose())
        } else {
          mesh.material?.dispose()
        }
      }
    })
    postQuad.geometry.dispose()
    postMat.dispose()
    rt.dispose()
    renderer?.dispose()
    renderer?.domElement.remove()
    renderer = null
  })
})
</script>

<style scoped>
.studio-intro-bg {
  position: fixed;
  inset: 0;
  z-index: 4;
  pointer-events: none;
  background: radial-gradient(ellipse 76% 70% at 50% 46%, #2c1d14 0%, #19100b 58%, #0d0805 100%);
  will-change: opacity;
}
.studio-desk-glow {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle 44vmax at 50% 44%, rgba(235, 178, 96, 0.16) 0%, rgba(186, 118, 48, 0.06) 46%, transparent 72%),
    radial-gradient(ellipse 64% 24% at 50% 80%, rgba(252, 202, 128, 0.07) 0%, transparent 70%);
}
.studio-vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 84% 84% at 50% 50%, transparent 50%, rgba(8, 5, 3, 0.56) 100%);
}
.webgl-stage {
  position: fixed;
  inset: 0;
  z-index: 6;
  pointer-events: none;
}
.webgl-stage :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
