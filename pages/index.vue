<template>
  <div class="cinema-root" :class="{ 'is-night-sky': isNightSky && exitProgress < 0.55 }">
    <!-- 1. 开场：方案 A · 朱红火漆印章碎裂 + 精装魔法书 3D 轰然翻开（与真实 3D 书本材质与镜头无缝衔接） -->
    <UiTearSealIntro @book-open="onBookOpen" @done="onIntroDone" />

    <!-- 2. 底层：四季昼夜天空光照、丁达尔光束、极光与天气粒子 -->
    <div class="sky-fade-wrap" :style="{ opacity: clamp(1 - exitProgress * 1.15, 0, 1).toFixed(3), visibility: exitProgress >= 0.90 ? 'hidden' : 'visible' }">
      <DioramaPaperSkyCanvas
        :phase="displayPhase"
        :mouse-x="mouseX"
        :mouse-y="mouseY"
        :night-boost="theme === 'night'"
        :paused="xmasOpen || exitProgress >= 0.90"
      />
    </div>

    <!-- 3. 核心主角：Three.js 真 3D 仿真纸艺魔法书 + 5 座独立建模的 3D 城市 -->
    <ClientOnly>
      <DioramaMagicBook3D
        :phase="displayPhase"
        :exit-progress="exitProgress"
        :mouse-x="mouseX"
        :mouse-y="mouseY"
        :opened="bookOpened"
        :paused="xmasOpen || exitProgress >= 0.90"
        :dof-enabled="dofEnabled"
      />
    </ClientOnly>

    <!-- 4. 四边细墨进度光轨 -->
    <canvas ref="frameCanvasRef" class="frame-canvas" aria-hidden="true"></canvas>

    <!-- 5. 35mm 高速倒放 HUD -->
    <div ref="rewHudRef" class="rewind-hud" aria-hidden="true">
      <span class="rew-blink">◂◂ TIME REWIND</span>
      <span>时光倒流回春晨</span>
      <span class="rew-page">{{ CHAPTERS[activeIndex].title }}</span>
    </div>

    <!-- 6. 极简悬浮顶栏 + 台灯拉绳 -->
    <header class="top-bar" :class="{ 'is-ready': introDone }">
      <button type="button" class="brand-pill" data-cursor="回到春晨" @click="goChapter(0)">
        <img src="/brand/logo.png" alt="G课代表" class="brand-logo" />
        <span class="brand-name">G课代表</span>
        <span class="brand-sub sk-mono">3D POP-UP</span>
      </button>


      <div class="top-acts">
        <span class="time-chip sk-mono">{{ timeBadge }}</span>
        <button
          type="button"
          class="dof-chip sk-mono"
          :class="{ 'is-on': dofEnabled }"
          :title="dofEnabled ? '点击关闭移轴微距景深' : '点击开启移轴微距景深'"
          @click="dofEnabled = !dofEnabled"
        >
          <span>{{ dofEnabled ? '◉ 移轴微距' : '○ 清晰全景' }}</span>
        </button>
        <button
          type="button"
          class="xmas-pill"
          data-cursor="2026 圣诞限定"
          @click="openXmas"
        >
          <span>✦</span>
          <span>2026 圣诞许愿树</span>
        </button>
      </div>
    </header>
    <UiPullLampSwitch :theme="theme" @toggle="toggleTheme" />

    <!-- ═══════════ 上半场：500vh 电影级 3D 立体纸艺魔法书五城漫游 ═══════════ -->
    <div ref="dioramaZoneRef" class="story-stream" :class="{ 'is-ready': heroCaptionReady }">
      <!-- 幕 01 · 春晨 · 樱谷纸艺村 -->
      <section class="act act--top-right">
        <div class="cinema-caption">
          <div class="cap-head">
            <div class="cap-tag sk-mono">
              <span class="cap-rule" style="background:#d95b30"></span>
              <span>SPRING DAWN · 樱谷纸艺村</span>
            </div>
            <span class="cap-no sk-mono">01 / 05</span>
          </div>
          <FxRippleText
            text="翻开一本书，&#10;看见会呼吸的立体世界"
            tag="h1"
            :emphasis="['立体世界']"
            class="cap-h1 sk-ht"
          />
          <p class="cap-desc">
            朝阳从特种卡纸山谷后升起，木风车与河畔水车随春风转动，樱花落满石桥。向下滚动，开启跨越四季与昼夜的 3D 纸艺漫游。
          </p>
          <div class="cap-acts">
            <FxImpactButton label="漫游五座立体城" onomatopoeia="启！" @impact="goChapter(1)" />
            <button type="button" class="cap-ghost" data-cursor="查看产品体验馆" @click="scrollToId('craft')">
              <span>直达体验馆 ↓</span>
            </button>
          </div>
        </div>

      </section>

      <!-- 幕 02 · 夏午 · 蔚蓝海港浮城 -->
      <section class="act act--right">
        <div class="cinema-caption">
          <div class="cap-head">
            <div class="cap-tag sk-mono">
              <span class="cap-rule" style="background:#36a2d9"></span>
              <span>SUMMER NOON · 蔚蓝海港浮城</span>
            </div>
            <span class="cap-no sk-mono">02 / 05</span>
          </div>
          <h2 class="cap-h2 sk-ht">
            晴空、白帆与<span class="em">旋转灯塔</span>
          </h2>
          <p class="cap-desc">
            书页翻开夏午的湛蓝海湾。热气球缓缓升上云端，层叠海浪剪影起伏，灯塔光束掠过阶梯白屋与条纹遮阳伞。
          </p>
        </div>
      </section>

      <!-- 幕 03 · 秋暮 · 红枫水乡古镇 -->
      <section class="act act--top-left">
        <div class="cinema-caption" :class="{ 'is-act-hidden': displayPhase < 1.65 }">
          <div class="cap-head">
            <div class="cap-tag sk-mono">
              <span class="cap-rule" style="background:#e87b2c"></span>
              <span>AUTUMN DUSK · 红枫水乡古镇</span>
            </div>
            <span class="cap-no sk-mono">03 / 05</span>
          </div>
          <h2 class="cap-h2 sk-ht">
            红枫落满运河，<span class="em">灯笼亮起暮色</span>
          </h2>
          <p class="cap-desc">
            三层飞檐阁楼与徽派马头墙映着琥珀晚霞，乌篷船挂着船头灯缓缓划过朱红曲桥，把温柔的时光沉淀在秋暮里。
          </p>
        </div>
      </section>

      <!-- 幕 04 · 冬夜 · 极光雪国钟城 -->
      <section class="act act--top-left">
        <div class="cinema-caption cinema-caption--night" :class="{ 'is-act-hidden': displayPhase < 2.65 }">
          <div class="cap-head">
            <div class="cap-tag sk-mono">
              <span class="cap-rule" style="background:#62f2c8"></span>
              <span>WINTER MIDNIGHT · 极光雪国钟城</span>
            </div>
            <span class="cap-no sk-mono">04 / 05</span>
          </div>
          <h2 class="cap-h2 sk-ht">
            极光掠过雪顶，<span class="em">暖窗彻夜长明</span>
          </h2>
          <p class="cap-desc">
            金色钟楼大钟伫立在镜面冰湖之畔，流动的翠色极光与漫天飞雪之下，雪人、暖光街灯与北欧木屋守望冬夜。
          </p>
          <div class="cap-acts">
            <button type="button" class="cap-gold" data-cursor="开启圣诞奇境" @click="openXmas">
              <span>✦</span>
              <span>点亮 2026 冬夜粒子圣诞树</span>
            </button>
          </div>
        </div>
      </section>

      <!-- 幕 05 · 未来 · 星环天空城 -->
      <section class="act act--top-left">
        <div class="cinema-caption cinema-caption--night" :class="{ 'is-act-hidden': displayPhase < 3.65 }">
          <div class="cap-head">
            <div class="cap-tag sk-mono">
              <span class="cap-rule" style="background:#ffc450"></span>
              <span>ORBITAL FUTURE · 星环未来城</span>
            </div>
            <span class="cap-no sk-mono">05 / 05</span>
          </div>
          <h2 class="cap-h2 sk-ht">
            折纸化作云端，<span class="em">星环未来城为你展开</span>
          </h2>
          <p class="cap-desc">
            从清晨樱谷一路走来，叠层卡纸浮空生态岛、折纸星环主塔、滨海超级树与空中磁浮列车在书页中舒展。继续向下，走进 G课代表的温暖手账世界。
          </p>
          <div class="cap-acts">
            <button type="button" class="cap-gold" @click="scrollToId('craft')">
              <span>翻开手账体验馆 ↓</span>
            </button>
            <button type="button" class="cap-rewind" data-cursor="时光倒流" @click="startRewind">
              ◂◂ 倒放回春晨
            </button>
          </div>
        </div>
      </section>
    </div>

    <!-- ═══════════ 下半场 V25 · 电影级全屏无框建筑长卷（彻底告别千篇一律卡片 · 六幕全宽独立空间场景） ═══════════ -->
    <div ref="magicWorldRef" class="museum-world" @pointermove="onMagicWorldMove">
      <!-- 穹顶星门过渡光幕（自然承接第五座星环未来城） -->
      <div class="mw-portal-arch" aria-hidden="true"></div>

      <!-- 全域呼吸感魔法星尘、星座连线、金色流星与鼠标尾迹画布（sticky 锁屏 + 离屏休眠） -->
      <div class="mw-magic-sticky" aria-hidden="true">
        <canvas ref="magicBgRef" class="mw-magic-canvas"></canvas>
      </div>

      <!-- ═══ 电影级右侧胶片定格导航轨（仅滚入下半场独立整屏剧场时浮现） ═══ -->
      <aside
        class="cin-reel-rail"
        :class="{ 'is-show': inCinemaReel && !xmasOpen }"
        aria-label="全屏电影分幕导航"
      >
        <button
          type="button"
          class="crr-arrow"
          title="上一幕"
          @click="stepReel(-1)"
        >↑</button>
        <div class="crr-list">
          <button
            v-for="(r, ri) in CINEMA_REELS"
            :key="r.id"
            type="button"
            class="crr-dot"
            :class="{ 'is-on': activeReelIdx === ri }"
            @click="goReel(ri)"
          >
            <span class="crr-tip">{{ r.code }} · {{ r.label }}</span>
            <i class="crr-bar"></i>
            <em class="crr-code">{{ r.code }}</em>
          </button>
        </div>
        <button
          type="button"
          class="crr-arrow"
          title="下一幕"
          :disabled="activeReelIdx >= CINEMA_REELS.length - 1"
          @click="stepReel(1)"
        >↓</button>
      </aside>

      <!-- ═══ REEL 00 · 独立整屏序幕：天文观测片头 × 建筑遥测带 × 分幕导览 ═══ -->
      <section ref="telemetryRef" id="craft" data-reel="0" class="cin-scene cin-scene--prologue reveal-pop" data-reveal>
        <div class="mw-astrolabe" aria-hidden="true">
          <svg viewBox="0 0 600 600" class="mw-astro-svg">
            <defs>
              <linearGradient id="astroGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#ffe28a" stop-opacity="0.72" />
                <stop offset="50%" stop-color="#62f2c8" stop-opacity="0.45" />
                <stop offset="100%" stop-color="#ff8c68" stop-opacity="0.65" />
              </linearGradient>
            </defs>
            <g class="astro-ring-outer">
              <circle cx="300" cy="300" r="272" fill="none" stroke="url(#astroGold)" stroke-width="1.1" stroke-dasharray="6 8" />
              <circle cx="300" cy="300" r="248" fill="none" stroke="rgba(255,214,118,0.24)" stroke-width="0.9" />
              <circle cx="300" cy="28" r="4.5" fill="#ffe28a" />
              <circle cx="572" cy="300" r="3.8" fill="#62f2c8" />
              <circle cx="300" cy="572" r="4.5" fill="#ff8c68" />
              <circle cx="28" cy="300" r="3.8" fill="#82d4ff" />
            </g>
            <g class="astro-ring-inner">
              <circle cx="300" cy="300" r="196" fill="none" stroke="rgba(130,212,255,0.3)" stroke-width="1" stroke-dasharray="2 10" />
              <polygon points="300,116 460,392 140,392" fill="none" stroke="rgba(255,214,118,0.14)" stroke-width="0.9" />
              <polygon points="300,484 140,208 460,208" fill="none" stroke="rgba(98,242,200,0.12)" stroke-width="0.9" />
            </g>
          </svg>
        </div>
        <div class="cin-flare" aria-hidden="true"></div>

        <div class="cin-wrap cin-frame-col">
          <div class="cin-top-meta">
            <div class="cin-slate">
              <span>REEL 00 / 07</span>
              <i></i>
              <span>ACT II · CELESTIAL PAVILION</span>
            </div>
            <span class="cin-coord">24FPS · ANAMORPHIC 2.39:1 · 3D POP-UP CHRONICLE</span>
          </div>

          <div class="cin-prologue-body">
            <h2 class="cin-hero-title">
              把繁琐教务，<br />
              做成<span class="mw-gold">电影级的立体手账艺术</span>
            </h2>
            <p class="cin-hero-lead">
              走出五座 3D 立体纸艺城，步入八幕独立整屏的星辉剧场——滑动鼠标滚轮即可逐幕定格。排课如拨动日夜星盘、核销如影院撕票绽放星火、待办如极光流逝清零、三端在全息星环中立体互联。
            </p>

            <!-- 零卡片框 · 建筑细线悬浮指标带 -->
            <div class="cin-telemetry-strip">
              <div class="cin-tele-item">
                <span class="cti-idx">METRIC 01</span>
                <div class="cti-val"><FxOdometerCounter :value="odoSpeed" :digits="1" /><small>秒</small></div>
                <span class="cti-lbl">防代签动态口令 · 三端毫秒核验</span>
              </div>
              <div class="cin-tele-item">
                <span class="cti-idx">METRIC 02</span>
                <div class="cti-val cti-val--gold"><FxOdometerCounter :value="odoTickets" format="comma" /><small>节</small></div>
                <span class="cti-lbl">手账朱印票根 · 实时自动核销</span>
              </div>
              <div class="cin-tele-item">
                <span class="cti-idx">METRIC 03</span>
                <div class="cti-val"><FxOdometerCounter :value="odoRate" :digits="2" /><small>%</small></div>
                <span class="cti-lbl">四维引擎校验 · 零撞课保障</span>
              </div>
            </div>
          </div>

          <!-- 底部电影分幕直达细线带（消除空旷，随时一键切入任意一幕） -->
          <div class="cin-index-strip">
            <button type="button" class="cis-item" @click="goReel(1)">
              <span>01</span><strong>日夜星穹排课仪</strong><em>#1-241</em>
            </button>
            <button type="button" class="cis-item" @click="goReel(2)">
              <span>02</span><strong>影院级朱印撕票</strong><em>#1-143</em>
            </button>
            <button type="button" class="cis-item" @click="goReel(3)">
              <span>03</span><strong>极光充能销项台</strong><em>#1-035</em>
            </button>
            <button type="button" class="cis-item" @click="goReel(4)">
              <span>04</span><strong>全息星海3D魔阵</strong><em>#1-047</em>
            </button>
            <button type="button" class="cis-next" @click="goReel(1)">
              <span>SCROLL · 进入第一幕</span><i>↓</i>
            </button>
          </div>
        </div>
      </section>

      <!-- ═══ REEL 01 · 独立整屏：蔚蓝地平线天文排课台 × 四维时序账本带 ═══ -->
      <section id="scene-01" data-reel="1" class="cin-scene cin-scene--horizon reveal-pop" data-reveal>
        <span class="cin-bg-num" aria-hidden="true">01</span>
        <div class="cin-horizon-glow" aria-hidden="true"></div>
        <div class="cin-wrap cin-frame-col">
          <div class="cin-top-meta">
            <span class="cin-tag cin-tag--cyan">REEL 01 / 07 · 秩序 · 日夜星穹排课仪</span>
            <span class="cin-coord">4D CONFLICT ENGINE · TEACHER × ROOM × STUDENT × TIME</span>
          </div>

          <div class="cin-head-row">
            <div class="cin-head-left">
              <h3 class="cin-title">拨动星尘时间尺，<br />日夜随心流转零撞课</h3>
            </div>
            <p class="cin-aside">
              自动沿四时黄金档位滑行，亦可随时手动拖拽下方无边界刻度尺或方向键微调——太阳与弯月实时沿星轨飞行，四维状态毫秒校验锁定。
            </p>
          </div>

          <div class="cin-open-stage cin-open-stage--med">
            <FxBounceFan />
          </div>

          <!-- 底部建筑级四时星穹排课遥测卡带 -->
          <div class="cin-ledger-strip">
            <div class="cls-cell cls-cell--sun">
              <div class="cls-head"><i class="cls-dot cls-dot--sun"></i><span>09:00 · 晨光启蒙</span><em class="cls-ok">已锁档</em></div>
              <strong>琴房 A1 · 1对1钢琴</strong>
              <small>教师 / 琴房 / 学员三维零冲突</small>
            </div>
            <div class="cls-cell cls-cell--cyan">
              <div class="cls-head"><i class="cls-dot cls-dot--cyan"></i><span>14:00 · 午后精讲</span><em class="cls-ok">零撞课</em></div>
              <strong>绘本馆 B2 · 创意美术</strong>
              <small>连堂自动排重 · 顺延缓冲 15m</small>
            </div>
            <div class="cls-cell cls-cell--amber">
              <div class="cls-head"><i class="cls-dot cls-dot--amber"></i><span>16:30 · 黄金放学档</span><em class="cls-ok">候补中</em></div>
              <strong>阅读室 A2 · 读写小班</strong>
              <small>满班动态预警 · 自动候补队列</small>
            </div>
            <div class="cls-cell cls-cell--violet">
              <div class="cls-head"><i class="cls-dot cls-dot--violet"></i><span>19:30 · 星夜大师课</span><em class="cls-ok">实时同步</em></div>
              <strong>创客厅 C1 · 编程进阶</strong>
              <small>跨校区名师日程实时毫秒锁档</small>
            </div>
          </div>
        </div>
      </section>

      <!-- ═══ REEL 02 · 独立整屏：绯红天鹅绒宽银幕核销剧场 ═══ -->
      <section id="scene-02" data-reel="2" class="cin-scene cin-scene--velvet reveal-pop" data-reveal>
        <div class="cin-marquee" aria-hidden="true">
          <div class="cin-marquee-track">
            <span>✦ BOX OFFICE VERIFIED ✦ ANTI-PROXY LEDGER ✦ 60-SPARK CEREMONY ✦ INSTANT PARENT SYNC ✦ 朱印票根实时核销</span>
            <span>✦ BOX OFFICE VERIFIED ✦ ANTI-PROXY LEDGER ✦ 60-SPARK CEREMONY ✦ INSTANT PARENT SYNC ✦ 朱印票根实时核销</span>
          </div>
        </div>
        <span class="cin-bg-num cin-bg-num--right" aria-hidden="true">02</span>
        <div class="cin-wrap cin-frame-col cin-frame-col--velvet">
          <div class="cin-top-meta">
            <span class="cin-tag cin-tag--amber">REEL 02 / 07 · 仪式 · 影院级朱印撕票</span>
            <span class="cin-coord">ANTI-PROXY PROTOCOL · REALTIME WECHAT RECEIPT · 0.00% DISPUTE</span>
          </div>

          <div class="cin-split-wide">
            <div class="cin-editorial">
              <h3 class="cin-title">每一节课时，<br />都是一场星火核销礼</h3>
              <p class="cin-body">
                静置即可观赏自动撕票礼花，亦可亲手按住右侧副券沿流光锯齿撕开——真实纸纤维断裂、双束探照灯交错、朱红「已核销」印章伴随三环冲击波与 60 枚星火轰然落定。
              </p>

              <!-- 零卡片三段式核销链路细线表 -->
              <div class="cin-chain">
                <div class="cch-row">
                  <span>STEP 01</span>
                  <strong>动态四位防代签口令</strong>
                  <em>每课独立生成</em>
                </div>
                <div class="cch-row">
                  <span>STEP 02</span>
                  <strong>沿齿撕票 · 60 枚星火与朱印落章</strong>
                  <em>不可篡改存证</em>
                </div>
                <div class="cch-row">
                  <span>STEP 03</span>
                  <strong>家长微信即时送达电子票根账单</strong>
                  <em>剩余课时透明</em>
                </div>
              </div>
            </div>
            <div class="cin-unboxed-media">
              <FxTearTicket
                no="No.0427"
                course="二年级 · 阅读与写作"
                time="周三 16:30–18:00"
                room="A2 教室"
                teacher="王老师"
                code="8394"
              />
            </div>
          </div>

          <div class="cin-foot-bar">
            <span>纤维锯齿撕裂物理引擎</span>
            <i>·</i>
            <span>三环朱印冲击波</span>
            <i>·</i>
            <span>三端实时扣课零纠纷</span>
          </div>
        </div>
      </section>

      <!-- ═══ REEL 03 · 独立整屏：极光翡翠分幕销项剧场 ═══ -->
      <section id="scene-03" data-reel="3" class="cin-scene cin-scene--aurora reveal-pop" data-reveal>
        <span class="cin-bg-num" aria-hidden="true">03</span>
        <div class="cin-wrap cin-frame-col">
          <div class="cin-top-meta">
            <span class="cin-tag cin-tag--emerald">REEL 03 / 07 · 轻盈 · 极光充能销项</span>
            <span class="cin-coord">ZERO-FRICTION WORKFLOW · AURORA CHARGE 0→100%</span>
          </div>

          <div class="cin-split-curtain">
            <div class="cin-unboxed-media">
              <FxTodoTower />
            </div>
            <div class="cin-vbeam" aria-hidden="true"></div>
            <div class="cin-editorial">
              <h3 class="cin-title">教务杂事一划星火清零，<br />还课堂一片极光宁静</h3>
              <p class="cin-body">
                请假审批、作业批改、课后回执不再淹没在微信群里。自动平滑左滑示范，亦支持你随时指尖左划——每销一项充能 +25%，100% 满格瞬间绽放 54 枚金色星雨。
              </p>

              <!-- 极光效能细线读数 -->
              <div class="cin-mini-stats">
                <div>
                  <strong>-42<small>min</small></strong>
                  <span>教师日均教务耗时</span>
                </div>
                <div>
                  <strong>88<small>%</small></strong>
                  <span>微信群无效刷屏降噪</span>
                </div>
                <div>
                  <strong>100<small>%</small></strong>
                  <span>请假调课自动闭环</span>
                </div>
              </div>

              <div class="cin-specs">
                <span>请假自动回补课时</span>
                <i>/</i>
                <span>语音作业一触点评</span>
                <i>/</i>
                <span>续费节点静默提醒</span>
              </div>
            </div>
          </div>

          <div class="cin-foot-bar cin-foot-bar--emerald">
            <span>左滑星火迸发</span>
            <i>·</i>
            <span>0.3s 丝滑塌陷补位</span>
            <i>·</i>
            <span>100% 满格金色星雨</span>
          </div>
        </div>
      </section>

      <!-- ═══ REEL 04 · 独立整屏：端到端全息星海 3D 藏书魔阵 ═══ -->
      <section id="scene-04" data-reel="4" class="cin-scene cin-scene--hologram reveal-pop" data-reveal>
        <span class="cin-bg-num cin-bg-num--center" aria-hidden="true">04</span>
        <div class="cin-wrap cin-wrap--wide cin-frame-col">
          <div class="cin-top-meta">
            <span class="cin-tag">REEL 04 / 07 · 共鸣 · 全息星海 3D 藏书魔阵</span>
            <span class="cin-coord">8 CORE SCENARIOS · 360° ORBITAL RING #1-047 × QUICKSAND HOLO #1-254</span>
          </div>

          <div class="cin-head-center">
            <h3 class="cin-title">师、家、生三端，8 大高频场景环轨互联</h3>
            <p class="cin-body cin-body--center">
              双层鎏金星轨与中央全息光柱在暗夜中缓缓公转——左右拖拽即可手动拨动整个 3D 环阵，背面翻显专属 G 徽印。
            </p>
          </div>

          <div class="cin-hologram-deck cin-hologram-vitrine">
            <div class="cin-stage-badge cin-stage-badge--gold">
              <span>3D ORBITAL QUICKSAND HOLO RING · #1-047 × #1-254</span>
              <em>左右拖拽拨动 8 枚 3D 流麻闪卡环轨 · 悬停倾斜流沙 · 点击下方三端自动定位</em>
            </div>
            <FxFolderNotes
              :focus-role="activeHoloRole.preset"
              @focus-change="onHoloRingFocus"
            />
          </div>

          <!-- 底部三端架构交互切换卡（点击同步切换右侧 #1-254 流麻闪卡主题） -->
          <div class="cin-tri-strip">
            <button
              v-for="(rc, rci) in HOLO_ROLE_CARDS"
              :key="rc.id"
              type="button"
              class="cts-col"
              :class="{ 'is-active': activeHoloRoleIdx === rci }"
              @click="activeHoloRoleIdx = rci"
            >
              <div class="cts-head">
                <span>{{ rc.roleTag }}</span>
                <em class="cts-chip">{{ activeHoloRoleIdx === rci ? '✦ 正在展示' : '切换闪卡' }}</em>
              </div>
              <p>{{ rc.desc }}</p>
            </button>
          </div>
        </div>
      </section>

      <!-- ═══ REEL 05 · 独立整屏：开放式双联画廊 × 单帧电影主幕寄语 ═══ -->
      <section id="voices" data-reel="5" class="cin-scene cin-scene--editorial reveal-pop" data-reveal>
        <span class="cin-bg-num" aria-hidden="true">05</span>
        <div class="cin-wrap cin-frame-col">
          <div class="cin-top-meta">
            <span class="cin-tag cin-tag--rose">REEL 05 / 07 · 留痕 · 时光手账与星河画廊</span>
            <span class="cin-coord">CHRONICLE #1-068 × QUICKSAND HOLO #1-254 × ARC GALLERY #1-226</span>
          </div>

          <div class="cin-head-row cin-head-row--tight">
            <div class="cin-head-left">
              <h3 class="cin-title">把时间算清楚，把成长留成星河</h3>
            </div>
            <p class="cin-aside">
              延续上方立体书的宣纸、青瓷、绛漆与鎏金装帧——左侧上下轻推翻阅烫金手账四卷，右侧左右拨动七幅水彩纸艺课堂拍立得，下方大银幕缓缓流转真实师家口碑。
            </p>
          </div>

          <div class="cin-museum-dual">
            <div class="cin-dual-pane cin-vitrine-pane">
              <div class="cin-pane-label cin-pane-label--row">
                <div>
                  <span>GILDED FOLIO · #1-068</span>
                  <h4>G课代表 · 四卷烫金大事记</h4>
                </div>
                <em class="cin-pane-seal">典藏装帧</em>
              </div>
              <FxPageFlipBook />
            </div>
            <div class="cin-dual-pane cin-vitrine-pane">
              <div class="cin-pane-label cin-pane-label--row">
                <div>
                  <span>WATERCOLOR ARC · #1-226</span>
                  <h4>水彩纸艺 · 学员课堂瞬间</h4>
                </div>
                <em class="cin-pane-seal">7幅手绘</em>
              </div>
              <FxPolaroidShuffle />
            </div>
          </div>

          <!-- 电影级单幅巨幕寄语舞台（自动轮播 + 手动点选切换） -->
          <div class="cin-quote-theater">
            <span class="cqt-mark" aria-hidden="true">“</span>
            <p class="cqt-text">{{ ORBIT_VOICES[activeQuoteIdx].quote }}</p>
            <div class="cqt-meta">
              <strong>{{ ORBIT_VOICES[activeQuoteIdx].author }}</strong>
              <span>{{ ORBIT_VOICES[activeQuoteIdx].city }} · {{ ORBIT_VOICES[activeQuoteIdx].stamp }}</span>
            </div>
            <div class="cqt-dots">
              <button
                v-for="(v, qi) in ORBIT_VOICES"
                :key="v.author"
                type="button"
                class="cqt-dot"
                :class="{ 'is-on': activeQuoteIdx === qi }"
                @click="selectQuote(qi)"
              >
                <span>0{{ qi + 1 }}</span>
                <small>{{ v.stamp }}</small>
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- ═══ REEL 06 · 独立整屏终章：齐平典藏扉页落款 × 黄铜轨道零漂移工牌 ═══ -->
      <section id="join" data-reel="6" class="cin-scene cin-scene--epilogue reveal-pop" data-reveal>
        <span class="cin-bg-num cin-bg-num--right" aria-hidden="true">06</span>
        <div class="cin-wrap cin-frame-col">
          <div class="cin-top-meta">
            <span class="cin-tag cin-tag--amber">REEL 06 / 07 · 终章 · 扉页落款与星光工牌</span>
            <span class="cin-coord">COLOPHON № 0168 · 0.00PX ZERO-DRIFT LANYARD ENGINE</span>
          </div>

          <div class="cin-epilogue-grid">
            <!-- 左：水平齐平的典藏宣纸落款席（已彻底修正倾斜与错位） -->
            <div class="cin-colophon">
              <div class="cin-col-head">
                <div>
                  <h3 class="cin-title">在扉页签下名字，启封手账</h3>
                  <p class="cin-col-sub">支持松烟墨 / 朱砂红 / 普鲁士蓝三色自动示范落款，随时可直接落笔亲签。</p>
                </div>
                <span class="msf-no">№ 0168</span>
              </div>

              <div class="msf-toolbar">
                <div class="msf-inks" role="radiogroup" aria-label="选择蘸水墨色">
                  <button
                    v-for="ink in INK_PALETTES"
                    :key="ink.id"
                    type="button"
                    class="msf-ink"
                    :class="{ 'is-on': activeInk === ink.id }"
                    :style="{ '--ink-c': ink.hex }"
                    @click="selectInk(ink.id)"
                  >
                    <i></i>
                    <span>{{ ink.label }}</span>
                  </button>
                </div>
                <button type="button" class="msf-demo" @click="toggleDemoSignature">
                  {{ demoSigned ? '↺ 清空重写' : '✎ 示范落款' }}
                </button>
              </div>

              <div class="msf-pad" :class="{ 'is-signed': signedDone || demoSigned }" :style="{ '--pen-color': activeInkHex }">
                <span class="msf-corner msf-corner--tl" aria-hidden="true"></span>
                <span class="msf-corner msf-corner--tr" aria-hidden="true"></span>
                <span class="msf-corner msf-corner--bl" aria-hidden="true"></span>
                <span class="msf-corner msf-corner--br" aria-hidden="true"></span>
                <span class="msf-wm" aria-hidden="true">G课代表 · 2026 典藏扉页</span>
                <span class="msf-baseline" aria-hidden="true"></span>
                <div class="msf-canvas-slot">
                  <FxSignaturePad
                    placeholder="在此水平基线处亲笔签下名字，或等待自动三色落款 ✎"
                    @signed="onManualSigned"
                    @cleared="onManualCleared"
                  />
                </div>
                <svg v-if="demoSigned" class="msf-calli" viewBox="0 0 360 110" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
                  <path
                    class="msf-calli-path"
                    d="M36 74 C52 34, 88 26, 84 54 C80 74, 56 82, 74 74 C102 64, 126 38, 144 36 C154 35, 146 64, 160 68 C176 72, 196 36, 212 44 C224 50, 210 74, 230 70 C250 66, 272 38, 296 46 C310 51, 304 68, 326 64"
                    fill="none"
                    :stroke="activeInkHex"
                    stroke-width="3.2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
                <div v-if="signedDone || demoSigned" class="msf-seal">
                  <span class="msf-shockwave" aria-hidden="true"></span>
                  <FxRubberStamp text="已入册" sub="2026" :size="96" :rotate="0" :play-on-view="true" />
                </div>
              </div>

              <div class="msf-stub" :class="{ 'is-ok': signedDone || demoSigned }">
                <span>{{ (signedDone || demoSigned) ? '✦ 专属藏书票已签发 · 三端同步权益开启' : '○ 落笔签字后自动加盖朱红「已入册」星光印章' }}</span>
                <strong>2026.12 · 典藏首印</strong>
              </div>

              <!-- 建筑细线三项启封礼遇 -->
              <div class="cin-col-perks">
                <div><span>01</span><strong>专属首印编号</strong></div>
                <div><span>02</span><strong>师家生三端同步</strong></div>
                <div><span>03</span><strong>1对1 教务顾问</strong></div>
              </div>
            </div>

            <!-- 右：无框悬浮黄铜轨道 × 零漂移物理工牌（直接悬垂在星夜聚光灯下） -->
            <div class="cin-pass-space">
              <div class="mpw-spot-cone" aria-hidden="true"></div>
              <div class="mpw-scan-beam" aria-hidden="true"></div>
              <div class="mpw-top-rail">
                <span class="mpw-rivet"></span>
                <span class="mpw-rail-lbl">✦ HONOR PASS · {{ activePass.code }}</span>
                <span class="mpw-rivet"></span>
              </div>

              <div class="mpw-stage">
                <FxLanyardBadge
                  :name="activePass.name"
                  :role="activePass.role"
                  :tag="activePass.tag"
                  :role-code="activePass.roleCode"
                  :enabled="introDone"
                  @grab="pausePassAuto(10000)"
                  @release="pausePassAuto(8000)"
                />
              </div>

              <div class="mpw-switcher">
                <span class="mpw-hint">自动轻甩翻面轮换 · 随时按住工牌全屏拖拽甩动显 PASS</span>
                <div class="mpw-tabs">
                  <button
                    v-for="(p, idx) in STUDIO_PASSES"
                    :key="p.code"
                    type="button"
                    class="mpw-tab"
                    :class="{ 'is-on': activePassIdx === idx }"
                    @click="selectPass(idx)"
                  >
                    <strong>{{ p.name }}</strong>
                    <small>{{ p.short }}</small>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ═══ REEL 07 · 独立整屏彩蛋终幕：2026 星夜圣诞许愿树 × 极简建筑页脚 ═══ -->
      <section id="xmas-finale" data-reel="7" class="cin-scene cin-scene--finale">
        <canvas ref="starfieldRef" class="mxb-stars" aria-hidden="true"></canvas>
        <div class="cin-finale-halo" aria-hidden="true"></div>

        <div class="cin-wrap cin-finale-col">
          <div class="cin-top-meta">
            <span class="mxb-tag">REEL 07 / 07 · 2026 WINTER SPECIAL · FINALE</span>
            <span class="cin-coord">WEBGL PARTICLE TREE · DUAL MODE · STARLIGHT HORIZON</span>
          </div>

          <div class="mxb-center">
            <div class="mxb-star-emblem" aria-hidden="true">✦</div>
            <h3>在手账之外，点亮一棵<span class="mw-gold"> 3D 粒子圣诞许愿树</span></h3>
            <p>完整保留双模式高帧率粒子圣诞树：星空驯鹿礼盒开场、金色 ⇄ 冰霜像素波切换、长按画布星云炸散重组，献给每一位用心教学与陪伴成长的人。</p>

            <div class="mxb-specs">
              <div><span>MODE 01</span><strong>星空驯鹿礼盒开场</strong></div>
              <div><span>MODE 02</span><strong>金色 ⇄ 冰霜像素波</strong></div>
              <div><span>MODE 03</span><strong>长按星云炸散重组</strong></div>
            </div>

            <div class="mxb-acts">
              <button type="button" class="mxb-gold" @click="openXmas">✦ 点亮圣诞许愿树</button>
              <button type="button" class="mxb-ghost" @click="startRewind">◂◂ 倒放回春晨魔法书</button>
            </div>
          </div>

          <!-- 极简建筑页脚（与彩蛋终幕合为一屏，收尾干脆利落） -->
          <footer class="mw-footer">
            <div class="mwf-top">
              <div class="mwf-brand">
                <div class="mwf-logo-row">
                  <img src="/brand/logo.png" alt="G课代表" class="mwf-logo" />
                  <strong>G课代表</strong>
                  <span class="mwf-ed">3D POP-UP EDITION</span>
                </div>
                <p>为课外教师、家长与学生打造的立体手账美学品牌——让排课有秩序，让消课有仪式，让每一次成长都被温柔记住。</p>
              </div>
              <div class="mwf-cols">
                <div class="mwf-col">
                  <h4>五座 3D 立体城</h4>
                  <button type="button" @click="goChapter(0)">01 春晨 · 樱谷纸艺村</button>
                  <button type="button" @click="goChapter(1)">02 夏午 · 蔚蓝海港城</button>
                  <button type="button" @click="goChapter(2)">03 秋暮 · 红枫水乡镇</button>
                  <button type="button" @click="goChapter(3)">04 冬夜 · 极光雪国城</button>
                  <button type="button" @click="goChapter(4)">05 未来 · 星环天空城</button>
                </div>
                <div class="mwf-col">
                  <h4>八幕独立整屏剧场</h4>
                  <button type="button" @click="goReel(0)">00 星穹天文台序幕</button>
                  <button type="button" @click="goReel(1)">01–04 物理交互展幕</button>
                  <button type="button" @click="goReel(5)">05 双联画廊与巨幕寄语</button>
                  <button type="button" @click="goReel(6)">06 扉页落款与零漂移工牌</button>
                </div>
              </div>
            </div>
            <div class="mwf-bottom">
              <div class="mwf-legal">
                <span>© 2026 格物致新信息技术工作室</span>
                <span class="mwf-sep" aria-hidden="true">|</span>
                <a
                  class="mwf-icp"
                  href="https://beian.miit.gov.cn/"
                  target="_blank"
                  rel="noopener noreferrer"
                >苏ICP备2026098847号</a>
              </div>
              <span>MOTION PHYSICS (MIT): #1-241 LORENZO CABRA · #1-143/#1-226 SADJJK · #1-035/#1-047 HANNAH · #1-068 SEOKWOOOO</span>
            </div>
          </footer>
        </div>
      </section>
    </div>
    <!-- 8. 底部 #1-238 精准弹簧灵动时空胶囊（已移除猛推按钮，全局默认自带弹性惯性猛推） -->
    <UiDynamicIslandNav
      :chapters="CHAPTERS"
      :active-index="activeIndex"
      :progress="globalProgress"
      :dock-corner="inCinemaReel"
      @go-chapter="goChapter"
      @rewind="startRewind"
      @open-xmas="openXmas"
    />

    <!-- 9. 100% 完整保留的 2026 圣诞限定粒子圣诞树 -->
    <ChristmasTreeModal ref="xmasRef" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, inject, onMounted, onBeforeUnmount, type Ref } from 'vue'
