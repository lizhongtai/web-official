# 2026 圣诞许愿树 & 直链立体贺卡前端补丁（Nuxt 3 / Vue 3）

本补丁可直接覆盖/合并至 `web-official` 仓库根目录。

## 文件清单

### 修改文件
- `nuxt.config.ts`：新增 `runtimeConfig.public.apiBase`（默认 `https://api.grettway.com`）与 `siteBase`（默认 `https://www.grettway.com`），完整保留原有配置。
- `components/ChristmasTreeModal.vue`：在顶部右侧操作栏新增「去写贺卡并邮件分享 ✦」跳转按钮指向 `/xmas`，原有模态框逻辑 100% 保持不变。

### 新增文件
- `composables/useXmasApi.ts`：封装 `web-api` 统一响应信封 `{ code, message, data }`、Cookie 持久化（`xmas_token` / `xmas_user`，30 天）及全部 6 个后端接口（`sendCode`、`authLogin`、`fetchMe`、`lookupUser`、`createCard`、`fetchCard`）。
- `utils/xmas/polaroidRenderer.js`：SSR 安全模块，完整保留 24 款零重复纸艺圣诞树（`PAPER_CATALOG`）、8 款雪景背景、Haute-Couture 曜石暗夜丝绒烫金背面（支持可选署名 `From · {senderName}` / 匿名 `From · 一位神秘朋友`）及 Motion Prompt `#2-144`（SimpleMkt MIT）40 条带 3D 弹簧翻转引擎。
- `utils/xmas/treeEngine.js`：SSR 安全模块，完整保留开场手写花体（`Dancing Script` + `Alex Brush`）+ 雪夜阿尔卑斯山村 + 圣诞老人雪橇 + 2-Bone IK 彩虹星抛掷 + 金色粒子 ⇄ 冰霜松针双模式 3D 圣诞树 + 长按风暴蓄力 + 1.30s 丝滑重叠星云重组 + 移动端动态 `CH` 零黑边 + `FRS_FOCAL <= 500` 视距限制。
- `components/xmas/PolaroidCard.vue`：可复用 `<ClientOnly>` 立体拍立得翻转卡片组件。
- `components/xmas/ShareModal.vue`：曜石暗夜与香槟金分享弹窗（实时可翻转预览 + 换树 + 邮箱注册/登录一体化验证码 + 收件人站内查询 + 匿名发送开关 + 发送成功直链复制）。
- `pages/xmas.vue`：移动端优先 2026 圣诞许愿树独立页面（`/xmas`）。
- `pages/card/[code].vue`：邮件直达可翻转立体贺卡页面（`/card/{code}`），支持 SSR 数据预取与动态 `useSeoMeta()`，匿名模式下严格隐藏发件人姓名与邮箱。

## 环境变量配置

在部署环境（`.env` 或容器环境变量）中可按需覆盖：

```env
NUXT_PUBLIC_API_BASE=https://api.grettway.com
NUXT_PUBLIC_SITE_BASE=https://www.grettway.com
```

## Nginx 路由与 SSR 说明

1. `pages/xmas.vue` 与 `pages/card/[code].vue` 由 Nuxt 3 Nitro SSR 节点直接渲染（`proxy_pass http://127.0.0.1:3000;`），无需额外静态重写规则。
2. `/card/:code` 依赖服务端向 `NUXT_PUBLIC_API_BASE` 发起 `GET /api/xmas/cards/:code`，请确保 Nuxt 服务器网络可访问 `api.grettway.com`（或将内网地址配置给服务端/确保 CORS 允许 `https://www.grettway.com` 访问 `https://api.grettway.com`）。
3. 建议在 Nginx 中为 `/_nuxt/` 静态资源开启长缓存，对 `/xmas` 与 `/card/` 保持 `Cache-Control: no-cache` 以确保 SSR 动态 Meta 实时生效。
