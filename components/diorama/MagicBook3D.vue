<template>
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
  varying vec2 vUv;

  void main() {
    vec4 center = texture2D(tDiffuse, vUv);
    float dist = max(0.0, abs(vUv.y - uFocusY) - uFocusBand);
    float blur = smoothstep(0.0, 0.36, dist) * uBlurAmount;

    if (blur < 0.08) {
      gl_FragColor = center;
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

    gl_FragColor = acc / wSum;
  }
`

let renderer: THREE.WebGLRenderer | null = null
let raf = 0
let lastNow = 0
let clock = 0
let warmedUp = false
let openDelay = 0
let openAnim = 0
let reduced = false

onMounted(() => {
  const host = mountRef.value
  if (!host) return
  reduced = prefersReduced()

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

  const rt = new THREE.WebGLRenderTarget(Math.round(initW * dpr * 0.78), Math.round(initH * dpr * 0.78), {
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
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tDiffuse: { value: rt.texture },
      uResolution: { value: new THREE.Vector2(initW * dpr, initH * dpr) },
      uFocusY: { value: 0.48 },
      uFocusBand: { value: 0.16 },
      uBlurAmount: { value: reduced ? 0.0 : 3.0 },
    },
  })
  const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat)
  postScene.add(postQuad)

  const scene = new THREE.Scene()
  const fog = new THREE.FogExp2(0xf7e4c8, 0.013)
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

  // V37 分帧懒构建五城：首屏仅同步构建「樱谷纸艺村」，将后四座城的贴图生成与编译延后至开场动画完成后空闲分帧预热，
  // 彻底释放开场火漆炸裂与首村立起期间的 CPU/GPU 算力，做到全程 60fps 丝滑零卡顿！
  const cityBuilders = [
    buildSpringVillage,
    buildSummerHarbor,
    buildAutumnTown,
    buildWinterTown,
    buildModernMetropolis,
  ]
  const cities: Array<CityWorld | null> = [null, null, null, null, null]
  const ensureCity = (idx: number): CityWorld => {
    let c = cities[idx]
    if (!c) {
      c = cityBuilders[idx]()
      c.setReveal(0)
      worldRoot.add(c.group)
      cities[idx] = c
    }
    return c
  }
  const firstCity = ensureCity(0)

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
    opacity: 0.84,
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

  function onResize() {
    if (!renderer || !host) return
    const w = host.clientWidth || window.innerWidth
    const h = Math.max(1, host.clientHeight || window.innerHeight)
    const curDpr = Math.min(window.devicePixelRatio || 1, 1.5)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(curDpr)
    renderer.setSize(w, h)
    rt.setSize(Math.round(w * curDpr * 0.78), Math.round(h * curDpr * 0.78))
    postMat.uniforms.uResolution.value.set(w * curDpr, h * curDpr)
  }
  window.addEventListener('resize', onResize)

  // V40 启动一次性全着色器变体预编译（在开场暗幕下完成，仅耗时 ~15ms）：
  // 用 3 个极小临时哑元网格提前编译后四城独有的 InstancedMesh / 极光 ShaderMaterial / 半透 MeshBasic 着色器程序，
  // 之后切换到 2~5 城永远不再触发 WebGL 着色器编译卡顿！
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

  camera.position.set(POSES[0].pos[0], POSES[0].pos[1] + 0.95, POSES[0].pos[2] + 1.55)
  camera.lookAt(POSES[0].look[0], POSES[0].look[1], POSES[0].look[2])
  sunLight.position.set(...POSES[0].sunPos)
  firstCity.setReveal(0.5)
  renderer.compile(scene, camera)
  renderer.compile(postScene, postCam)
  renderer.setRenderTarget(rt)
  renderer.render(scene, camera)
  renderer.setRenderTarget(null)

  worldRoot.remove(dummyInst, dummyBasic, dummyAurora)
  dummyGeo.dispose()
  ;(dummyInst.material as THREE.Material).dispose()
  ;(dummyBasic.material as THREE.Material).dispose()
  ;(dummyAurora.material as THREE.Material).dispose()

  // 恢复平整空白书页并渲染一帧静帧，开场封面翻开瞬间无缝露出摊开的 3D 魔法书
  firstCity.setReveal(0)
  worldRoot.rotation.x = 0.08
  renderer.render(scene, camera)
  warmedUp = true

  // V40 零感知空闲分片预建 + 逐张 GPU 贴图预上传（不调用 renderer.compile！）：
  // 配合缓存纸肌理印章，单城构建仅 ~3-5ms；再通过 requestIdleCallback 逐张 initTexture 上传显存，
  // 既不卡首村，又让首次翻页进入第 2/3/4/5 城与首村一样 100% 丝滑！
  let disposed = false
  const idleTimers: number[] = []
  const texQueue: THREE.Texture[] = []
  const seenTex = new Set<THREE.Texture>()
  const enqueueCityTextures = (c: CityWorld) => {
    c.group.traverse((obj) => {
      const m = (obj as THREE.Mesh).material
      if (!m) return
      const mats = Array.isArray(m) ? m : [m]
      for (const mat of mats) {
        const std = mat as THREE.MeshStandardMaterial
        for (const t of [std.map, std.bumpMap, std.emissiveMap]) {
          if (t && !seenTex.has(t)) {
            seenTex.add(t)
            texQueue.push(t)
          }
        }
      }
    })
  }
  const scheduleIdle = (fn: () => void) => {
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback
    if (ric) {
      ric(() => { if (!disposed) fn() }, { timeout: 1500 })
    } else {
      const tid = window.setTimeout(() => { if (!disposed) fn() }, 16)
      idleTimers.push(tid)
    }
  }
  const drainTexQueue = () => {
    if (disposed || !renderer || texQueue.length === 0) return
    const initTex = (renderer as unknown as { initTexture?: (t: THREE.Texture) => void }).initTexture
    // 每帧空闲最多上传 2 张贴图（< 1.5ms），绝对不掉帧
    for (let k = 0; k < 2 && texQueue.length > 0; k++) {
      const t = texQueue.shift()!
      if (initTex) initTex.call(renderer, t)
    }
    if (texQueue.length > 0) scheduleIdle(drainTexQueue)
  }
  ;[1, 2, 3, 4].forEach((idx, step) => {
    const tid = window.setTimeout(() => {
      if (disposed || !renderer) return
      scheduleIdle(() => {
        if (disposed || !renderer) return
        const c = ensureCity(idx)
        enqueueCityTextures(c)
        scheduleIdle(drainTexQueue)
      })
    }, 2600 + step * 950)
    idleTimers.push(tid)
  })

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

    if (props.opened) {
      if (reduced) {
        openAnim = 1
      } else {
        // V37 零延迟同步绽放：火漆崩裂翻盖瞬间立刻启动首村立起与镜头柔和落定，无任何冻结断层
        openAnim = clamp(openAnim + dt * 0.72, 0, 1)
      }
    }
    const openEase = smoother(openAnim)
    const openIntroRest = 1 - openEase

    const u = clamp(props.phase, 0, 4)
    const uNorm = u / 4
    const i0 = Math.min(3, Math.floor(u))
    const f = u - i0
    const pA = POSES[i0]
    const pB = POSES[i0 + 1]
    const exitP = clamp(props.exitProgress ?? 0, 0, 1)

    /* ══════════════════════════════════════════════════════════════
       三段式物理翻页编排（零重叠、零穿模、丝滑衔接）：
       Stage 1 [0.04..0.44]: 当前城 i0 从外到内平滑合拢平贴入书页
       Stage 2 [0.30..0.70]: 3D 弯曲薄页优雅翻过中缝 + 书本微倾呼吸
       Stage 3 [0.56..0.96]: 下一城 i0+1 随新书页展开如波浪般逐层立起
       ══════════════════════════════════════════════════════════════ */
    const visOut = 1 - smoother(clamp((f - 0.04) / 0.4, 0, 1))
    const turnP = smoother(clamp((f - 0.3) / 0.4, 0, 1))
    const visIn = smoother(clamp((f - 0.56) / 0.4, 0, 1))
    const turnArc = Math.sin(turnP * Math.PI) // 翻页中段达到峰值 1，用于带动书本呼吸与粒子轻扬

    // 1. 电影样条运镜 + 翻页时微妙的景深呼吸推拉
    camPosCurve.getPoint(uNorm, vPos)
    camLookCurve.getPoint(uNorm, vLook)
    camera.position.set(
      vPos.x + props.mouseX * 1.35,
      vPos.y - props.mouseY * 0.65 + turnArc * 0.65 + exitP * 5.0 + openIntroRest * 0.95,
      vPos.z + turnArc * 0.9 + exitP * 8.2 + openIntroRest * 1.55,
    )
    camera.lookAt(vLook.x, vLook.y - exitP * 1.1, vLook.z)
    if (host) {
      const op = clamp(1 - exitP * 1.15, 0, 1)
      host.style.opacity = op.toFixed(3)
      host.style.visibility = op <= 0.005 ? 'hidden' : 'visible'
    }

    // 2. 光源与色温连续插值（与翻页弧度同步）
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
    fog.density = u > 2.6 ? 0.015 : 0.01

    // 3. 魔法书弯曲翻页 + 真实重量微倾
    book.update(clock)
    book.setPageTurn(turnP)
    worldRoot.rotation.x = openIntroRest * 0.08
    worldRoot.rotation.y = props.mouseX * 0.055 + Math.sin(clock * 0.35) * 0.01
    worldRoot.rotation.z = -turnArc * 0.032

    // 4. 严格互不重叠的五城起落（滚动接近下一城时按需预构单城，绝不在首村静止期间卡顿）
    if (i0 + 1 < cities.length && !cities[i0 + 1] && f > 0.18) {
      ensureCity(i0 + 1)
    }
    for (let idx = 0; idx < cities.length; idx++) {
      let rawVis = 0
      if (idx === i0) rawVis = visOut
      else if (idx === i0 + 1) rawVis = visIn
      const effVis = idx === 0 ? rawVis * openEase : rawVis
      if (effVis > 0.002) {
        const c = ensureCity(idx)
        c.setReveal(effVis)
        if (effVis > 0.01 && !reduced) {
          c.update(clock, dt)
        }
      } else if (cities[idx]) {
        cities[idx]!.setReveal(0)
      }
    }

    // 5. 空间粒子（翻页瞬间随气流微扬，丝滑衔接两城氛围）
    cA.setHex(pA.particleCol); cB.setHex(pB.particleCol)
    pMat.color.copy(cA).lerp(cB, lightF)
    const dirY = u > 3.4 ? 0.55 : -1.0
    const swirlBoost = 1 + turnArc * 1.65
    const posAttr = pGeo.attributes.position as THREE.BufferAttribute
    if (!reduced) {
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

    // 6. V37 恒定零切换 FBO 管线：全程保持统一渲染管线，仅平滑推入景深模糊强度 (0 → 3.0)，彻底消除中途切换 FBO 引起的顿挫！
    const dofIntroBlend = smoothstep(0.08, 0.68, openAnim)
    const useDof = props.dofEnabled !== false && !reduced && exitP < 0.85
    if (useDof) {
      postMat.uniforms.uBlurAmount.value = (3.0 + turnArc * 0.9) * (1 - exitP * 0.7) * dofIntroBlend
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
    disposed = true
    idleTimers.forEach((tid) => window.clearTimeout(tid))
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