import { clamp, lerp, prefersReduced, safeDt, smoothstep } from '~/utils/fx'
import type { ChapterItem } from '~/components/ui/DynamicIslandNav.vue'

const CHAPTERS: ChapterItem[] = [
  { id: 'spring', idx: '01', title: '樱谷村', sub: '春晨风车', accent: '#e07b67' },
  { id: 'summer', idx: '02', title: '海港城', sub: '夏午灯塔', accent: '#36a2d9' },
  { id: 'autumn', idx: '03', title: '红枫镇', sub: '秋暮阁楼', accent: '#e87b2c' },
  { id: 'winter', idx: '04', title: '雪国城', sub: '冬夜极光', accent: '#62f2c8' },
  { id: 'city', idx: '05', title: '未来城', sub: '星环天空城', accent: '#64f0ff' },
  { id: 'craft', idx: '06', title: '体验馆', sub: '四大巧思', accent: '#c7452a' },
  { id: 'join', idx: '07', title: '落款页', sub: '签名开启', accent: '#7c5ce0' },
]

const ORBIT_VOICES = [
  {
    quote: '以前周日晚上核对课表和课时账单要忙到十一点，现在像翻一本漂亮的手账，家长收到朱印票根也更安心。',
    author: '音乐工作室 · 林老师',
    city: 'HANGZHOU',
    icon: '♪',
    stamp: '248节',
  },
  {
    quote: '每次上完阅读课，微信里就会弹出像电影票一样的电子存根，孩子自己都抢着收藏。',
    author: '三年级家长 · 陈妈妈',
    city: 'SHANGHAI',
    icon: '✎',
    stamp: '透明账',
  },
  {
    quote: '四维排课帮我们彻底告别教室撞课尴尬，新助教五分钟就能上手，整个机构气质都变高级了。',
    author: '少儿美育馆 · 周馆长',
    city: 'SHENZHEN',
    icon: '✦',
    stamp: '零撞课',
  },
  {
    quote: '最喜欢重力待办砖块，批完作业一块块清掉的瞬间太解压，再也不用在十几个微信群里翻记录了。',
    author: '围棋教室 · 沈老师',
    city: 'CHENGDU',
    icon: '●',
    stamp: '效率×2',
  },
  {
    quote: '外婆带娃去上课也能一眼看懂今日课表和教室号，三端同步真的把家校沟通成本降到了零。',
    author: '钢琴学员家长 · 李爸爸',
    city: 'BEIJING',
    icon: '♫',
    stamp: '三端通',
  },
  {
    quote: '连续课提醒都做得温温柔柔像手写便签，家长不但不反感，反而夸我们用心。',
    author: '书法工作室 · 顾老师',
    city: 'SUZHOU',
    icon: '墨',
    stamp: '+22%',
  },
]

const TIME_LABELS = [
  '06:30 · SPRING VILLAGE',
  '13:45 · SUMMER HARBOR',
  '17:50 · AUTUMN CANAL',
  '23:55 · WINTER AURORA',
  '2099 · ORBITAL FUTURE',
  'SKETCHBOOK · CRAFT LAB',
  'SKETCHBOOK · COLOPHON',
]

const theme = inject<Ref<'light' | 'night'>>('skTheme', ref('light'))
const toggleTheme = inject<() => void>('skToggleTheme', () => {})

const frameCanvasRef = ref<HTMLCanvasElement | null>(null)
const dioramaZoneRef = ref<HTMLElement | null>(null)
const rewHudRef = ref<HTMLElement | null>(null)
const telemetryRef = ref<HTMLElement | null>(null)
const orbitBandRef = ref<HTMLElement | null>(null)
const orbitCardEls: Array<HTMLElement | null> = []
function setOrbitCardRef(el: HTMLElement | null, idx: number) { orbitCardEls[idx] = el }
const starfieldRef = ref<HTMLCanvasElement | null>(null)
const magicWorldRef = ref<HTMLElement | null>(null)
const magicBgRef = ref<HTMLCanvasElement | null>(null)
let magicCtx: CanvasRenderingContext2D | null = null
let magicVisible = false
let magicIo: IntersectionObserver | null = null
const magicOrbs = Array.from({ length: 56 }, (_, i) => ({
  u: (i * 0.137 + 0.04) % 1,
  v: (i * 0.219 + 0.07) % 1,
  r: 1.2 + (i % 4) * 1.15,
  spY: 0.007 + (i % 5) * 0.0035,
  sway: 16 + (i % 4) * 10,
  ph: i * 1.31,
  hue: i % 4 === 0 ? 'gold' : i % 4 === 1 ? 'cyan' : i % 4 === 2 ? 'rose' : 'emerald',
}))

interface CursorSpark {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  life: number
  maxLife: number
  color: string
}
const cursorSparks: CursorSpark[] = []
let magicMouseX = -999
let magicMouseY = -999
let lastSparkTs = 0
let shootStar = { x: -200, y: 80, vx: 680, vy: 210, life: 99, maxLife: 1.1 }
let nextShootAt = 2.4

function onMagicWorldMove(e: PointerEvent) {
  magicMouseX = e.clientX
  magicMouseY = e.clientY
  const now = performance.now()
  if (now - lastSparkTs < 24 || reduced) return
  lastSparkTs = now
  const palette = ['#ffe28a', '#78f5d2', '#82d4ff', '#ff9ec4']
  for (let i = 0; i < 2; i++) {
    cursorSparks.push({
      x: e.clientX + (Math.random() - 0.5) * 10,
      y: e.clientY + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 44,
      vy: -18 - Math.random() * 38,
      r: 1.5 + Math.random() * 2.2,
      life: 0,
      maxLife: 0.55 + Math.random() * 0.4,
      color: palette[(cursorSparks.length + i) % palette.length],
    })
  }
  if (cursorSparks.length > 64) cursorSparks.splice(0, cursorSparks.length - 64)
}

function onStageGlowMove(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement | null
  if (!el) return
  const r = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(1)}px`)
  el.style.setProperty('--my', `${(e.clientY - r.top).toFixed(1)}px`)
}

function onHoloTiltMove(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement | null
  if (!el) return
  const r = el.getBoundingClientRect()
  const px = (e.clientX - r.left) / Math.max(1, r.width)
  const py = (e.clientY - r.top) / Math.max(1, r.height)
  const ry = (px - 0.5) * 14
  const rx = (0.5 - py) * 14
  el.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(1)}px`)
  el.style.setProperty('--my', `${(e.clientY - r.top).toFixed(1)}px`)
  el.style.setProperty('--rx', `${rx.toFixed(2)}deg`)
  el.style.setProperty('--ry', `${ry.toFixed(2)}deg`)
  el.style.setProperty('--holo-pos', `${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%`)
}

function onHoloTiltLeave(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement | null
  if (!el) return
  el.style.setProperty('--rx', '0deg')
  el.style.setProperty('--ry', '0deg')
}

const MAGIC_BG_SCALE = 0.65
let magicOrbSprites: Record<string, HTMLCanvasElement> | null = null
let magicBandGrads: CanvasGradient[] = []
const magicPtsX = new Float32Array(magicOrbs.length)
const magicPtsY = new Float32Array(magicOrbs.length)

function getMagicOrbSprites(): Record<string, HTMLCanvasElement> {
  if (magicOrbSprites) return magicOrbSprites
  const specs: Record<string, string> = {
    gold: 'rgba(255, 220, 130, 1)',
    cyan: 'rgba(128, 224, 255, 1)',
    rose: 'rgba(255, 148, 186, 1)',
    mint: 'rgba(104, 244, 204, 1)',
  }
  const map: Record<string, HTMLCanvasElement> = {}
  for (const key in specs) {
    const c = document.createElement('canvas')
    c.width = 32
    c.height = 32
    const gctx = c.getContext('2d')!
    const rg = gctx.createRadialGradient(16, 16, 1, 16, 16, 16)
    rg.addColorStop(0, specs[key])
    rg.addColorStop(1, 'rgba(0,0,0,0)')
    gctx.fillStyle = rg
    gctx.fillRect(0, 0, 32, 32)
    map[key] = c
  }
  magicOrbSprites = map
  return map
}

function rebuildMagicBandGrads() {
  if (!magicCtx) return
  const h = vh
  const bandSpecs = [
    { y: h * 0.22, c: 'rgba(255, 198, 92, 0.09)' },
    { y: h * 0.54, c: 'rgba(98, 242, 200, 0.085)' },
    { y: h * 0.80, c: 'rgba(232, 110, 174, 0.08)' },
  ]
  magicBandGrads = bandSpecs.map((b) => {
    const g = magicCtx!.createLinearGradient(0, b.y - 95, 0, b.y + 190)
    g.addColorStop(0, b.c)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    return g
  })
}

function drawMagicBackdrop(tSec: number) {
  if (!magicCtx || !magicBgRef.value) return
  const w = vw
  const h = vh
  const k = magicCtx
  k.setTransform(MAGIC_BG_SCALE, 0, 0, MAGIC_BG_SCALE, 0, 0)
  k.clearRect(0, 0, w, h)

  // 1. 流动极光流光带（缓存渐变 + 零每帧重复创建）
  if (magicBandGrads.length !== 3) rebuildMagicBandGrads()
  const bands = [
    { y: h * 0.22, amp: 58, freq: 0.0022, spd: 0.36 },
    { y: h * 0.54, amp: 70, freq: 0.0018, spd: -0.28 },
    { y: h * 0.80, amp: 52, freq: 0.0026, spd: 0.24 },
  ]
  for (let bi = 0; bi < bands.length; bi++) {
    const b = bands[bi]
    k.beginPath()
    k.moveTo(0, h)
    for (let x = 0; x <= w; x += 72) {
      const y = b.y + Math.sin(x * b.freq + tSec * b.spd) * b.amp + Math.cos(x * b.freq * 0.5 - tSec * 0.2) * 24
      k.lineTo(x, y)
    }
    k.lineTo(w, h)
    k.closePath()
    k.fillStyle = magicBandGrads[bi]
    k.fill()
  }

  // 2. 56 颗漂浮萤火星尘光点（预烘焙离屏光晕贴图，零每帧 createRadialGradient）
  const sprites = getMagicOrbSprites()
  for (let i = 0; i < magicOrbs.length; i++) {
    const o = magicOrbs[i]
    const x = o.u * w + Math.sin(tSec * 0.65 + o.ph) * o.sway
    const y = ((o.v - tSec * o.spY + 100) % 1) * h
    magicPtsX[i] = x
    magicPtsY[i] = y
    const a = 0.24 + 0.68 * (0.5 + 0.5 * Math.sin(tSec * 1.9 + o.ph))
    const rad = o.r * 3.9
    const sp = sprites[o.hue] || sprites.mint
    k.globalAlpha = a
    k.drawImage(sp, x - rad, y - rad, rad * 2, rad * 2)
  }
  k.globalAlpha = 1

  // 柔和星座连线（鼠标附近星点自动连成星图）
  if (magicMouseX > 0 && magicMouseY > 0) {
    k.lineWidth = 0.9
    for (let i = 0; i < magicOrbs.length; i++) {
      const dx = magicPtsX[i] - magicMouseX
      const dy = magicPtsY[i] - magicMouseY
      const dSq = dx * dx + dy * dy
      if (dSq < 30625) {
        const d = Math.sqrt(dSq)
        const a = (1 - d / 175) * 0.34
        k.strokeStyle = `rgba(255, 218, 126, ${a.toFixed(3)})`
        k.beginPath()
        k.moveTo(magicPtsX[i], magicPtsY[i])
        k.lineTo(magicMouseX, magicMouseY)
        k.stroke()
      }
    }
  }

  // 3. 定时划过的金色流星
  if (tSec > nextShootAt) {
    nextShootAt = tSec + 4.8 + (tSec % 3.2)
    shootStar = {
      x: w * (0.1 + (tSec * 0.17 % 0.55)),
      y: h * (0.06 + (tSec * 0.13 % 0.25)),
      vx: 720,
      vy: 230,
      life: 0,
      maxLife: 0.95,
    }
  }
  if (shootStar.life < shootStar.maxLife) {
    shootStar.life += 0.016
    const sx = shootStar.x + shootStar.vx * shootStar.life
    const sy = shootStar.y + shootStar.vy * shootStar.life
    const p = 1 - shootStar.life / shootStar.maxLife
    const grad = k.createLinearGradient(sx, sy, sx - 120, sy - 38)
    grad.addColorStop(0, `rgba(255, 244, 198, ${(p * 0.95).toFixed(2)})`)
    grad.addColorStop(0.4, `rgba(255, 206, 98, ${(p * 0.45).toFixed(2)})`)
    grad.addColorStop(1, 'rgba(255, 206, 98, 0)')
    k.strokeStyle = grad
    k.lineWidth = 2.2
    k.lineCap = 'round'
    k.beginPath()
    k.moveTo(sx, sy)
    k.lineTo(sx - 120, sy - 38)
    k.stroke()
  }

  // 4. 鼠标魔法星尘尾迹（双层柔光圆替代每粒子 shadowBlur + save/restore）
  for (let i = cursorSparks.length - 1; i >= 0; i--) {
    const sp = cursorSparks[i]
    sp.life += 0.016
    if (sp.life >= sp.maxLife) {
      cursorSparks.splice(i, 1)
      continue
    }
    sp.x += sp.vx * 0.016
    sp.y += sp.vy * 0.016
    const a = 1 - sp.life / sp.maxLife
    const coreR = sp.r * a + 0.4
    k.fillStyle = sp.color
    k.globalAlpha = a * 0.22
    k.beginPath()
    k.arc(sp.x, sp.y, coreR * 2.6, 0, Math.PI * 2)
    k.fill()
    k.globalAlpha = a * 0.85
    k.beginPath()
    k.arc(sp.x, sp.y, coreR, 0, Math.PI * 2)
    k.fill()
  }
  k.globalAlpha = 1
}

const xmasRef = ref<{ open: () => void; close: () => void } | null>(null)

const bookOpened = ref(false)
const introDone = ref(false)
const heroCaptionReady = ref(false)

const smoothPhase = ref(0)
const exitProgress = ref(0)
const globalProgress = ref(0)
const activeIndex = ref(0)
const mouseX = ref(0)
const mouseY = ref(0)
const xmasOpen = ref(false)
const dofEnabled = ref(true)
const signedDone = ref(false)
const demoSigned = ref(false)
const manualSigned = ref(false)

const INK_PALETTES = [
  { id: 'pine', label: '松烟墨', hex: '#2b241d' },
  { id: 'cinnabar', label: '朱砂红', hex: '#b8321e' },
  { id: 'prussian', label: '普鲁士蓝', hex: '#2a4c7d' },
] as const
const activeInk = ref<'pine' | 'cinnabar' | 'prussian'>('pine')
const activeInkHex = computed(() => INK_PALETTES.find((i) => i.id === activeInk.value)?.hex || '#2b241d')

let joinVisible = false
let joinIo: IntersectionObserver | null = null
let sigAutoTimer: ReturnType<typeof setTimeout> | null = null
let passAutoTimer: ReturnType<typeof setInterval> | null = null
let passAutoPauseUntil = 0
let sigInkCursor = 0

function pausePassAuto(ms = 9000) {
  passAutoPauseUntil = performance.now() + ms
}

function selectPass(idx: number) {
  activePassIdx.value = idx
  pausePassAuto(10000)
}

function selectInk(id: 'pine' | 'cinnabar' | 'prussian') {
  activeInk.value = id
  if (!manualSigned.value) {
    demoSigned.value = false
    requestAnimationFrame(() => {
      demoSigned.value = true
    })
  }
}

function onManualSigned() {
  manualSigned.value = true
  signedDone.value = true
  demoSigned.value = false
  if (sigAutoTimer) {
    clearTimeout(sigAutoTimer)
    sigAutoTimer = null
  }
}

function onManualCleared() {
  manualSigned.value = false
  signedDone.value = false
  demoSigned.value = false
  scheduleAutoSignature(2600)
}

function toggleDemoSignature() {
  manualSigned.value = false
  demoSigned.value = !demoSigned.value
  if (!demoSigned.value) {
    signedDone.value = false
    scheduleAutoSignature(3200)
  } else {
    scheduleAutoSignature(4400)
  }
}

function scheduleAutoSignature(delayMs: number) {
  if (sigAutoTimer) clearTimeout(sigAutoTimer)
  if (reduced) return
  sigAutoTimer = setTimeout(() => {
    if (!joinVisible || manualSigned.value) return
    if (demoSigned.value) {
      demoSigned.value = false
      scheduleAutoSignature(1150)
    } else {
      sigInkCursor = (sigInkCursor + 1) % INK_PALETTES.length
      activeInk.value = INK_PALETTES[sigInkCursor].id
      demoSigned.value = true
      scheduleAutoSignature(4000)
    }
  }, delayMs)
}

const STUDIO_PASSES = [
  { name: '林知夏', short: '钢琴主讲', role: '钢琴 · 主讲教师', tag: 'G课代表 · 荣誉工作证', roleCode: 'TEACHER', code: 'G-0427' },
  { name: '周清远', short: '美育馆长', role: '少儿美育 · 教务主理', tag: 'G课代表 · 机构主理证', roleCode: 'ADMIN', code: 'G-0108' },
  { name: '陈思语', short: '家长代表', role: '三年级 · 成长见证人', tag: 'G课代表 · 家校星卡', roleCode: 'PARENT', code: 'G-0892' },
]
const CINEMA_REELS = [
  { id: 'craft', code: '00', label: '星穹天文台序幕' },
  { id: 'scene-01', code: '01', label: '日夜星穹排课仪' },
  { id: 'scene-02', code: '02', label: '影院级朱印撕票' },
  { id: 'scene-03', code: '03', label: '极光充能销项台' },
  { id: 'scene-04', code: '04', label: '全息星海3D魔阵' },
  { id: 'voices', code: '05', label: '双联画廊与巨幕寄语' },
  { id: 'join', code: '06', label: '扉页落款与零漂移工牌' },
  { id: 'xmas-finale', code: '07', label: '圣诞许愿树与终幕' },
] as const
const activeReelIdx = ref(0)
const inCinemaReel = ref(false)
let reelTops: number[] = []
let reelLockUntil = 0

function measureReels() {
  const sy = window.scrollY
  reelTops = CINEMA_REELS.map((r) => {
    const el = document.getElementById(r.id)
    return el ? Math.round(el.getBoundingClientRect().top + sy) : 0
  })
}

function goReel(idx: number) {
  rewActive = false
  heroCaptionReady.value = true
  if (reelTops.length !== CINEMA_REELS.length) measureReels()
  const clamped = clamp(idx, 0, CINEMA_REELS.length - 1)
  const destY = clamp(reelTops[clamped] ?? 0, 0, cachedTotalMax)
  activeReelIdx.value = clamped
  reelLockUntil = performance.now() + 420
  if (reduced) {
    syncScrollEngineTo(destY)
    window.scrollTo({ top: destY, behavior: 'auto' })
  } else {
    curScrollY = window.scrollY
    targetScrollY = destY
    smoothScrollActive = true
  }
}

function stepReel(delta: number) {
  if (activeReelIdx.value === 0 && delta < 0) {
    if (reelTops.length !== CINEMA_REELS.length) measureReels()
    const firstTop = reelTops[0] || cachedZoneH
    const destY = Math.max(0, firstTop - vh * 0.68)
    reelLockUntil = performance.now() + 380
    curScrollY = window.scrollY
    targetScrollY = destY
    smoothScrollActive = true
    return
  }
  goReel(activeReelIdx.value + delta)
}

const activeQuoteIdx = ref(0)
let quoteAutoTimer: ReturnType<typeof setInterval> | null = null
let quotePauseUntil = 0
function selectQuote(i: number) {
  activeQuoteIdx.value = i
  quotePauseUntil = performance.now() + 9000
}

const activePassIdx = ref(0)
const activePass = computed(() => STUDIO_PASSES[activePassIdx.value] || STUDIO_PASSES[0])

const HOLO_ROLE_CARDS = [
  {
    id: 'teacher',
    preset: 'teacher' as const,
    roleTag: 'TEACHER · 教师端',
    title: '星穹主理 · 教师端',
    subtitle: 'TEACHER EDITION',
    code: 'T-0168',
    badge: '教师端 · 流麻闪卡 #1-254',
    desc: '日夜星盘课表 · 语音图文点评 · 扫码一键点名 · 课时绩效月报',
  },
  {
    id: 'parent',
    preset: 'parent' as const,
    roleTag: 'PARENT · 家长端',
    title: '成长守护 · 家长端',
    subtitle: 'PARENT EDITION',
    code: 'P-0427',
    badge: '家长端 · 流麻闪卡 #1-254',
    desc: '微信实时消课 · 电子朱印票根 · 成长手账相册 · 一键请假调课',
  },
  {
    id: 'principal',
    preset: 'principal' as const,
    roleTag: 'PRINCIPAL · 教务端',
    title: '全域领航 · 教务端',
    subtitle: 'PRINCIPAL EDITION',
    code: 'M-2026',
    badge: '教务端 · 流麻闪卡 #1-254',
    desc: '多校区防撞排课 · 营收课消透视 · 续费健康预警 · 细粒度权限隔离',
  },
] as const
const activeHoloRoleIdx = ref(0)
const activeHoloRole = computed(() => HOLO_ROLE_CARDS[activeHoloRoleIdx.value] || HOLO_ROLE_CARDS[0])
function onHoloRingFocus(roleKey: 'teacher' | 'parent' | 'principal') {
  const idx = HOLO_ROLE_CARDS.findIndex((c) => c.preset === roleKey)
  if (idx !== -1 && idx !== activeHoloRoleIdx.value) activeHoloRoleIdx.value = idx
}
const activeVoiceCard = computed(() => {
  const v = ORBIT_VOICES[activeQuoteIdx.value] || ORBIT_VOICES[0]
  return {
    title: `${v.city} · ${v.stamp}`,
    subtitle: 'SAR QUICKSAND',
    code: `NO.0${activeQuoteIdx.value + 1}68`,
    badge: `流麻闪卡 #1-254 · ${v.author}`,
  }
})

const odoSpeed = ref(3)
const odoTickets = ref(12860)
const odoRate = ref(99)
let odoTriggered = false

const displayPhase = computed(() => smoothPhase.value)
const isNightSky = computed(() => displayPhase.value > 2.25 || theme.value === 'night')
const timeBadge = computed(() => TIME_LABELS[activeIndex.value] || TIME_LABELS[0])

let orbitAngleVal = 0
let orbitAutoClock = 0
const orbitHover = ref(false)
const orbitFocusIdx = ref(0)
let orbitTarget = 0
let orbitDrag = false
let orbitDragX = 0
let orbitDragBase = 0
let orbitVisible = false
let starfieldVisible = false
let orbitIo: IntersectionObserver | null = null
let starIo: IntersectionObserver | null = null

function applyOrbitTransforms() {
  const n = ORBIT_VOICES.length
  const radiusX = Math.min(410, vw * 0.34)
  const radiusZ = 210
  for (let idx = 0; idx < n; idx++) {
    const el = orbitCardEls[idx]
    if (!el) continue
    const theta = (idx / n) * Math.PI * 2 + orbitAngleVal
    const x = Math.sin(theta) * radiusX
    const depth = (Math.cos(theta) + 1) * 0.5
    const rotY = Math.sin(theta) * -36
    const rotZ = Math.sin(theta) * 4.5
    const scale = 0.7 + depth * 0.35
    const op = 0.14 + Math.pow(depth, 1.45) * 0.86
    const y = (1 - depth) * 34 - Math.pow(depth, 3) * 10
    el.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px), 0) rotateY(${rotY.toFixed(1)}deg) rotateZ(${rotZ.toFixed(1)}deg) scale(${scale.toFixed(3)})`
    el.style.opacity = op.toFixed(3)
    const zi = String(Math.round(10 + depth * 40))
    if (el.dataset.zi !== zi) {
      el.dataset.zi = zi
      el.style.zIndex = zi
    }
  }
  const step = (Math.PI * 2) / n
  const raw = Math.round(-orbitAngleVal / step)
  const focus = ((raw % n) + n) % n
  if (focus !== orbitFocusIdx.value) orbitFocusIdx.value = focus
}

let phasePos = 0
let phaseVel = 0
let exitPos = 0
let exitVel = 0
let scrollKick = 0
let smoothScrollActive = false
let curScrollY = 0
let targetScrollY = 0
let scrollVelY = 0

let raf = 0
let lastNow = 0
let reduced = false
let tmx = 0
let tmy = 0
let fctx: CanvasRenderingContext2D | null = null
let vw = 1440
let vh = 900
let cachedZoneH = 4500
let cachedTotalMax = 8000
let cachedJoinTop = 7000
let lastDrawnProg = -1

let pulseTimer: ReturnType<typeof setInterval> | null = null
let heroTimer: ReturnType<typeof setTimeout> | null = null
let revealIo: IntersectionObserver | null = null
let telemetryIo: IntersectionObserver | null = null

// 2026 圣诞穹顶实时星河粒子
let starCtx: CanvasRenderingContext2D | null = null
const stars: Array<{ x: number; y: number; r: number; s: number; ph: number; gold: boolean }> = []
for (let i = 0; i < 64; i++) {
  stars.push({
    x: (i * 19.37) % 100,
    y: (i * 37.91) % 100,
    r: 0.9 + (i % 4) * 0.55,
    s: 0.7 + (i % 5) * 0.35,
    ph: i * 1.13,
    gold: i % 3 === 0,
  })
}

// 35mm 连续包络高速倒放回春晨
let rewActive = false
let rewEnv = 0
let rewStartY = 0
let rewT = 0
const REW_DUR = 1.65
const easeRewind = (t: number) => {
  const q = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
  const c = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
  return lerp(q, c, 0.42)
}

function onBookOpen() {
  bookOpened.value = true
}

function onIntroDone() {
  bookOpened.value = true
  introDone.value = true
  phasePos = 0
  phaseVel = 0
  smoothPhase.value = 0
  if (heroTimer) clearTimeout(heroTimer)
  heroTimer = setTimeout(() => {
    heroCaptionReady.value = true
  }, 360)
}

function measure() {
  vw = window.innerWidth
  vh = window.innerHeight
  cachedZoneH = dioramaZoneRef.value?.offsetHeight || vh * 5
  cachedTotalMax = Math.max(1, document.documentElement.scrollHeight - vh)
  const joinEl = document.getElementById('join')
  cachedJoinTop = joinEl ? joinEl.getBoundingClientRect().top + window.scrollY : cachedTotalMax * 0.8
  measureReels()
  const fc = frameCanvasRef.value
  if (fc) {
    fc.width = Math.round(vw)
    fc.height = Math.round(vh)
    fctx = fc.getContext('2d')
    lastDrawnProg = -1
  }
  const sc = starfieldRef.value
  if (sc && sc.parentElement) {
    sc.width = sc.parentElement.clientWidth || 900
    sc.height = sc.parentElement.clientHeight || 220
    starCtx = sc.getContext('2d')
  }
  const mc = magicBgRef.value
  if (mc) {
    mc.width = Math.max(1, Math.round(vw * MAGIC_BG_SCALE))
    mc.height = Math.max(1, Math.round(vh * MAGIC_BG_SCALE))
    magicCtx = mc.getContext('2d')
    rebuildMagicBandGrads()
  }
}

function drawFrameBorder(prog: number, accentHex: string) {
  if (!fctx) return
  if (Math.abs(prog - lastDrawnProg) < 0.0005 && rewEnv < 0.01) return
  lastDrawnProg = prog
  const k = fctx
  k.clearRect(0, 0, vw, vh)
  const m = 6
  const W = vw - m * 2
  const Hh = vh - m * 2
  const perim = (W + Hh) * 2
  const len = perim * clamp(prog, 0, 1)

  k.strokeStyle = isNightSky.value && exitProgress.value < 0.5 ? 'rgba(255,248,230,0.08)' : 'rgba(58,52,44,0.08)'
  k.lineWidth = 1
  k.strokeRect(m, m, W, Hh)
  if (len <= 1) return

  k.strokeStyle = rewEnv > 0.08 ? '#ffc450' : accentHex
  k.lineWidth = rewEnv > 0.08 ? 2.6 : 2
  k.lineCap = 'round'
  k.beginPath()
  let rem = len
  k.moveTo(m, m)
  const s1 = Math.min(rem, W); k.lineTo(m + s1, m); rem -= s1
  if (rem > 0) { const s2 = Math.min(rem, Hh); k.lineTo(m + W, m + s2); rem -= s2 }
  if (rem > 0) { const s3 = Math.min(rem, W); k.lineTo(m + W - s3, m + Hh); rem -= s3 }
  if (rem > 0) { const s4 = Math.min(rem, Hh); k.lineTo(m, m + Hh - s4) }
  k.stroke()
}

function drawStarfield(tSec: number) {
  if (!starCtx || !starfieldRef.value) return
  const w = starfieldRef.value.width
  const h = starfieldRef.value.height
  starCtx.clearRect(0, 0, w, h)
  for (let i = 0; i < stars.length; i++) {
    const st = stars[i]
    const x = ((st.x + tSec * st.s * 0.45) % 100) * 0.01 * w
    const y = st.y * 0.01 * h
    const a = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(tSec * (1.2 + st.s) + st.ph))
    starCtx.fillStyle = st.gold ? `rgba(255, 208, 108, ${a.toFixed(2)})` : `rgba(232, 240, 255, ${(a * 0.8).toFixed(2)})`
    starCtx.beginPath()
    starCtx.arc(x, y, st.r, 0, Math.PI * 2)
    starCtx.fill()
  }
}

function syncScrollEngineTo(y: number) {
  smoothScrollActive = false
  curScrollY = y
  targetScrollY = y
  scrollVelY = 0
}

function scrollToId(id: string) {
  const reelIdx = CINEMA_REELS.findIndex((r) => r.id === id)
  if (reelIdx !== -1) {
    goReel(reelIdx)
    return
  }
  rewActive = false
  heroCaptionReady.value = true
  const el = document.getElementById(id)
  if (!el) return
  const destY = el.getBoundingClientRect().top + window.scrollY
  if (reduced) {
    syncScrollEngineTo(destY)
    window.scrollTo({ top: destY, behavior: 'auto' })
  } else {
    curScrollY = window.scrollY
    targetScrollY = clamp(destY, 0, Math.max(1, document.documentElement.scrollHeight - vh))
    smoothScrollActive = true
  }
}

function goChapter(idx: number) {
  rewActive = false
  heroCaptionReady.value = true
  if (idx === 5) { scrollToId('craft'); return }
  if (idx === 6) { scrollToId('join'); return }
  const clamped = clamp(idx, 0, 4)
  const zoneH = dioramaZoneRef.value?.offsetHeight || window.innerHeight * 5
  const span = Math.max(1, zoneH - window.innerHeight)
  const destY = (clamped / 4) * span
  phaseVel += (clamped > phasePos ? 1 : -1) * 1.15
  if (reduced) {
    syncScrollEngineTo(destY)
    window.scrollTo({ top: destY, behavior: 'auto' })
  } else {
    curScrollY = window.scrollY
    targetScrollY = destY
    smoothScrollActive = true
  }
}

function startRewind() {
  if (rewActive) return
  syncScrollEngineTo(window.scrollY)
  if (window.scrollY < 30) {
    goChapter(0)
    return
  }
  rewStartY = window.scrollY
  rewT = 0
  rewActive = true
}

function openXmas() {
  xmasOpen.value = true
  xmasRef.value?.open()
}

function onPointerMove(e: PointerEvent) {
  tmx = clamp((e.clientX / Math.max(1, vw)) * 2 - 1, -1, 1)
  tmy = clamp((e.clientY / Math.max(1, vh)) * 2 - 1, -1, 1)
}

/** 五座 3D 城保持原生 120Hz 丝滑滚动 + 猛推惯性；进入下半场八幕独立剧场后自动切换为整屏电影定格吸附 */
function onWheel(e: WheelEvent) {
  if (reduced || !introDone.value || xmasOpen.value || rewActive) return
  const raw = e.deltaMode === 1 ? e.deltaY * 34 : e.deltaMode === 2 ? e.deltaY * vh : e.deltaY
  const canSnap = vw >= 960 && vh >= 660 && reelTops.length === CINEMA_REELS.length
  const sy = window.scrollY
  const firstTop = reelTops[0] || cachedZoneH

  // 1) 从第五座城边缘向下滑入第一页（序幕）时平滑吸附定格
  if (canSnap && sy >= firstTop - vh * 0.44 && sy < firstTop - 8 && raw > 14) {
    e.preventDefault()
    if (performance.now() >= reelLockUntil) goReel(0)
    return
  }

  // 2) 已处于下半场八幕整屏剧场内：滚轮一次定格一页
  if (canSnap && sy >= firstTop - 16) {
    // 找距离当前视口最近的一幕
    let curIdx = 0
    let bestD = Infinity
    for (let i = 0; i < reelTops.length; i++) {
      const d = Math.abs(sy - reelTops[i])
      if (d < bestD) { bestD = d; curIdx = i }
    }
    // 在序幕（Reel 00）向上滚动时平滑退出回到第五座 3D 城，绝不卡死
    if (curIdx === 0 && raw < -14 && sy <= firstTop + 44) {
      e.preventDefault()
      if (performance.now() >= reelLockUntil) stepReel(-1)
      return
    }
    if (Math.abs(raw) > 6) {
      e.preventDefault()
      const now = performance.now()
      if (now < reelLockUntil) return
      const dir = raw > 0 ? 1 : -1
      const nextIdx = clamp(curIdx + dir, 0, CINEMA_REELS.length - 1)
      if (nextIdx !== curIdx) {
        goReel(nextIdx)
      } else if (Math.abs(sy - reelTops[curIdx]) > 6) {
        goReel(curIdx)
      }
      return
    }
  }

  // 3) 上半场五座 3D 城：原生滚动 + 弹性猛推冲量
  if (smoothScrollActive) smoothScrollActive = false
  if (exitPos >= 0.99) return
  const impulse = clamp(raw / 260, -1.2, 1.2)
  scrollKick = clamp(scrollKick + impulse * 0.22, -1.35, 1.35)
}

function onKeyDown(e: KeyboardEvent) {
  if (xmasOpen.value) return
  const tag = (e.target as HTMLElement | null)?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement | null)?.isContentEditable) return
  if (e.key >= '1' && e.key <= '5') {
    goChapter(Number(e.key) - 1)
    return
  }
  if (inCinemaReel.value && vw >= 960 && vh >= 660) {
    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault()
      stepReel(1)
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault()
      stepReel(-1)
    }
  }
}

function frame(now: number) {
  raf = requestAnimationFrame(frame)
  if (xmasOpen.value) return
  if (!lastNow) lastNow = now - 16.67
  const dt = safeDt(now, lastNow)
  lastNow = now

  if (rewActive) {
    rewT += dt
    const rp = clamp(rewT / REW_DUR, 0, 1)
    const nextY = rewStartY * (1 - easeRewind(rp))
    window.scrollTo({ top: nextY, behavior: 'instant' as ScrollBehavior })
    const targetEnv = smoothstep(0, 0.14, rp) * (1 - smoothstep(0.62, 1, rp))
    rewEnv = lerp(rewEnv, targetEnv, Math.min(1, dt * 16))
    if (rp >= 1) {
      rewActive = false
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
      phasePos = 0; phaseVel = 0; exitPos = 0; exitVel = 0; scrollKick = 0
      smoothPhase.value = 0; exitProgress.value = 0; globalProgress.value = 0; activeIndex.value = 0
    }
  } else if (rewEnv > 0.001) {
    rewEnv *= Math.pow(0.002, dt)
    if (rewEnv <= 0.002) {
      rewEnv = 0
      if (rewHudRef.value) rewHudRef.value.style.opacity = '0'
    }
  }

  if (rewEnv > 0.001 && rewHudRef.value) {
    rewHudRef.value.style.opacity = clamp(rewEnv * 1.5, 0, 1).toFixed(3)
    rewHudRef.value.style.transform = `translate(-50%, -50%) scale(${(0.92 + 0.08 * rewEnv).toFixed(3)})`
  }

  // 1. 全站「猛推」惯性平滑滚动积分（全页面生效，含 3D 魔法书与下方全部品牌展区）
  if (smoothScrollActive && !rewActive && !reduced) {
    const maxScroll = cachedTotalMax
    targetScrollY = clamp(targetScrollY, 0, maxScroll)
    const diff = targetScrollY - curScrollY
    // 二阶欠阻尼惯性推进：起步凌厉、中段丝滑、刹停带细腻回稳
    const prevY = curScrollY
    curScrollY += diff * (1 - Math.exp(-13.2 * dt))
    scrollVelY = (curScrollY - prevY) / Math.max(0.008, dt)
    if (Math.abs(diff) < 0.8) {
      curScrollY = targetScrollY
      scrollVelY = 0
      smoothScrollActive = false
    }
    window.scrollTo(0, curScrollY)
  } else {
    curScrollY = window.scrollY
    targetScrollY = curScrollY
    scrollVelY *= Math.pow(0.02, dt)
  }

  // 2. 3D 弧形景深立体轮播（改为按需离散步进 + 纯 GPU 过渡，静止滚动时零 60fps DOM 写入！）
  if (!reduced && orbitVisible) {
    if (!orbitHover.value && !orbitDrag) {
      orbitAutoClock += dt
      if (orbitAutoClock >= 4.4) {
        orbitAutoClock = 0
        orbitTarget -= (Math.PI * 2) / ORBIT_VOICES.length
      }
    } else {
      orbitAutoClock = 0
    }
    const orbDiff = orbitTarget - orbitAngleVal
    if (Math.abs(orbDiff) > 0.002) {
      orbitAngleVal += orbDiff * Math.min(1, dt * 9.5)
      if (Math.abs(orbitTarget - orbitAngleVal) <= 0.002) orbitAngleVal = orbitTarget
      applyOrbitTransforms()
    }
  }

  const sy = window.scrollY
  if (introDone.value && !heroCaptionReady.value && sy > 36) {
    heroCaptionReady.value = true
  }
  const zoneH = cachedZoneH
  const dioramaSpan = Math.max(1, zoneH - vh)
  const targetPhase = clamp((sy / dioramaSpan) * 4, 0, 4)
  const targetExit = clamp((sy - dioramaSpan) / Math.max(1, vh * 0.72), 0, 1)

  // 全局默认弹性惯性「猛推」欠阻尼弹簧积分（进入下半场后自动休眠，零冗余计算）
  if (rewActive || reduced) {
    phasePos = targetPhase; phaseVel = 0
    exitPos = targetExit; exitVel = 0
    scrollKick = 0
  } else if (targetExit >= 1 && exitPos >= 0.999 && Math.abs(phasePos - 4) < 0.001 && Math.abs(scrollKick) < 0.002) {
    phasePos = 4; phaseVel = 0
    exitPos = 1; exitVel = 0
    scrollKick = 0
  } else {
    const k = 52
    const c = 13.8
    phaseVel += ((targetPhase - phasePos) * k - phaseVel * c + scrollKick * 3.8) * dt
    phasePos = clamp(phasePos + phaseVel * dt, 0, 4)

    exitVel += ((targetExit - exitPos) * k - exitVel * c + scrollKick * 0.85) * dt
    exitPos = clamp(exitPos + exitVel * dt, 0, 1)

    scrollKick *= Math.pow(0.018, dt)
    if (Math.abs(scrollKick) < 0.002) scrollKick = 0
  }

  // 仅在数值发生实质变化时写入响应式 ref，静止或滚入下半场后零 Vue 整页重绘！
  if (Math.abs(phasePos - smoothPhase.value) > 0.0004) smoothPhase.value = phasePos
  if (Math.abs(exitPos - exitProgress.value) > 0.0004) exitProgress.value = exitPos

  const gp = clamp(sy / cachedTotalMax, 0, 1)
  if (Math.abs(gp - globalProgress.value) > 0.0006) globalProgress.value = gp

  let idx = Math.min(4, Math.max(0, Math.round(phasePos)))
  if (exitPos > 0.45) {
    idx = sy + vh * 0.55 >= cachedJoinTop ? 6 : 5
  }
  if (idx !== activeIndex.value) activeIndex.value = idx

  if (reelTops.length === CINEMA_REELS.length) {
    const inReel = sy >= reelTops[0] - vh * 0.34
    if (inReel !== inCinemaReel.value) inCinemaReel.value = inReel
    if (inReel) {
      let bestI = 0
      let bestDist = Infinity
      const refY = sy + vh * 0.25
      for (let ri = 0; ri < reelTops.length; ri++) {
        const d = Math.abs(refY - reelTops[ri])
        if (d < bestDist) { bestDist = d; bestI = ri }
      }
      if (bestI !== activeReelIdx.value) activeReelIdx.value = bestI
    }
  }

  // 滚离 3D 书页区后彻底停止 mouseX/mouseY 响应式更新
  if (exitPos < 0.99) {
    const nmx = lerp(mouseX.value, tmx, Math.min(1, dt * 5.2))
    const nmy = lerp(mouseY.value, tmy, Math.min(1, dt * 5.2))
    if (Math.abs(nmx - mouseX.value) > 0.0008) mouseX.value = nmx
    if (Math.abs(nmy - mouseY.value) > 0.0008) mouseY.value = nmy
  }

  if (Math.abs(gp - lastDrawnProg) > 0.012 || rewEnv > 0.01) {
    drawFrameBorder(gp, CHAPTERS[idx].accent)
  }
  if (starfieldVisible && !reduced) {
    drawStarfield(now * 0.001)
  }
  if (magicVisible && !reduced) {
    // 滚轮切屏滑行期间将背景柔光降至 30fps，把主线程与 GPU 留给切屏动画，静止时恢复满帧
    if (!smoothScrollActive || ((now * 0.06) | 0) % 2 === 0) {
      drawMagicBackdrop(now * 0.001)
    }
  }
}

let bodyMo: MutationObserver | null = null

onMounted(() => {
  reduced = prefersReduced()
  // 刷新后始终从页面顶部开始，避免浏览器恢复停留在中途位置
  if ('scrollRestoration' in window.history) {
    window.history.scrollRestoration = 'manual'
  }
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
  requestAnimationFrame(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
  })
  curScrollY = 0
  targetScrollY = 0
  phasePos = 0
  phaseVel = 0
  exitPos = 0
  exitVel = 0
  scrollKick = 0
  smoothPhase.value = 0
  exitProgress.value = 0
  globalProgress.value = 0
  activeIndex.value = 0

  measure()
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    document.fonts.ready.then(() => measure())
  }
  applyOrbitTransforms()
  if (orbitBandRef.value) {
    orbitIo = new IntersectionObserver(
      (entries) => {
        orbitVisible = Boolean(entries[0]?.isIntersecting)
        if (orbitVisible) applyOrbitTransforms()
      },
      { rootMargin: '200px 0px' },
    )
    orbitIo.observe(orbitBandRef.value)
  }
  if (starfieldRef.value) {
    starIo = new IntersectionObserver(
      (entries) => {
        starfieldVisible = Boolean(entries[0]?.isIntersecting)
      },
      { rootMargin: '160px 0px' },
    )
    starIo.observe(starfieldRef.value)
  }
  if (magicWorldRef.value) {
    magicIo = new IntersectionObserver(
      (entries) => {
        magicVisible = Boolean(entries[0]?.isIntersecting)
      },
      { rootMargin: '220px 0px' },
    )
    magicIo.observe(magicWorldRef.value)
  }
  const joinEl = document.getElementById('join')
  if (joinEl) {
    joinIo = new IntersectionObserver(
      (entries) => {
        joinVisible = Boolean(entries[0]?.isIntersecting)
        if (joinVisible && !manualSigned.value && !reduced) {
          if (!demoSigned.value) {
            demoSigned.value = true
          }
          scheduleAutoSignature(4000)
        } else if (!joinVisible && sigAutoTimer) {
          clearTimeout(sigAutoTimer)
          sigAutoTimer = null
        }
      },
      { rootMargin: '140px 0px' },
    )
    joinIo.observe(joinEl)
  }
  passAutoTimer = setInterval(() => {
    if (!joinVisible || reduced) return
    if (performance.now() < passAutoPauseUntil) return
    activePassIdx.value = (activePassIdx.value + 1) % STUDIO_PASSES.length
  }, 4800)
  quoteAutoTimer = setInterval(() => {
    if (!magicVisible || activeReelIdx.value !== 5 || reduced) return
    if (performance.now() < quotePauseUntil) return
    activeQuoteIdx.value = (activeQuoteIdx.value + 1) % ORBIT_VOICES.length
  }, 4600)
  window.addEventListener('resize', measure)
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('keydown', onKeyDown)

  revealIo = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in')
          revealIo?.unobserve(e.target)
        }
      }
    },
    { rootMargin: '950px 0px 950px 0px', threshold: 0.01 },
  )
  document.querySelectorAll('[data-reveal]').forEach((el) => revealIo?.observe(el))

  if (telemetryRef.value) {
    telemetryIo = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !odoTriggered) {
          odoTriggered = true
          setTimeout(() => {
            odoSpeed.value = 3
            odoTickets.value = 12860
            odoRate.value = 99
          }, 160)
          pulseTimer = setInterval(() => {
            odoTickets.value += 1
          }, 5500)
          telemetryIo?.disconnect()
        }
      },
      { threshold: 0.25 },
    )
    telemetryIo.observe(telemetryRef.value)
  }

  bodyMo = new MutationObserver(() => {
    const active = document.body.classList.contains('xmas-active')
    if (!active && xmasOpen.value) {
      xmasOpen.value = false
      lastNow = 0
    }
  })
  bodyMo.observe(document.body, { attributes: true, attributeFilter: ['class'] })

  raf = requestAnimationFrame(frame)
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  if (pulseTimer) clearInterval(pulseTimer)
  if (heroTimer) clearTimeout(heroTimer)
  revealIo?.disconnect()
  telemetryIo?.disconnect()
  orbitIo?.disconnect()
  starIo?.disconnect()
  magicIo?.disconnect()
  joinIo?.disconnect()
  if (sigAutoTimer) clearTimeout(sigAutoTimer)
  if (passAutoTimer) clearInterval(passAutoTimer)
  if (quoteAutoTimer) clearInterval(quoteAutoTimer)
  window.removeEventListener('resize', measure)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('wheel', onWheel)
  window.removeEventListener('keydown', onKeyDown)
  bodyMo?.disconnect()
})
</script>

<style scoped>
.cinema-root {
  position: relative;
}
.sky-fade-wrap {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  will-change: opacity;
}

.frame-canvas {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 820;
  pointer-events: none;
}

.rewind-hud {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) scale(0.92);
  z-index: 1050;
  pointer-events: none;
  opacity: 0;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 10px 20px;
  border-radius: 999px;
  background: rgba(12, 16, 30, 0.92);
  color: #fffdf8;
  border: 1.5px solid #ffc450;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
  font-family: var(--mono);
  font-size: 13px;
  font-weight: 700;
}
.rew-blink { color: #ffc450; }
.rew-page { padding: 2px 8px; border-radius: 6px; background: #c7452a; color: #fffdf8; }

/* 顶部极简导航 */
.top-bar {
  position: fixed;
  top: 18px;
  left: 26px;
  right: 74px;
  z-index: 880;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  pointer-events: none;
  opacity: 0;
  transform: translateY(-10px);
  transition: opacity 0.65s var(--e-out), transform 0.65s var(--e-out);
}
.top-bar.is-ready { opacity: 1; transform: none; }
.brand-pill {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 6px 14px 6px 8px;
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.88);
  color: #3a342c;
  border: 1.5px solid rgba(58, 52, 44, 0.28);
  box-shadow: 0 8px 24px rgba(24, 18, 12, 0.12);
  transition: transform 0.22s var(--spring), background-color 0.4s, color 0.4s;
}
.cinema-root.is-night-sky .brand-pill {
  background: rgba(16, 20, 38, 0.78);
  color: #f6efe2;
  border-color: rgba(255, 224, 158, 0.34);
}
.brand-pill:hover { transform: translateY(-1.5px); }
.brand-logo { width: 26px; height: 26px; border-radius: 50%; object-fit: cover; background: #fffdf8; border: 1px solid rgba(58, 52, 44, 0.35); }
.brand-name { font-family: var(--kai); font-weight: 700; font-size: 15px; }
.brand-sub { font-size: 10px; padding: 2px 7px; border-radius: 4px; background: rgba(232, 182, 76, 0.24); font-weight: 700; }

.top-links {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.78);
  border: 1px solid rgba(58, 52, 44, 0.2);
  transition: background-color 0.4s, border-color 0.4s;
}
.cinema-root.is-night-sky .top-links { background: rgba(16, 20, 38, 0.72); border-color: rgba(255, 224, 158, 0.26); }
.tl-item { padding: 6px 12px; border-radius: 999px; font-family: var(--kai); font-size: 13px; font-weight: 700; color: #3a342c; transition: background-color 0.2s, color 0.2s; }
.cinema-root.is-night-sky .tl-item { color: #f6efe2; }
.tl-item:hover { background: rgba(199, 69, 42, 0.14); color: #c7452a; }
.cinema-root.is-night-sky .tl-item:hover { background: rgba(255, 196, 80, 0.18); color: #ffc450; }

.top-acts { pointer-events: auto; display: flex; align-items: center; gap: 10px; }
.time-chip {
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  background: rgba(255, 253, 248, 0.74);
  color: #3a342c;
  border: 1px solid rgba(58, 52, 44, 0.2);
  transition: background-color 0.5s, color 0.5s, border-color 0.5s;
}
.cinema-root.is-night-sky .time-chip { background: rgba(16, 20, 38, 0.72); color: #ffd882; border-color: rgba(255, 216, 130, 0.28); }
.xmas-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: 999px;
  background: #161412;
  color: #ffc450;
  border: 1.5px solid rgba(255, 196, 80, 0.55);
  font-family: var(--kai);
  font-size: 13px;
  font-weight: 700;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.24);
  transition: transform 0.24s var(--spring), background-color 0.2s, color 0.2s;
}
.xmas-pill:hover { background: #ffc450; color: #16130f; transform: translateY(-1.5px); }

.story-stream {
  position: relative;
  z-index: 20;
  pointer-events: none;
}
.story-stream.is-ready { pointer-events: auto; }
.story-stream:not(.is-ready) .act:first-child .cinema-caption,
.story-stream:not(.is-ready) .act:first-child .scroll-cue {
  opacity: 0;
  transform: translateY(14px);
  pointer-events: none;
}
.dof-chip {
  padding: 6px 11px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  background: rgba(255, 253, 248, 0.78);
  color: #5b5247;
  border: 1px solid rgba(58, 52, 44, 0.22);
  transition: background-color 0.25s, color 0.25s, border-color 0.25s, transform 0.2s var(--spring);
}
.dof-chip.is-on { background: rgba(248, 240, 224, 0.94); color: #c7452a; border-color: rgba(199, 69, 42, 0.42); }
.dof-chip:hover { transform: translateY(-1px); }
.cinema-root.is-night-sky .dof-chip { background: rgba(16, 20, 38, 0.72); color: #d6cbb8; border-color: rgba(255, 216, 130, 0.24); }
.cinema-root.is-night-sky .dof-chip.is-on { color: #ffc450; border-color: rgba(255, 196, 80, 0.5); }

.act {
  position: relative;
  min-height: 140vh;
  padding: clamp(68px, 8.2vh, 96px) clamp(16px, 3vw, 44px) clamp(32px, 6.5vh, 96px);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  pointer-events: none;
}
.act:first-child {
  min-height: 100vh;
}
.act--left { align-items: flex-start; }
.act--right { align-items: flex-end; }
.act--top-right {
  align-items: flex-end;
  justify-content: flex-start;
  padding-top: clamp(72px, 8.5vh, 96px);
  padding-bottom: clamp(18px, 2.8vh, 34px);
}
.act--top-right .cinema-caption {
  width: clamp(276px, 29vw, 412px);
}
.act--top-left {
  align-items: flex-start;
  justify-content: flex-start;
  padding-top: 32vh;
  padding-bottom: 24vh;
}
.act--top-left .cinema-caption {
  position: sticky;
  top: clamp(72px, 8.5vh, 96px);
}
.cinema-caption.is-act-hidden {
  opacity: 0;
  transform: translateY(14px);
  pointer-events: none;
}
.act--top-right .scroll-cue {
  align-self: center;
  margin-top: 0;
}

.cinema-caption {
  position: relative;
  pointer-events: auto;
  width: clamp(240px, 27vw, 396px);
  max-width: calc(100vw - 28px);
  padding: clamp(11px, 1.35vw, 18px) clamp(13px, 1.65vw, 22px) clamp(12px, 1.45vw, 20px);
  border-radius: 12px;
  background: rgba(251, 246, 236, 0.6);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1.5px solid rgba(58, 52, 44, 0.2);
  box-shadow:
    0 18px 42px rgba(24, 18, 12, 0.11),
    inset 0 0 0 4px rgba(255, 253, 248, 0.36),
    inset 0 0 0 5px rgba(58, 52, 44, 0.07);
  color: #282119;
  transition: opacity 0.45s var(--e-out), transform 0.45s var(--e-out), background-color 0.45s, color 0.45s, border-color 0.45s;
}
.cinema-caption--night,
.cinema-root.is-night-sky .cinema-caption {
  background: rgba(14, 18, 34, 0.62);
  border-color: rgba(255, 224, 158, 0.34);
  box-shadow:
    0 24px 56px rgba(2, 6, 18, 0.48),
    inset 0 0 0 4px rgba(14, 18, 34, 0.55),
    inset 0 0 0 5px rgba(255, 224, 158, 0.14);
  color: #f6efe2;
}
.cinema-caption--night .cap-tag,
.cinema-root.is-night-sky .cinema-caption .cap-tag,
.cinema-caption--night .cap-no,
.cinema-root.is-night-sky .cinema-caption .cap-no { color: #ffd882; }
.cinema-caption--night .cap-desc,
.cinema-root.is-night-sky .cinema-caption .cap-desc { color: rgba(246, 239, 226, 0.84); }
.cinema-caption--night :deep(.em),
.cinema-root.is-night-sky .cinema-caption :deep(.em) { color: #ff9c7a; }
.cinema-caption--night :deep(.em::after),
.cinema-root.is-night-sky .cinema-caption :deep(.em::after) { background: rgba(255, 196, 80, 0.28); }

.cap-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: clamp(5px, 0.8vh, 9px); }
.cap-tag { display: inline-flex; align-items: center; gap: 6px; font-size: clamp(9px, 0.78vw, 10.5px); font-weight: 700; color: #6b5f50; }
.cap-rule { width: clamp(16px, 1.6vw, 24px); height: 2.5px; border-radius: 2px; }
.cap-no { font-size: clamp(9.5px, 0.8vw, 11px); font-weight: 700; color: #7c6f5d; opacity: 0.88; }
.cap-h1 { margin: 0 0 clamp(6px, 0.9vh, 10px); font-size: clamp(18px, 1.95vw, 30px); line-height: 1.26; }
.cap-h2 { margin: 0 0 clamp(5px, 0.8vh, 9px); font-size: clamp(18px, 1.95vw, 30px); line-height: 1.22; }
.cap-desc { margin: 0; font-size: clamp(11.5px, 0.98vw, 14px); line-height: 1.62; color: #5b5247; }
.cap-acts { margin-top: clamp(9px, 1.35vh, 16px); display: flex; flex-wrap: wrap; align-items: center; gap: clamp(6px, 0.75vw, 10px); }
.cap-ghost {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: clamp(6px, 0.7vh, 9px) clamp(11px, 1.15vw, 15px);
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.86);
  border: 1.5px solid #3a342c;
  color: #3a342c;
  font-family: var(--kai);
  font-size: clamp(11px, 0.9vw, 13px);
  font-weight: 700;
  transition: transform 0.22s var(--spring);
}
.cap-ghost:hover { transform: translateY(-2px); }
.cap-gold {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: clamp(6px, 0.75vh, 9px) clamp(12px, 1.25vw, 16px);
  border-radius: 999px;
  background: #ffc450;
  color: #16130f;
  font-family: var(--kai);
  font-size: clamp(11px, 0.92vw, 13.5px);
  font-weight: 700;
  box-shadow: 0 8px 24px rgba(255, 196, 80, 0.34);
  transition: transform 0.22s var(--spring), filter 0.2s;
}
.cap-gold:hover { transform: translateY(-2px); filter: brightness(1.06); }
.cap-rewind {
  padding: clamp(6px, 0.7vh, 9px) clamp(10px, 1.1vw, 15px);
  border-radius: 999px;
  border: 1.5px solid rgba(255, 224, 158, 0.45);
  background: rgba(255, 253, 248, 0.1);
  color: #fffdf8;
  font-family: var(--kai);
  font-size: clamp(11px, 0.9vw, 13px);
  font-weight: 700;
  transition: background-color 0.2s, transform 0.2s;
}
.cap-rewind:hover { background: rgba(255, 253, 248, 0.22); transform: translateY(-1px); }

.scroll-cue {
  margin-top: 14px;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.74);
  color: #5b5247;
  font-size: 11px;
  font-weight: 700;
}
.cue-line { width: 24px; height: 1.5px; background: #c7452a; }

/* ═══════════ 3D 纸艺柔和立起滚入动效 ═══════════ */
.reveal-pop {
  opacity: 0;
  transform: perspective(1200px) rotateX(8deg) translateY(36px);
  transform-origin: center bottom;
  transition: opacity 0.85s var(--e-out), transform 0.95s cubic-bezier(0.22, 1, 0.36, 1);
}
.reveal-pop.is-in {
  opacity: 1;
  transform: perspective(1200px) rotateX(0deg) translateY(0);
}

/* ═══════════ 下半场 V21 · 电影级艺术馆纸艺策展长廊（极简克制四色 · 宣纸与曜黑交替） ═══════════ */
.museum-world {
  position: relative;
  z-index: 20;
  color: #f6f1e6;
  background: #080b18;
  overflow-x: clip;
}

.mw-portal-arch {
  position: absolute;
  left: 50%;
  top: 0;
  width: min(1240px, 100vw);
  height: 240px;
  transform: translateX(-50%);
  background: radial-gradient(ellipse 70% 95% at 50% 0%, rgba(255, 206, 98, 0.28) 0%, rgba(102, 186, 255, 0.14) 48%, transparent 78%);
  border-top: 1px solid rgba(255, 218, 126, 0.45);
  pointer-events: none;
  z-index: 2;
}

.mw-magic-sticky {
  position: sticky;
  top: 0;
  width: 100%;
  height: 100vh;
  margin-bottom: -100vh;
  pointer-events: none;
  z-index: 1;
}

.mw-magic-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

/* ── V26 独立整屏 100vh 电影分幕 × 右侧胶片定格导轨 × 齐平扉页落款 ── */
.cin-reel-rail {
  position: fixed;
  right: 18px;
  top: 50%;
  transform: translateY(-50%) translateX(24px);
  z-index: 90;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 10px 7px;
  border-radius: 999px;
  background: rgba(8, 11, 24, 0.72);
  border: 1px solid rgba(255, 214, 118, 0.22);
  backdrop-filter: blur(8px);
  box-shadow: 0 18px 46px rgba(0, 0, 0, 0.5);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.cin-reel-rail.is-show {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(-50%) translateX(0);
}

.crr-arrow {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 1px solid rgba(255, 214, 118, 0.2);
  background: transparent;
  color: rgba(255, 224, 154, 0.8);
  font-size: 11px;
  line-height: 1;
  cursor: pointer;
  transition: background 0.2s, border-color 0.2s, color 0.2s;
}
.crr-arrow:hover:not(:disabled) {
  background: rgba(255, 214, 118, 0.18);
  border-color: #ffd778;
  color: #fff;
}
.crr-arrow:disabled { opacity: 0.25; cursor: default; }

.crr-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.crr-dot {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 4px 5px;
  border: none;
  background: transparent;
  cursor: pointer;
  color: rgba(216, 224, 244, 0.45);
  transition: color 0.22s;
}
.crr-bar {
  width: 3px;
  height: 14px;
  border-radius: 999px;
  background: rgba(255, 214, 118, 0.24);
  transition: height 0.25s, background 0.25s, box-shadow 0.25s;
}
.crr-code {
  font-style: normal;
  font-family: var(--mono, monospace);
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.04em;
}
.crr-dot.is-on { color: #ffe49a; }
.crr-dot.is-on .crr-bar {
  height: 24px;
  background: #ffd778;
  box-shadow: 0 0 12px rgba(255, 214, 118, 0.8);
}
.crr-tip {
  position: absolute;
  right: calc(100% + 12px);
  top: 50%;
  transform: translateY(-50%) translateX(6px);
  white-space: nowrap;
  padding: 5px 11px;
  border-radius: 999px;
  background: rgba(8, 11, 24, 0.92);
  border: 1px solid rgba(255, 214, 118, 0.35);
  color: #fff6df;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s, transform 0.2s;
}
.crr-dot:hover .crr-tip {
  opacity: 1;
  transform: translateY(-50%) translateX(0);
}

/* ── 独立整屏 100vh 全出血电影分幕容器 ── */
.cin-scene.reveal-pop {
  transform: none !important;
  opacity: 1;
}
.cin-scene.reveal-pop .cin-wrap {
  opacity: 0.92;
  transition: opacity 0.42s ease;
}
.cin-scene.reveal-pop.is-in .cin-wrap {
  opacity: 1;
}
.cin-scene {
  position: relative;
  z-index: 3;
  width: 100%;
  min-height: 100vh;
  contain: layout style paint;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: clamp(28px, 3.8vh, 48px) clamp(24px, 5.5vw, 72px) clamp(84px, 9.6vh, 104px);
  border-top: 1px solid rgba(255, 214, 118, 0.14);
  overflow: hidden;
  box-sizing: border-box;
}

.cin-scene--prologue {
  border-top: none;
  background:
    radial-gradient(circle at 50% 34%, rgba(44, 58, 122, 0.48) 0%, transparent 64%),
    linear-gradient(180deg, #080b18 0%, #0b1024 100%);
}

.cin-scene--horizon {
  background:
    radial-gradient(ellipse 90% 55% at 50% 0%, rgba(56, 134, 245, 0.24) 0%, transparent 65%),
    linear-gradient(180deg, rgba(10, 17, 38, 0.95) 0%, rgba(7, 11, 24, 0.98) 100%);
}

.cin-scene--velvet {
  padding-top: 0;
  justify-content: flex-start;
  background:
    radial-gradient(circle at 78% 48%, rgba(235, 112, 56, 0.22) 0%, transparent 56%),
    radial-gradient(circle at 18% 72%, rgba(168, 34, 34, 0.26) 0%, transparent 58%),
    linear-gradient(180deg, rgba(28, 11, 14, 0.97) 0%, rgba(13, 6, 9, 0.99) 100%);
}

.cin-scene--aurora {
  background:
    radial-gradient(circle at 22% 35%, rgba(72, 232, 186, 0.18) 0%, transparent 55%),
    radial-gradient(circle at 82% 70%, rgba(62, 152, 245, 0.16) 0%, transparent 56%),
    linear-gradient(180deg, rgba(8, 22, 28, 0.97) 0%, rgba(7, 14, 22, 0.99) 100%);
}

.cin-scene--hologram {
  background:
    radial-gradient(ellipse 80% 60% at 50% 50%, rgba(92, 68, 198, 0.22) 0%, transparent 68%),
    linear-gradient(180deg, rgba(10, 11, 28, 0.97) 0%, rgba(7, 9, 20, 0.99) 100%);
}

.cin-scene--editorial {
  background:
    radial-gradient(circle at 50% 100%, rgba(236, 106, 154, 0.15) 0%, transparent 58%),
    linear-gradient(180deg, rgba(12, 13, 28, 0.97) 0%, rgba(9, 10, 22, 0.99) 100%);
}

.cin-scene--epilogue {
  overflow: visible;
  background:
    radial-gradient(circle at 75% 24%, rgba(255, 198, 92, 0.18) 0%, transparent 52%),
    radial-gradient(circle at 22% 76%, rgba(196, 86, 48, 0.15) 0%, transparent 54%),
    linear-gradient(180deg, rgba(14, 12, 22, 0.98) 0%, rgba(8, 9, 18, 0.99) 100%);
}

.cin-scene--finale {
  padding-bottom: clamp(86px, 9.8vh, 108px);
  background:
    radial-gradient(ellipse 78% 50% at 50% 24%, rgba(255, 196, 84, 0.14) 0%, transparent 64%),
    linear-gradient(155deg, rgba(14, 22, 50, 0.97) 0%, rgba(22, 14, 42, 0.98) 54%, rgba(7, 10, 20, 0.99) 100%);
}

.cin-wrap {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 1220px;
  margin: 0 auto;
}
.cin-wrap--wide { max-width: 1320px; }

.cin-frame-col {
  min-height: calc(100vh - clamp(114px, 13.6vh, 152px));
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: clamp(14px, 2.2vh, 28px);
}
.cin-frame-col--velvet {
  flex: 1;
  padding-top: clamp(20px, 3vh, 36px);
}

.cin-top-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(255, 214, 118, 0.14);
}
.cin-coord {
  font-family: var(--mono, ui-monospace, monospace);
  font-size: 10.5px;
  letter-spacing: 0.16em;
  color: rgba(210, 220, 244, 0.5);
}

/* 巨幅半透明建筑章节水印数字 */
.cin-bg-num {
  position: absolute;
  left: -2vw;
  top: 24px;
  font-family: var(--kai, "Noto Serif SC", serif);
  font-size: clamp(150px, 22vw, 320px);
  font-weight: 900;
  line-height: 0.85;
  color: rgba(255, 224, 154, 0.036);
  pointer-events: none;
  user-select: none;
  z-index: 0;
}
.cin-bg-num--right { left: auto; right: -2vw; }
.cin-bg-num--center { left: 50%; transform: translateX(-50%); }

/* 横向电影变形宽银幕光晕 */
.cin-flare {
  position: absolute;
  left: 0;
  right: 0;
  top: 44%;
  height: 1px;
  background: linear-gradient(90deg, transparent 0%, rgba(130, 212, 255, 0.16) 24%, rgba(255, 222, 134, 0.52) 50%, rgba(130, 212, 255, 0.16) 76%, transparent 100%);
  box-shadow: 0 0 32px rgba(255, 214, 118, 0.35);
  pointer-events: none;
  z-index: 0;
}

/* 天文星盘 SVG */
.mw-astrolabe {
  position: absolute;
  left: 50%;
  top: 48%;
  width: min(780px, 108vw);
  height: min(780px, 108vw);
  transform: translate(-50%, -50%);
  pointer-events: none;
  opacity: 0.65;
  z-index: 0;
}
.mw-astro-svg { width: 100%; height: 100%; }
.astro-ring-outer { transform-origin: 300px 300px; animation: mwSpinCW 58s linear infinite; }
.astro-ring-inner { transform-origin: 300px 300px; animation: mwSpinCCW 40s linear infinite; }
@keyframes mwSpinCW { to { transform: rotate(360deg); } }
@keyframes mwSpinCCW { to { transform: rotate(-360deg); } }

/* 电影片头场记标 */
.cin-slate {
  display: inline-flex;
  align-items: center;
  gap: 14px;
  font-family: var(--mono, ui-monospace, monospace);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.2em;
  color: rgba(255, 218, 134, 0.9);
}
.cin-slate i {
  width: 44px;
  height: 1px;
  background: linear-gradient(90deg, rgba(255, 218, 134, 0.82), transparent);
}

.cin-prologue-body {
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.cin-hero-title {
  margin: 0 0 18px;
  font-family: var(--kai, "Noto Serif SC", serif);
  font-size: clamp(36px, 5.6vw, 72px);
  font-weight: 900;
  line-height: 1.14;
  letter-spacing: -0.02em;
  color: #fffdf8;
  text-shadow: 0 12px 42px rgba(0, 0, 0, 0.55);
}

.mw-gold {
  background: linear-gradient(120deg, #fff5cf 0%, #ffd468 42%, #ff9d5c 76%, #ffe28a 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 26px rgba(255, 198, 86, 0.42));
}

.cin-hero-lead {
  margin: 0 0 clamp(26px, 4vh, 46px);
  max-width: 720px;
  font-size: clamp(14.5px, 1.4vw, 17px);
  line-height: 1.85;
  color: rgba(226, 232, 250, 0.84);
}

/* 开放式建筑细线指标带（零卡片边框） */
.cin-telemetry-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid rgba(255, 214, 118, 0.26);
  border-bottom: 1px solid rgba(255, 214, 118, 0.16);
}
.cin-tele-item {
  padding: clamp(18px, 2.4vh, 26px) 22px;
  border-left: 1px solid rgba(255, 214, 118, 0.16);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.cin-tele-item:first-child { border-left: none; padding-left: 0; }
.cti-idx {
  font-family: var(--mono, monospace);
  font-size: 10.5px;
  letter-spacing: 0.16em;
  color: rgba(255, 214, 118, 0.62);
}
.cti-val {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  font-family: ui-monospace, SFMono-Regular, monospace;
  font-size: clamp(32px, 4vw, 52px);
  font-weight: 900;
  color: #fffdf7;
  line-height: 1.05;
}
.cti-val--gold { color: #ffe08a; text-shadow: 0 0 28px rgba(255, 198, 86, 0.45); }
.cti-val small { font-size: 15px; font-weight: 700; opacity: 0.72; }
.cti-lbl { font-size: 12.5px; color: rgba(212, 224, 248, 0.74); }

/* 序幕底部电影分幕索引带 */
.cin-index-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr)) auto;
  align-items: center;
  gap: 14px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 214, 118, 0.14);
}
.cis-item {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 6px 0;
  border: none;
  background: transparent;
  color: rgba(230, 236, 250, 0.8);
  cursor: pointer;
  text-align: left;
  transition: color 0.2s, transform 0.2s;
}
.cis-item:hover { color: #ffe28e; transform: translateX(3px); }
.cis-item span { font-family: var(--mono, monospace); font-size: 11px; font-weight: 800; color: #ffd778; }
.cis-item strong { font-size: 13px; font-weight: 700; }
.cis-item em { font-style: normal; font-family: var(--mono, monospace); font-size: 10px; opacity: 0.5; margin-left: auto; }
.cis-next {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid rgba(255, 214, 118, 0.42);
  background: rgba(255, 214, 118, 0.08);
  color: #ffe49a;
  font-family: var(--mono, monospace);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.1em;
  cursor: pointer;
  transition: background 0.2s, transform 0.2s;
}
.cis-next:hover { background: rgba(255, 214, 118, 0.2); transform: translateY(2px); }
.cis-next i { font-style: normal; animation: cinBounceY 1.8s ease-in-out infinite; }
@keyframes cinBounceY { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(3px); } }

/* 通用电影章节标头 */
.cin-tag {
  display: inline-block;
  font-family: var(--mono, ui-monospace, monospace);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #ffe28e;
}
.cin-tag--cyan { color: #8ce4ff; }
.cin-tag--amber { color: #ffbe78; }
.cin-tag--emerald { color: #78f5d2; }
.cin-tag--rose { color: #ffa4cc; }

.cin-title {
  margin: 0 0 12px;
  font-family: var(--kai, "Noto Serif SC", serif);
  font-size: clamp(26px, 3.4vw, 44px);
  font-weight: 900;
  line-height: 1.2;
  color: #fffdf8;
}

.cin-head-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 28px;
  flex-wrap: wrap;
}
.cin-head-row--tight { margin-bottom: -4px; }
.cin-head-left { max-width: 620px; }
.cin-aside {
  margin: 0 0 8px;
  max-width: 440px;
  font-size: 14px;
  line-height: 1.8;
  color: rgba(220, 228, 248, 0.78);
}
.cin-head-center {
  text-align: center;
  max-width: 760px;
  margin: 0 auto;
}
.cin-body {
  margin: 0 0 20px;
  font-size: 14.5px;
  line-height: 1.84;
  color: rgba(226, 232, 250, 0.82);
}
.cin-body--center { margin-bottom: 0; }

.cin-specs {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  font-family: var(--mono, monospace);
  font-size: 12px;
  letter-spacing: 0.08em;
  color: #ffe294;
}
.cin-specs i { font-style: normal; opacity: 0.35; }

.cin-open-stage--med {
  width: min(920px, 100%);
  margin: 0 auto;
}

/* Scene 01 底部四时排课建筑细线账本带 */
.cin-ledger-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-top: 1px solid rgba(140, 228, 255, 0.22);
  border-bottom: 1px solid rgba(140, 228, 255, 0.12);
}
.cls-cell {
  padding: 16px 18px;
  border-left: 1px solid rgba(140, 228, 255, 0.14);
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.cls-cell:first-child { border-left: none; padding-left: 0; }
.cls-head {
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--mono, monospace);
  font-size: 11px;
  letter-spacing: 0.08em;
  color: rgba(186, 228, 255, 0.82);
}
.cls-dot { width: 7px; height: 7px; border-radius: 50%; }
.cls-dot--sun { background: #ffd778; box-shadow: 0 0 10px #ffd778; }
.cls-dot--cyan { background: #62e8ff; box-shadow: 0 0 10px #62e8ff; }
.cls-dot--amber { background: #ff9c5a; box-shadow: 0 0 10px #ff9c5a; }
.cls-dot--violet { background: #b492ff; box-shadow: 0 0 10px #b492ff; }
.cls-cell strong { font-size: 14px; font-weight: 800; color: #fffdf8; }
.cls-cell small { font-size: 12px; color: rgba(204, 218, 245, 0.68); }

/* Scene 02 顶部胶片跑马带 + 核销三步细线链路 */
.cin-marquee {
  width: 100vw;
  margin-left: calc(50% - 50vw);
  overflow: hidden;
  padding: 11px 0;
  border-bottom: 1px solid rgba(255, 198, 92, 0.22);
  background: rgba(255, 198, 92, 0.05);
}
.cin-marquee-track {
  display: flex;
  gap: 48px;
  width: max-content;
  font-family: var(--mono, monospace);
  font-size: 11px;
  letter-spacing: 0.22em;
  color: rgba(255, 214, 118, 0.68);
  animation: cinMarquee 26s linear infinite;
}
@keyframes cinMarquee { to { transform: translateX(-50%); } }

.cin-split-wide {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.15fr);
  align-items: center;
  gap: clamp(28px, 4.5vw, 68px);
}

.cin-chain {
  border-top: 1px solid rgba(255, 198, 120, 0.22);
}
.cch-row {
  display: flex;
  align-items: baseline;
  gap: 14px;
  padding: 12px 0;
  border-bottom: 1px solid rgba(255, 198, 120, 0.14);
}
.cch-row span {
  font-family: var(--mono, monospace);
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.14em;
  color: #ffbe78;
}
.cch-row strong { font-size: 13.5px; font-weight: 700; color: #fffdf7; }
.cch-row em {
  margin-left: auto;
  font-style: normal;
  font-family: var(--mono, monospace);
  font-size: 11px;
  color: rgba(255, 214, 154, 0.62);
}

.cin-foot-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  flex-wrap: wrap;
  padding-top: 14px;
  border-top: 1px solid rgba(255, 198, 120, 0.14);
  font-family: var(--mono, monospace);
  font-size: 11px;
  letter-spacing: 0.14em;
  color: rgba(255, 218, 152, 0.72);
}
.cin-foot-bar--emerald {
  border-top-color: rgba(120, 245, 210, 0.16);
  color: rgba(146, 248, 218, 0.74);
}
.cin-foot-bar i { font-style: normal; opacity: 0.4; }

/* Scene 03 极光分幕 + 极光效能细线读数 */
.cin-split-curtain {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) 1px minmax(0, 0.94fr);
  align-items: center;
  gap: clamp(24px, 4.2vw, 56px);
}
.cin-vbeam {
  width: 1px;
  height: 100%;
  min-height: 320px;
  background: linear-gradient(180deg, transparent 0%, rgba(98, 242, 200, 0.68) 50%, transparent 100%);
  box-shadow: 0 0 18px rgba(98, 242, 200, 0.55);
}
.cin-mini-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid rgba(120, 245, 210, 0.22);
  border-bottom: 1px solid rgba(120, 245, 210, 0.14);
  margin-bottom: 18px;
}
.cin-mini-stats > div {
  padding: 14px 12px;
  border-left: 1px solid rgba(120, 245, 210, 0.14);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.cin-mini-stats > div:first-child { border-left: none; padding-left: 0; }
.cin-mini-stats strong {
  font-family: ui-monospace, SFMono-Regular, monospace;
  font-size: clamp(24px, 2.5vw, 32px);
  font-weight: 900;
  color: #88fad8;
  line-height: 1.05;
}
.cin-mini-stats strong small { font-size: 13px; margin-left: 2px; opacity: 0.78; }
.cin-mini-stats span { font-size: 11.5px; color: rgba(212, 232, 240, 0.72); }

/* Scene 04 全息星海 3D 藏书魔阵 + 底部三端架构细线带 */
.cin-hologram-deck {
  width: min(1160px, 100%);
  margin: 0 auto;
}
.cin-tri-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid rgba(255, 214, 118, 0.2);
}
.cts-col {
  padding: 14px 20px 4px;
  border-left: 1px solid rgba(255, 214, 118, 0.14);
}
.cts-col:first-child { border-left: none; padding-left: 0; }
.cts-col span {
  display: block;
  font-family: var(--mono, monospace);
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.16em;
  color: #ffe28e;
  margin-bottom: 6px;
}
.cts-col p {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.65;
  color: rgba(218, 226, 248, 0.76);
}

/* Scene 05 开放双联画廊 × 单帧电影主幕寄语 */
.cin-open-dual {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 1px minmax(0, 1fr);
  gap: clamp(20px, 3.5vw, 44px);
  align-items: start;
  padding-bottom: 24px;
  border-bottom: 1px solid rgba(255, 214, 118, 0.16);
}
.cin-hairline-v {
  width: 1px;
  height: 100%;
  min-height: 260px;
  background: linear-gradient(180deg, transparent 0%, rgba(255, 214, 118, 0.35) 50%, transparent 100%);
}
.cin-pane-label { margin-bottom: 12px; }
.cin-pane-label span {
  display: block;
  font-family: var(--mono, monospace);
  font-size: 10px;
  letter-spacing: 0.16em;
  color: #ffd778;
  margin-bottom: 4px;
}
.cin-pane-label h4 {
  margin: 0;
  font-family: var(--kai, "Noto Serif SC", serif);
  font-size: 20px;
  font-weight: 900;
  color: #fffdf8;
}

.cin-quote-theater {
  position: relative;
  max-width: 880px;
  margin: 0 auto;
  text-align: center;
  padding: 6px 12px 0;
}
.cqt-mark {
  display: block;
  font-family: Georgia, serif;
  font-size: 46px;
  line-height: 0.55;
  color: rgba(255, 212, 118, 0.45);
  margin-bottom: 8px;
}
.cqt-text {
  margin: 0 0 12px;
  font-family: var(--kai, "Noto Serif SC", serif);
  font-size: clamp(18px, 2vw, 24px);
  font-weight: 700;
  line-height: 1.58;
  color: #fffdf8;
  min-height: 68px;
}
.cqt-meta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 16px;
  font-size: 12.5px;
}
.cqt-meta strong { color: #ffe294; font-size: 13.5px; }
.cqt-meta span { font-family: var(--mono, monospace); font-size: 11px; color: rgba(206, 218, 245, 0.68); letter-spacing: 0.1em; }
.cqt-dots { display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; }
.cqt-dot {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid rgba(255, 212, 118, 0.18);
  background: transparent;
  color: rgba(226, 232, 250, 0.65);
  font-family: var(--mono, monospace);
  font-size: 10.5px;
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s, background 0.2s;
}
.cqt-dot:hover { border-color: rgba(255, 212, 118, 0.55); color: #fff; }
.cqt-dot.is-on { border-color: #ffd778; background: rgba(255, 212, 118, 0.16); color: #ffe8a8; }

/* Scene 06 终章：齐平典藏落款席 × 悬浮黄铜轨道零漂移工牌 */
.cin-epilogue-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
  gap: clamp(32px, 5vw, 72px);
  align-items: center;
  flex: 1;
}

.cin-colophon {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.cin-col-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.cin-col-sub {
  margin: 0;
  font-size: 13.5px;
  line-height: 1.65;
  color: rgba(220, 228, 248, 0.76);
}
.msf-no {
  font-family: var(--mono, monospace);
  font-size: 12px;
  font-weight: 800;
  color: #ffd778;
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid rgba(255, 206, 98, 0.4);
  white-space: nowrap;
}

.msf-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.msf-inks { display: flex; gap: 8px; flex-wrap: wrap; }
.msf-ink {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid rgba(255, 212, 118, 0.24);
  background: rgba(255, 255, 255, 0.04);
  color: rgba(242, 236, 224, 0.88);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.msf-ink i { width: 10px; height: 10px; border-radius: 50%; background: var(--ink-c); border: 1px solid rgba(255,255,255,0.65); }
.msf-ink.is-on { border-color: #ffd778; background: rgba(255, 206, 98, 0.2); color: #fffaf0; }

.msf-demo {
  padding: 6px 16px;
  border-radius: 999px;
  border: 1px solid rgba(255, 198, 92, 0.55);
  background: linear-gradient(135deg, rgba(224, 78, 42, 0.9), rgba(236, 154, 48, 0.9));
  color: #fffaf0;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
}

/* 彻底齐平、无倾斜错位的建筑级典藏宣纸落款台 */
.msf-pad {
  position: relative;
  height: 224px;
  display: flex;
  align-items: stretch;
  justify-content: center;
  border-radius: 6px;
  background: linear-gradient(180deg, #fdf8ec 0%, #f5ebd6 100%);
  border: 1px solid rgba(212, 162, 68, 0.58);
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
  overflow: hidden;
  transition: box-shadow 0.35s ease;
}
.msf-pad.is-signed {
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45), 0 0 36px rgba(255, 198, 86, 0.32);
}

.msf-corner {
  position: absolute;
  width: 12px;
  height: 12px;
  border-color: rgba(168, 126, 56, 0.48);
  border-style: solid;
  pointer-events: none;
  z-index: 3;
}
.msf-corner--tl { left: 10px; top: 10px; border-width: 1.5px 0 0 1.5px; }
.msf-corner--tr { right: 10px; top: 10px; border-width: 1.5px 1.5px 0 0; }
.msf-corner--bl { left: 10px; bottom: 10px; border-width: 0 0 1.5px 1.5px; }
.msf-corner--br { right: 10px; bottom: 10px; border-width: 0 1.5px 1.5px 0; }

.msf-wm {
  position: absolute;
  left: 50%;
  top: 44%;
  transform: translate(-50%, -50%);
  font-family: var(--kai, "Noto Serif SC", serif);
  font-size: 22px;
  font-weight: 900;
  letter-spacing: 0.24em;
  color: rgba(154, 118, 62, 0.13);
  pointer-events: none;
  white-space: nowrap;
  z-index: 1;
}

.msf-baseline {
  position: absolute;
  left: 36px;
  right: 36px;
  bottom: 54px;
  height: 1px;
  background: linear-gradient(90deg, transparent 0%, rgba(168, 126, 56, 0.35) 14%, rgba(168, 126, 56, 0.35) 86%, transparent 100%);
  pointer-events: none;
  z-index: 1;
}

.msf-canvas-slot {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: stretch;
  justify-content: center;
}
.msf-canvas-slot :deep(> *) {
  width: 100% !important;
  height: 100% !important;
  margin: 0 !important;
  border: none !important;
  border-radius: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
  transform: none !important;
}
.msf-canvas-slot :deep(canvas) {
  display: block !important;
  width: 100% !important;
  height: 100% !important;
  transform: none !important;
}

.msf-calli {
  position: absolute;
  left: 50%;
  top: 48%;
  transform: translate(-50%, -50%);
  width: min(84%, 360px);
  height: 112px;
  pointer-events: none;
  z-index: 4;
}
.msf-calli-path { stroke-dasharray: 900; stroke-dashoffset: 900; animation: msfDraw 1.3s ease forwards; }
@keyframes msfDraw { to { stroke-dashoffset: 0; } }

.msf-seal {
  position: absolute;
  right: 22px;
  bottom: 14px;
  z-index: 6;
  pointer-events: none;
}
.msf-shockwave {
  position: absolute; left: 50%; top: 50%; width: 84px; height: 84px; border-radius: 50%;
  border: 2.5px solid rgba(224, 72, 44, 0.85); transform: translate(-50%, -50%) scale(0.4);
  opacity: 0; animation: msfWave 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
@keyframes msfWave {
  0% { transform: translate(-50%, -50%) scale(0.45); opacity: 0.95; }
  100% { transform: translate(-50%, -50%) scale(2.1); opacity: 0; }
}

.msf-stub {
  display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
  padding-top: 12px; border-top: 1px solid rgba(255, 212, 118, 0.18);
  font-size: 12px; color: rgba(232, 224, 210, 0.8);
}
.msf-stub.is-ok { color: #a6fce4; }
.msf-stub strong { color: #ffd778; font-family: var(--mono, monospace); }

.cin-col-perks {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  padding-top: 12px;
  border-top: 1px solid rgba(255, 212, 118, 0.12);
}
.cin-col-perks > div {
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.cin-col-perks span {
  font-family: var(--mono, monospace);
  font-size: 10.5px;
  color: rgba(255, 214, 118, 0.65);
}
.cin-col-perks strong {
  font-size: 12.5px;
  color: rgba(238, 234, 224, 0.86);
}

/* 右：无框悬浮黄铜轨道 × 零漂移物理工牌空间 */
.cin-pass-space {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 430px;
  overflow: visible;
}
.mpw-spot-cone {
  position: absolute;
  left: 50%;
  top: 28px;
  width: 300px;
  height: 340px;
  transform: translateX(-50%);
  background: linear-gradient(180deg, rgba(255, 218, 128, 0.22) 0%, rgba(255, 218, 128, 0) 100%);
  clip-path: polygon(34% 0%, 66% 0%, 100% 100%, 0% 100%);
  pointer-events: none;
  z-index: 0;
}
.mpw-scan-beam {
  position: absolute;
  left: 12%;
  right: 12%;
  height: 1.8px;
  top: 56px;
  background: linear-gradient(90deg, transparent 0%, rgba(98, 242, 200, 0.72) 35%, rgba(255, 226, 134, 0.95) 50%, rgba(98, 242, 200, 0.72) 65%, transparent 100%);
  box-shadow: 0 0 18px rgba(98, 242, 200, 0.65);
  pointer-events: none;
  z-index: 2;
  animation: mpwScan 4.8s ease-in-out infinite;
}
@keyframes mpwScan {
  0%, 100% { transform: translateY(0); opacity: 0.16; }
  50% { transform: translateY(250px); opacity: 0.62; }
}
.mpw-top-rail {
  position: relative;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 18px;
  border-radius: 999px;
  background: linear-gradient(90deg, rgba(60, 43, 20, 0.85) 0%, rgba(128, 92, 36, 0.92) 50%, rgba(60, 43, 20, 0.85) 100%);
  border: 1px solid rgba(255, 222, 142, 0.62);
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.5);
}
.mpw-rivet { width: 8px; height: 8px; border-radius: 50%; background: radial-gradient(circle at 30% 30%, #fff2c2, #b87e22); }
.mpw-rail-lbl { font-family: var(--mono, monospace); font-size: 11px; font-weight: 800; letter-spacing: 0.16em; color: #ffe8a8; }

.mpw-stage { position: relative; z-index: 4; flex: 1; min-height: 320px; overflow: visible; }
.mpw-switcher { position: relative; z-index: 5; display: flex; flex-direction: column; gap: 10px; }
.mpw-hint { text-align: center; font-size: 11.5px; color: rgba(232, 224, 208, 0.72); }
.mpw-tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.mpw-tab {
  padding: 8px 6px;
  border-radius: 999px;
  border: 1px solid rgba(255, 212, 118, 0.22);
  background: rgba(255, 255, 255, 0.04);
  color: #f4ece0;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  transition: transform 0.2s, border-color 0.2s, background 0.2s;
}
.mpw-tab strong { font-size: 12.5px; }
.mpw-tab small { font-size: 10px; opacity: 0.72; }
.mpw-tab.is-on {
  border-color: #ffd778;
  background: rgba(255, 206, 98, 0.2);
  box-shadow: 0 0 18px rgba(255, 198, 86, 0.28);
}

/* REEL 07 · 独立整屏 2026 圣诞许愿树彩蛋终幕 × 极简建筑页脚 */
.mxb-stars { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 0; }
.cin-finale-halo {
  position: absolute;
  left: 50%;
  top: 38%;
  width: min(680px, 90vw);
  height: 360px;
  transform: translate(-50%, -50%);
  background: radial-gradient(ellipse at center, rgba(255, 204, 96, 0.16) 0%, rgba(120, 178, 255, 0.08) 48%, transparent 74%);
  pointer-events: none;
  z-index: 0;
}
.cin-finale-col {
  min-height: calc(100vh - clamp(76px, 9.5vh, 116px));
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 24px;
}
.mxb-tag { display: inline-block; font-family: var(--mono, monospace); font-size: 11px; font-weight: 800; letter-spacing: 0.18em; color: #ffe08a; }
.mxb-center {
  text-align: center;
  max-width: 780px;
  margin: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
}
.mxb-star-emblem {
  font-size: 38px;
  line-height: 1;
  color: #ffe28e;
  text-shadow: 0 0 32px rgba(255, 212, 108, 0.8);
  animation: mwSpinCW 24s linear infinite;
}
.mxb-center h3 {
  margin: 0;
  font-family: var(--kai, "Noto Serif SC", serif);
  font-size: clamp(28px, 4vw, 50px);
  font-weight: 900;
  line-height: 1.2;
  color: #fffdf8;
}
.mxb-center p {
  margin: 0;
  max-width: 640px;
  font-size: 14.5px;
  line-height: 1.82;
  color: rgba(224, 232, 250, 0.82);
}
.mxb-specs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  width: 100%;
  max-width: 680px;
  border-top: 1px solid rgba(255, 214, 118, 0.2);
  border-bottom: 1px solid rgba(255, 214, 118, 0.14);
}
.mxb-specs > div {
  padding: 12px 10px;
  border-left: 1px solid rgba(255, 214, 118, 0.14);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.mxb-specs > div:first-child { border-left: none; }
.mxb-specs span { font-family: var(--mono, monospace); font-size: 10px; letter-spacing: 0.16em; color: rgba(255, 214, 118, 0.65); }
.mxb-specs strong { font-size: 13px; color: #fffdf7; }

.mxb-acts { display: flex; gap: 14px; flex-wrap: wrap; justify-content: center; margin-top: 4px; }
.mxb-gold {
  padding: 13px 28px; border-radius: 999px; border: 1px solid rgba(255, 234, 168, 0.82);
  background: linear-gradient(135deg, #f5b942 0%, #e05e32 100%); color: #fffdf8;
  font-size: 13.5px; font-weight: 800; cursor: pointer; box-shadow: 0 10px 30px rgba(245, 185, 66, 0.42);
  transition: transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.24s;
}
.mxb-gold:hover { transform: translateY(-2px) scale(1.04); box-shadow: 0 14px 36px rgba(255, 198, 86, 0.56); }
.mxb-ghost {
  padding: 13px 22px; border-radius: 999px; border: 1px solid rgba(255, 212, 118, 0.36);
  background: rgba(255, 255, 255, 0.06); color: #f6eedc; font-size: 13px; font-weight: 700; cursor: pointer;
}

/* 极简建筑页脚 */
.mw-footer {
  position: relative;
  z-index: 3;
  padding: 22px 0 42px;
  border-top: 1px solid rgba(255, 212, 118, 0.18);
}
.mwf-top { display: flex; justify-content: space-between; gap: 28px; flex-wrap: wrap; margin-bottom: 18px; }
.mwf-brand { max-width: 400px; }
.mwf-logo-row { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; }
.mwf-logo { width: 28px; height: 28px; border-radius: 8px; }
.mwf-logo-row strong { font-family: var(--kai, "Noto Serif SC", serif); font-size: 18px; color: #fffdf7; }
.mwf-ed { padding: 2px 8px; border-radius: 999px; font-family: var(--mono, monospace); font-size: 9.5px; font-weight: 800; color: #ffd778; border: 1px solid rgba(255, 212, 118, 0.4); }
.mwf-brand p { margin: 0; font-size: 12.5px; line-height: 1.65; color: rgba(214, 224, 246, 0.7); }
.mwf-cols { display: flex; gap: 40px; flex-wrap: wrap; }
.mwf-col { display: flex; flex-direction: column; gap: 6px; }
.mwf-col h4 { margin: 0 0 2px; font-size: 11.5px; letter-spacing: 0.1em; color: #ffd778; }
.mwf-col button { background: none; border: none; padding: 0; text-align: left; font-size: 12.5px; color: rgba(226, 232, 250, 0.76); cursor: pointer; transition: color 0.2s, transform 0.2s; }
.mwf-col button:hover { color: #ffe28e; transform: translateX(3px); }
.mwf-bottom { padding-top: 14px; border-top: 1px solid rgba(255, 212, 118, 0.12); display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; font-family: var(--mono, monospace); font-size: 10px; color: rgba(196, 208, 236, 0.54); }
.mwf-legal { display: inline-flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.mwf-sep { color: rgba(255, 212, 118, 0.28); }
.mwf-icp { color: rgba(214, 224, 246, 0.72); text-decoration: none; transition: color 0.2s; }
.mwf-icp:hover { color: #ffe28e; text-decoration: underline; text-underline-offset: 3px; }

@media (max-width: 960px) {
  .cin-reel-rail { display: none; }
  .cin-scene { min-height: auto; padding: 56px 20px; }
  .cin-frame-col,
  .cin-finale-col { min-height: auto; }
  .cin-telemetry-strip,
  .cin-index-strip,
  .cin-ledger-strip,
  .cin-split-wide,
  .cin-split-curtain,
  .cin-tri-strip,
  .cin-open-dual,
  .cin-epilogue-grid,
  .mxb-specs {
    grid-template-columns: 1fr;
  }
  .cin-tele-item,
  .cls-cell,
  .cts-col,
  .mxb-specs > div {
    border-left: none;
    border-top: 1px solid rgba(255, 214, 118, 0.14);
    padding-left: 0;
  }
  .cin-tele-item:first-child,
  .cls-cell:first-child,
  .cts-col:first-child,
  .mxb-specs > div:first-child { border-top: none; }
  .cin-vbeam,
  .cin-hairline-v { display: none; }
}

@media (max-width: 1180px), (max-height: 760px) {
  .cinema-caption {
    width: clamp(220px, 26vw, 310px);
    padding: 11px 14px 12px;
  }
  .cap-h1 { font-size: clamp(17px, 1.9vw, 24px); }
  .cap-h2 { font-size: clamp(16px, 1.75vw, 22px); }
  .cap-desc { font-size: 11.5px; line-height: 1.5; }
  .cap-acts { margin-top: 9px; gap: 6px; }
  .cap-acts :deep(.imp-btn) { padding: 7px 13px; font-size: 11.5px; }
}

@media (max-width: 780px), (max-height: 600px) {
  .act { padding: 62px 14px 20px; }
  .act--top-right { padding-top: 64px; padding-bottom: 14px; }
  .cinema-caption {
    width: min(268px, 68vw);
    padding: 9px 12px 10px;
    border-radius: 10px;
  }
  .cap-head { margin-bottom: 4px; }
  .cap-h1, .cap-h2 { font-size: 15.5px; margin-bottom: 4px; }
  .cap-desc { font-size: 10.5px; line-height: 1.42; }
  .scroll-cue { font-size: 9.5px; padding: 4px 10px; }
}


/* ═══════════ V42 下半场八幕剧场全面精修 + 流麻闪卡 #1-254 融合样式 ═══════════ */
.cin-telemetry-strip {
  gap: 14px;
  border-top: none !important;
  border-bottom: none !important;
}
.cin-tele-item {
  padding: 18px 20px !important;
  border: 1px solid rgba(255, 214, 118, 0.18) !important;
  border-radius: 14px;
  background: linear-gradient(180deg, rgba(22, 28, 58, 0.56) 0%, rgba(11, 14, 30, 0.72) 100%);
  box-shadow: inset 0 1px 0 rgba(255, 240, 200, 0.12), 0 12px 30px rgba(3, 6, 18, 0.34);
  transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
}
.cin-tele-item:hover {
  transform: translateY(-3px);
  border-color: rgba(255, 214, 118, 0.45) !important;
  box-shadow: inset 0 1px 0 rgba(255, 240, 200, 0.24), 0 16px 38px rgba(4, 8, 24, 0.48);
}

.cin-index-strip {
  gap: 10px;
  padding-top: 14px;
}
.cis-item {
  padding: 10px 14px;
  border-radius: 12px;
  border: 1px solid rgba(255, 214, 118, 0.14);
  background: rgba(16, 20, 42, 0.52);
  transition: border-color 0.22s, background 0.22s, transform 0.22s, color 0.22s;
}
.cis-item:hover {
  border-color: rgba(255, 214, 118, 0.46);
  background: rgba(255, 214, 118, 0.1);
  transform: translateY(-2px);
}

/* REEL 01 四时排课玻璃卡片 */
.cin-ledger-strip {
  gap: 12px;
  border-top: none;
  border-bottom: none;
}
.cls-cell {
  position: relative;
  padding: 14px 16px !important;
  border: 1px solid rgba(140, 228, 255, 0.16) !important;
  border-radius: 13px;
  background: linear-gradient(180deg, rgba(16, 28, 56, 0.62) 0%, rgba(9, 14, 30, 0.78) 100%);
  box-shadow: inset 0 1px 0 rgba(180, 232, 255, 0.12);
  overflow: hidden;
  transition: transform 0.22s ease, border-color 0.22s ease;
}
.cls-cell::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, rgba(140, 228, 255, 0.65), transparent);
}
.cls-cell--sun::before { background: linear-gradient(90deg, transparent, #ffd778, transparent); }
.cls-cell--amber::before { background: linear-gradient(90deg, transparent, #ff9c5a, transparent); }
.cls-cell--violet::before { background: linear-gradient(90deg, transparent, #b492ff, transparent); }
.cls-cell:hover {
  transform: translateY(-2px);
  border-color: rgba(140, 228, 255, 0.42) !important;
}
.cls-ok {
  margin-left: auto;
  font-style: normal;
  font-size: 9.5px;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(120, 245, 210, 0.12);
  border: 1px solid rgba(120, 245, 210, 0.3);
  color: #88fad8;
}

/* REEL 02 核销三步阶梯卡 */
.cin-chain {
  display: flex;
  flex-direction: column;
  gap: 8px;
  border-top: none;
}
.cch-row {
  padding: 11px 14px;
  border-radius: 12px;
  border: 1px solid rgba(255, 198, 120, 0.16);
  background: linear-gradient(90deg, rgba(44, 18, 22, 0.62) 0%, rgba(22, 10, 14, 0.72) 100%);
  transition: border-color 0.22s, transform 0.22s;
}
.cch-row:hover {
  border-color: rgba(255, 198, 120, 0.46);
  transform: translateX(4px);
}
.cch-row span {
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(255, 190, 120, 0.12);
  border: 1px solid rgba(255, 190, 120, 0.28);
}

/* REEL 03 极光效能玻璃读数卡 + 标签胶囊 */
.cin-mini-stats {
  gap: 10px;
  border-top: none;
  border-bottom: none;
}
.cin-mini-stats > div {
  padding: 13px 14px !important;
  border: 1px solid rgba(120, 245, 210, 0.18) !important;
  border-radius: 12px;
  background: linear-gradient(180deg, rgba(12, 34, 40, 0.64) 0%, rgba(8, 18, 26, 0.78) 100%);
  box-shadow: inset 0 1px 0 rgba(120, 245, 210, 0.18);
}
.cin-specs {
  gap: 8px;
}
.cin-specs span {
  padding: 5px 12px;
  border-radius: 999px;
  background: rgba(120, 245, 210, 0.08);
  border: 1px solid rgba(120, 245, 210, 0.22);
  color: #a4fce4;
  font-size: 11.5px;
}
.cin-specs i { display: none; }

/* REEL 04 双焦全息舞台：3D 藏书魔阵 + #1-254 流麻闪卡 + 三端交互切换 */
.cin-hologram-deck--split {
  display: grid;
  grid-template-columns: minmax(0, 1.38fr) minmax(268px, 0.72fr);
  gap: clamp(16px, 2.4vw, 28px);
  align-items: center;
  width: 100%;
}
.cin-holo-stage,
.cin-holo-card-pane {
  position: relative;
  padding: 14px 16px 10px;
  border-radius: 18px;
  border: 1px solid rgba(255, 214, 118, 0.16);
  background: radial-gradient(circle at 50% 44%, rgba(44, 34, 96, 0.34) 0%, rgba(10, 12, 28, 0.72) 76%);
  box-shadow: inset 0 1px 0 rgba(255, 240, 200, 0.12), 0 18px 42px rgba(2, 5, 16, 0.42);
}
.cin-holo-card-pane {
  border-color: rgba(255, 214, 118, 0.28);
  background: radial-gradient(circle at 50% 42%, rgba(92, 58, 178, 0.26) 0%, rgba(12, 11, 30, 0.82) 78%);
}
.cin-stage-badge {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
  font-family: var(--mono, monospace);
  font-size: 10px;
  letter-spacing: 0.12em;
  color: rgba(186, 204, 244, 0.76);
}
.cin-stage-badge--gold span { color: #ffe28e; font-weight: 800; }
.cin-stage-badge em { font-style: normal; opacity: 0.62; font-family: var(--kai, sans-serif); letter-spacing: 0.02em; }

.cin-tri-strip {
  gap: 12px;
  border-top: none;
}
.cts-col {
  text-align: left;
  cursor: pointer;
  padding: 13px 16px !important;
  border: 1px solid rgba(255, 214, 118, 0.15) !important;
  border-radius: 13px;
  background: rgba(14, 16, 36, 0.62);
  transition: border-color 0.22s, background 0.22s, transform 0.22s, box-shadow 0.22s;
}
.cts-col:hover {
  border-color: rgba(255, 214, 118, 0.42) !important;
  transform: translateY(-2px);
}
.cts-col.is-active {
  border-color: rgba(255, 214, 118, 0.68) !important;
  background: linear-gradient(135deg, rgba(64, 46, 122, 0.42) 0%, rgba(18, 20, 44, 0.82) 100%);
  box-shadow: 0 10px 28px rgba(255, 200, 96, 0.14), inset 0 1px 0 rgba(255, 236, 180, 0.25);
}
.cts-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}
.cts-head span { margin-bottom: 0 !important; }
.cts-chip {
  font-style: normal;
  font-family: var(--mono, monospace);
  font-size: 9.5px;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid rgba(255, 214, 118, 0.26);
  color: rgba(255, 224, 152, 0.78);
}
.cts-col.is-active .cts-chip {
  background: rgba(255, 214, 118, 0.2);
  border-color: #ffd778;
  color: #fff2c2;
}

/* REEL 05 三联星河策展台：手账大事记 × #1-254 流麻闪卡 × 星河弧面画廊 */
.cin-open-triptych {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(248px, 0.82fr) minmax(0, 1.05fr);
  gap: clamp(14px, 2vw, 22px);
  align-items: stretch;
  padding-bottom: 14px;
}
.cin-glass-pane {
  padding: 14px 16px 12px;
  border-radius: 16px;
  border: 1px solid rgba(255, 214, 118, 0.15);
  background: linear-gradient(180deg, rgba(18, 20, 42, 0.64) 0%, rgba(10, 11, 26, 0.78) 100%);
  box-shadow: inset 0 1px 0 rgba(255, 240, 204, 0.1);
}
.cin-glass-pane--holo {
  border-color: rgba(232, 146, 255, 0.34);
  background: radial-gradient(circle at 50% 42%, rgba(92, 48, 168, 0.3) 0%, rgba(14, 11, 32, 0.86) 80%);
  box-shadow: 0 14px 36px rgba(84, 42, 164, 0.22), inset 0 1px 0 rgba(255, 226, 174, 0.22);
}
.cin-quote-theater {
  max-width: 960px;
  width: 100%;
  padding: 14px 24px 16px;
  border-radius: 16px;
  border: 1px solid rgba(255, 214, 118, 0.16);
  background: linear-gradient(180deg, rgba(18, 18, 38, 0.62) 0%, rgba(10, 11, 24, 0.74) 100%);
}
.cqt-text {
  font-size: clamp(16px, 1.65vw, 21px);
  min-height: 48px;
  margin-bottom: 8px;
}

/* REEL 06 & REEL 07 细节打磨 */
.cin-col-perks > div {
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid rgba(255, 214, 118, 0.16);
  background: rgba(18, 16, 32, 0.56);
}
.mxb-specs > div {
  padding: 12px 16px;
  border-radius: 12px;
  border: 1px solid rgba(255, 214, 118, 0.2);
  background: rgba(14, 18, 40, 0.58);
}

@media (max-width: 1060px) {
  .cin-hologram-deck--split,
  .cin-open-triptych {
    grid-template-columns: 1fr;
  }
}


/* ═══════════ V43 统一「立体纸艺博物展厅 · 暖金宣纸与曜黑绒」高级视觉体系 ═══════════ */
.cin-hologram-vitrine {
  position: relative;
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: 14px 20px 12px;
  border-radius: 18px;
  border: 1px solid rgba(232, 196, 118, 0.28);
  background: radial-gradient(ellipse 74% 62% at 50% 42%, rgba(76, 52, 146, 0.24) 0%, rgba(11, 11, 24, 0.82) 78%);
  box-shadow: inset 0 1px 0 rgba(255, 242, 206, 0.16), 0 22px 54px rgba(3, 4, 14, 0.52);
}

.cin-museum-dual {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(18px, 2.4vw, 28px);
  align-items: stretch;
}
.cin-vitrine-pane {
  position: relative;
  padding: 16px 18px 14px;
  border-radius: 16px;
  border: 1px solid rgba(232, 196, 118, 0.26);
  background: linear-gradient(180deg, rgba(22, 19, 34, 0.72) 0%, rgba(11, 11, 22, 0.86) 100%);
  box-shadow: inset 0 1px 0 rgba(255, 244, 214, 0.14), 0 18px 42px rgba(3, 4, 14, 0.44);
}
.cin-vitrine-pane::before,
.cin-vitrine-pane::after {
  content: '';
  position: absolute;
  width: 12px;
  height: 12px;
  border-color: rgba(232, 196, 118, 0.55);
  border-style: solid;
  pointer-events: none;
}
.cin-vitrine-pane::before { top: 8px; left: 8px; border-width: 1.5px 0 0 1.5px; }
.cin-vitrine-pane::after { bottom: 8px; right: 8px; border-width: 0 1.5px 1.5px 0; }

.cin-pane-label--row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.cin-pane-seal {
  font-style: normal;
  padding: 3px 10px;
  border-radius: 4px;
  border: 1px solid rgba(212, 86, 56, 0.55);
  background: rgba(212, 86, 56, 0.14);
  color: #ffb8a2;
  font-family: var(--kai, serif);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

/* 统一暖金宣纸博物细节：去掉生硬冷蓝卡片感，呼应五座立体纸艺城 */
.cin-tele-item,
.cls-cell,
.cin-mini-stats > div,
.cts-col,
.cin-quote-theater,
.cin-col-perks > div,
.mxb-specs > div {
  border-color: rgba(232, 196, 118, 0.22) !important;
  background: linear-gradient(180deg, rgba(24, 21, 34, 0.68) 0%, rgba(12, 12, 22, 0.84) 100%) !important;
  box-shadow: inset 0 1px 0 rgba(255, 242, 208, 0.12), 0 12px 28px rgba(3, 4, 12, 0.36);
}
.cin-quote-theater {
  border-top: 1.5px solid rgba(232, 196, 118, 0.36) !important;
}

@media (max-width: 980px) {
  .cin-museum-dual {
    grid-template-columns: 1fr;
  }
}

</style>
